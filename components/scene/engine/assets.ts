import type { ShotName } from "../phases";
import { parseModel } from "./model";
import type { Renderer, TextureName } from "./renderer";

/** Bump when files in public/scene change, since browsers cache them. */
const ASSET_VERSION = 6;

const NEEDS: Record<ShotName, TextureName[]> = {
  flight: ["dusk", "smoke", "clouds", "burst", "trail", "tower", "shore", "glints", "galaxy"],
  night: ["galaxy"],
  lost: ["galaxy", "far-earth"],
};
const GLOBE: Partial<Record<ShotName, string>> = { flight: "earth", night: "home" };
const VEHICLE: ShotName[] = ["flight", "lost"];

async function fetchBlob(file: string, retries = 1): Promise<Blob> {
  try {
    const res = await fetch(`/scene/${file.includes(".") ? file : `${file}.webp`}?v=${ASSET_VERSION}`);
    if (!res.ok) throw new Error(`Failed to load ${file}`);
    return await res.blob();
  } catch (err) {
    if (!retries) throw err;
    await new Promise((r) => setTimeout(r, 800));
    return fetchBlob(file, retries - 1);
  }
}
const decode = (blob: Blob) => createImageBitmap(blob, { premultiplyAlpha: "premultiply" });

/** Loads each shot's textures once and swaps the Earth plates between shots. */
export function createAssets(renderer: Renderer, light: boolean, on: { ready: () => void; globe: (shot: ShotName) => void; model: () => void; fail: () => void }) {
  const plateSize = light ? 1536 : 4096;
  const fileFor = (name: TextureName) => (name === "dusk" ? `dusk-${light ? 1280 : 2560}` : name);
  const loading = new Map<string, Promise<void>>();
  const plates = new Map<string, Promise<Blob[]>>();
  let shot: ShotName | null = null, globe = "", wanted = "", disposed = false, modeled = false;

  function load(name: TextureName) {
    let job = loading.get(name);
    if (!job) {
      job = fetchBlob(fileFor(name)).then(decode).then((img) => {
        if (!disposed) renderer.load(name, img);
        img.close();
      });
      job.catch(() => loading.delete(name));
      loading.set(name, job);
    }
    return job;
  }

  function fetchPlates(want: string) {
    let job = plates.get(want);
    if (!job) {
      job = Promise.all(["day", "night"].map((k) => fetchBlob(`${want}-${k}-${plateSize}`)));
      job.catch(() => plates.delete(want));
      plates.set(want, job);
    }
    return job;
  }

  /** The detailed vehicle arrives after the scene is up; the built-in mesh covers until then. */
  function loadModel() {
    if (modeled) return;
    modeled = true;
    fetchBlob(light ? "vehicle-light.glb" : "vehicle.glb").then(parseModel).then((m) => {
      if (disposed) return;
      on.model();
      renderer.loadModel(m);
      on.ready();
    }, () => { modeled = false; });
  }

  return {
    get globe() { return globe; },
    ready: (s: ShotName) => NEEDS[s].every((n) => renderer.has(n)) && (s !== "night" || globe === GLOBE.night),
    prepare(s: ShotName) {
      shot = s;
      Promise.all(NEEDS[s].map(load)).then(() => {
        on.ready();
        if (VEHICLE.includes(s)) loadModel();
      }, () => shot === s && on.fail());
      const want = GLOBE[s];
      if (!want) return;
      wanted = want;
      if (globe === want) return;
      globe = "";
      fetchPlates(want).then((blobs) => Promise.all(blobs.map(decode))).then(([day, night]) => {
        if (!disposed && wanted === want) {
          renderer.load("day", day);
          renderer.load("night", night);
          globe = want;
          on.globe(s);
          on.ready();
        }
        day.close();
        night.close();
      }, () => wanted === want && shot === s && on.fail());
    },
    /** Fetches what a shot needs ahead of arriving there. */
    prefetch(s: ShotName) {
      NEEDS[s].forEach((n) => load(n).catch(() => {}));
      const want = GLOBE[s];
      if (want) fetchPlates(want).catch(() => {});
    },
    dispose() { disposed = true; },
  };
}
