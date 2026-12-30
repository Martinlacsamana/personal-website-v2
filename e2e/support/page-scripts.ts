// Functions in this file are serialized into the page by Playwright.
// Each one must be self-contained.

export type HarnessWindow = Window & {
  __pwClock?: {
    controller: { runFor(ms: number): Promise<void> };
    builtins: {
      setTimeout: typeof setTimeout;
      requestAnimationFrame: typeof requestAnimationFrame;
    };
  };
  __harness?: {
    frames(count: number): Promise<void>;
    advance(ms: number): Promise<void>;
    freeze(): Promise<void>;
    loadImages(): Promise<void>;
    sweep(): Promise<void>;
    now(): number;
    state: { origin: number; settledPath: string | null };
  };
};

export function seedRandom(seed: number) {
  let s = seed >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function installDriver(frozen: boolean) {
  const w = window as any;
  if (window.top !== window) return;
  const clock = w.__pwClock;
  const realTimeout: typeof setTimeout = clock ? clock.builtins.setTimeout : window.setTimeout.bind(window);
  const realRaf: typeof requestAnimationFrame = clock
    ? clock.builtins.requestAnimationFrame
    : window.requestAnimationFrame.bind(window);
  const sleep = (ms: number) => new Promise<void>((r) => realTimeout(r, ms));
  const frames = async (count: number) => {
    for (let i = 0; i < count; i++) {
      // Real frames deliver scroll, resize and intersection callbacks.
      await new Promise<void>((r) => realRaf(() => r()));
    }
    await sleep(0);
    await sleep(0);
  };
  const now = () => performance.now();

  // Native animations (CSS, transitions, WAAPI) follow the fake clock.
  const starts = new Map<Animation, number>();
  const nativePause = Animation.prototype.pause;
  const nativeFinish = Animation.prototype.finish;
  const endOf = (a: Animation) => Number(a.effect?.getComputedTiming().endTime ?? 0);

  const sync = (a: Animation, start: number) => {
    if (a.playState === "idle") {
      starts.delete(a);
      return;
    }
    const t = Math.max(0, now() - start);
    if (t >= endOf(a)) {
      starts.delete(a);
      nativeFinish.call(a);
    } else {
      a.currentTime = t;
    }
  };
  const track = (a: Animation, start: number) => {
    starts.set(a, start);
    nativePause.call(a);
    sync(a, start);
  };
  const syncAll = () => {
    if (!frozen) return;
    for (const a of document.getAnimations()) {
      if (!starts.has(a) && a.playState === "running") track(a, now());
    }
    starts.forEach((start, a) => sync(a, start));
  };

  if (frozen) {
    // The gap between installing and pausing the clock varies per run. Start every page on the same tick.
    const ticks = now();
    clock.controller.runFor(16000 - (ticks % 16000));

    const nativeAnimate = Element.prototype.animate;
    Element.prototype.animate = function (...args: Parameters<Element["animate"]>) {
      const a = nativeAnimate.apply(this, args);
      track(a, now());
      Object.defineProperty(a, "startTime", {
        configurable: true,
        get: () => starts.get(a) ?? null,
        set: (v: number | null) => {
          if (v !== null) track(a, Number(v));
        },
      });
      a.play = () => track(a, now() - Number(a.currentTime ?? 0));
      return a;
    };

    // Claim CSS transitions and animations as soon as they start, so short
    // ones can't finish in real time before the harness next looks.
    for (const type of ["transitionrun", "animationstart"]) {
      window.addEventListener(type, syncAll, true);
    }

    // Smooth scrolling runs on real time, so make it instant.
    const instant = (o: any) => (o && typeof o === "object" ? { ...o, behavior: "instant" } : o);
    for (const [proto, names] of [
      [window, ["scrollTo", "scroll", "scrollBy"]],
      [Element.prototype, ["scrollTo", "scroll", "scrollBy", "scrollIntoView"]],
    ] as [any, string[]][]) {
      for (const name of names) {
        const native = proto[name];
        proto[name] = function (a: any, b: any) {
          if (arguments.length > 1) return native.call(this, a, b);
          if (name === "scrollIntoView" && (a === undefined || typeof a === "boolean"))
            return native.call(this, { block: a === false ? "end" : "start", behavior: "instant" });
          return native.call(this, instant(a));
        };
      }
    }
    const style = document.createElement("style");
    style.setAttribute("data-harness", "");
    style.textContent = "html { scroll-behavior: auto !important; }";
    const attach = () => document.documentElement.appendChild(style);
    if (document.documentElement) attach();
    else document.addEventListener("readystatechange", attach, { once: true });
  }

  const advance = async (ms: number) => {
    const step = 16;
    let left = ms;
    // Let scroll and resize handlers react before time moves.
    await frames(2);
    await clock.controller.runFor(0);
    syncAll();
    while (left > 0) {
      const d = Math.min(step, left);
      await clock.controller.runFor(d);
      left -= d;
      syncAll();
    }
    await frames(2);
    await clock.controller.runFor(0);
    syncAll();
  };

  const freeze = async () => {
    let quiet = 0;
    for (let i = 0; i < 20 && quiet < 2; i++) {
      let finished = 0;
      for (const a of document.getAnimations()) {
        if (Number.isFinite(endOf(a)) && a.playState !== "finished") finished++;
        starts.delete(a);
        if (Number.isFinite(endOf(a))) nativeFinish.call(a);
        else if (frozen) track(a, now());
        else {
          nativePause.call(a);
          a.currentTime = 0;
        }
      }
      await frames(2);
      if (clock) await clock.controller.runFor(0);
      quiet = finished ? 0 : quiet + 1;
    }
  };

  const loadImages = async () => {
    const timeout = sleep(10000);
    const imgs = Array.from(document.images);
    imgs.forEach((img) => {
      if (img.loading === "lazy") img.loading = "eager";
    });
    const loads: Promise<unknown>[] = imgs.map(async (img) => {
      if (!img.complete)
        await new Promise((r) => {
          img.addEventListener("load", r, { once: true });
          img.addEventListener("error", r, { once: true });
        });
      await img.decode().catch(() => {});
    });
    const urls = new Set<string>();
    document.querySelectorAll("*").forEach((el) => {
      const bg = getComputedStyle(el).backgroundImage;
      for (const m of Array.from(bg.matchAll(/url\("?([^")]+)"?\)/g))) urls.add(m[1]);
    });
    urls.forEach((u) => {
      const img = new Image();
      img.src = u;
      loads.push(img.decode().catch(() => {}));
    });
    await Promise.race([Promise.all(loads), timeout]);
    await Promise.race([document.fonts.ready, timeout]);
  };

  // Walk down the page so every scroll-triggered reveal fires, then return.
  const sweep = async () => {
    const top = window.scrollY;
    const go = (y: number) => window.scrollTo({ top: y, behavior: "instant" });
    const stops = 16;
    for (let i = 0; i <= stops; i++) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      go(Math.round((max * i) / stops));
      if (frozen) await advance(256);
      else {
        await frames(2);
        await clock.controller.runFor(256);
      }
    }
    go(top);
    await frames(2);
  };

  w.__harness = { frames, advance, freeze, loadImages, sweep, now, state: { origin: 0, settledPath: null } };
}
