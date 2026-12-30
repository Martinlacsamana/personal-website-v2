import { createNoise, createProgram, createTexture, type Program } from "./gl";
import { random, type Vec2, type Vec3, type Vec4 } from "./math";
import type { Model } from "./model";
import { MAX_GLOWS } from "./shaders/shared";
import { FULLSCREEN, SKY, STAR_FS, STAR_VS } from "./shaders/sky";
import { LAYER_FS, SPRITE_FS, SPRITE_VS } from "./shaders/sprite";
import { createVehiclePass, type Body } from "./vehicle";

export type TextureName =
  | "dusk" | "smoke" | "clouds" | "flame" | "burst" | "trail" | "tower" | "shore" | "glints"
  | "galaxy" | "far-earth" | "day" | "night" | "snapshot" | "vehicle" | "soft";

/** Everything behind the moving parts. Screen units are viewport heights, origin at center, y up. */
export type Backdrop = {
  horizon: Vec3; // x, y, radius
  sun: Vec4; // arc position, height, reach, disc
  light: Vec4; // depth of daylight, warmth, exposure of the surface, glint
  air: Vec4; // dusk, compression, earth, atmosphere
  plate: Vec4;
  globe: Vec4; // pan, zoom, night gain, galaxy
  shift: Vec2;
  exposure: number;
  stars: Vec2; // gain, minimum height
  fire: Vec3;
  glare: Vec4; // x, y, strength, warmth of an off-frame light
  shade: Vec2; // edge x, strength
  window: Vec3; // y0, y1, strength
  /** Top of a band at the foot of the screen where part of the window's shade lifts: y, share lifted. */
  lift?: Vec2;
  lowShade: Vec2;
  /** Overall strength of the sunlight, 1 by default. */
  sunGain?: number;
  /** How many clusters of city lights have come on, one per whole step. */
  kindled?: number;
  /** Wide, upright glows drawn in the backdrop pass, beneath every sprite. At most MAX_GLOWS. */
  glows?: Sprite[];
  /** A sea of cloud over the backdrop: horizon y, width, height, opacity; then offset, travel, near bank top and opacity; and where text begins below. */
  deck?: { at: Vec4; move: Vec4; dim: number };
};

export const Mode = { plain: 0, glow: 1, cone: 2, exhaust: 3, smoke: 4, mirror: 6, gas: 7, fleck: 8, lit: 9, flare: 10, flame: 11 } as const;

export type Sprite = {
  tex?: TextureName;
  /** Center of the quad. */
  at: Vec2;
  size: Vec2;
  /** Clockwise rotation. */
  angle?: number;
  uv?: Vec4;
  color?: Vec3;
  alpha?: number;
  add?: boolean;
  mode?: number;
  params?: [number, number?, number?];
  /** The part of the quad worth drawing, as [left, top, right, bottom] in 0..1. The rest is empty. */
  trim?: Vec4;
  /** Horizontal offset of the bottom edge, for bending the trail. */
  bend?: number;
  /** How strongly the scrim behind text dims this sprite. */
  scrim?: number;
};

export type Frame = {
  time: number;
  backdrop: Backdrop;
  sprites: Sprite[];
  bodies?: Body[];
  /** Sprites drawn over the vehicle. */
  front?: Sprite[];
  /** Light falling on smoke: x, y, reach, strength. */
  firelight?: Vec4;
  /** Where the engines are, when they light the smoke and tower. */
  flame?: Vec2;
  ambient?: Vec3;
  /** Draws the vehicle and smoke more cheaply. */
  low?: boolean;
};

export type Renderer = {
  software: boolean;
  resize: (width: number, height: number) => void;
  load: (name: TextureName, image: TexImageSource) => void;
  has: (name: TextureName) => boolean;
  loadModel: (model: Model) => void;
  /** Draws a frame, blended over the last snapshot by `fade`. */
  render: (frame: Frame, fade?: number) => void;
  snapshot: (frame: Frame) => void;
  dispose: () => void;
};

const STRIDE = 14;
const MAX_QUADS = 512;
const STARS = 1800;
/** Resolution of the layer that holds smoke and exhaust, relative to the canvas. */
const SOFT_SCALE = 0.5;
/** Soft coverage, in screens, above which a run is worth drawing at reduced resolution. */
const SOFT_MIN = 0.08;
const isSoft = (s: Sprite) => s.mode === Mode.smoke || s.mode === Mode.mirror || s.mode === Mode.exhaust || s.mode === Mode.gas || s.mode === Mode.flame || s.tex === "trail" || s.tex === "burst";
/** Wide glows may join a soft run beside them. */
const joins = (s: Sprite) => s.mode === Mode.glow && Math.min(s.size[0], s.size[1]) > 0.04;
const WHOLE: Vec4 = [0, 0, 1, 1];
const CORNERS = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];

export function createRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  // Firefox reports the GPU directly; other browsers mask it behind an extension.
  let gpu = String(gl.getParameter(gl.RENDERER));
  if (/^webkit/i.test(gpu)) {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (info) gpu = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  }
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu);
  gl.getExtension("KHR_parallel_shader_compile");

  const skySamplers: [string, TextureName][] = [["uDusk", "dusk"], ["uDay", "day"], ["uNight", "night"], ["uGalaxy", "galaxy"], ["uClouds", "clouds"]];
  const sky = createProgram(gl, FULLSCREEN, SKY, skySamplers.map(([u]) => u));
  const stars = createProgram(gl, STAR_VS, STAR_FS);
  const sprite = createProgram(gl, SPRITE_VS, SPRITE_FS, ["uTex", "uNoise"]);
  const layer = createProgram(gl, FULLSCREEN, LAYER_FS, ["uTex"]);
  const noise = createNoise(gl, random(11));
  const vehicle = createVehiclePass(gl, noise, software ? 1 : 1.5);
  let linked = false;

  const empty = createTexture(gl);
  const textures = new Map<TextureName, WebGLTexture>([["vehicle", vehicle.texture]]);

  const emptyVao = gl.createVertexArray();
  const starVao = gl.createVertexArray();
  const starBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
  const rand = random(5);
  const starData = new Float32Array(STARS * 4);
  for (let i = 0; i < STARS; i++) starData.set([rand() * 3, rand() * 1.6, 0.1 + Math.pow(rand(), 7) * 1.5, rand()], i * 4);
  gl.bufferData(gl.ARRAY_BUFFER, starData, gl.STATIC_DRAW);

  const quadVao = gl.createVertexArray();
  gl.bindVertexArray(quadVao);
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  const verts = new Float32Array(MAX_QUADS * 6 * STRIDE);
  gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);

  const glowAt = new Float32Array(MAX_GLOWS * 4), glowCol = new Float32Array(MAX_GLOWS * 4);
  let width = 1, height = 1;
  const softFb = gl.createFramebuffer();
  let softW = 1, softH = 1;

  function link() {
    linked = true;
    [sky, stars, sprite, layer].forEach((p) => p.ready());
    const attr = (prog: Program, name: string, size: number, stride: number, offset: number) => {
      const l = prog.attrib(name);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, offset * 4);
    };
    gl.bindVertexArray(starVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    attr(stars, "aStar", 4, 4, 0);
    gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    attr(sprite, "aPos", 2, STRIDE, 0);
    attr(sprite, "aUv", 2, STRIDE, 2);
    attr(sprite, "aLocal", 2, STRIDE, 4);
    attr(sprite, "aColor", 4, STRIDE, 6);
    attr(sprite, "aMode", 4, STRIDE, 10);
  }

  function shared(p: Program, b: Backdrop, time: number) {
    p.use();
    p.set("uRes", width, height);
    p.set("uHorizon", ...b.horizon, 0);
    p.set("uSun", ...b.sun);
    p.set("uShade", ...b.shade, ...(b.lift ?? [0, 0]));
    p.set("uWindow", ...b.window, 0);
    p.set("uLowShade", ...b.lowShade);
    p.set("uView", ...b.shift, b.exposure, time);
  }

  const bind = (unit: number, name?: TextureName) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, (name && textures.get(name)) || empty);
  };

  function drawSprites(list: Sprite[]) {
    sprite.use();
    gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    let n = 0, scrim = 0;
    let current: TextureName | undefined;
    const flush = () => {
      if (!n) return;
      bind(0, current);
      sprite.set("uScrim", scrim);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts, 0, n * STRIDE);
      gl.drawArrays(gl.TRIANGLES, 0, n);
      n = 0;
    };
    for (const s of list) {
      const alpha = s.alpha ?? 1;
      if (alpha <= 0.002 || (s.tex && !textures.has(s.tex))) continue;
      if ((s.tex && s.tex !== current) || (s.scrim ?? 0) !== scrim || n + 6 > MAX_QUADS * 6) flush();
      if (s.tex) current = s.tex;
      scrim = s.scrim ?? 0;
      const [r, g, b] = s.color ?? [1, 1, 1];
      const [u0, v0, u1, v1] = s.uv ?? [0, 0, 1, 1];
      const [p0 = 0, p1 = 0, p2 = 0] = s.params ?? [];
      const c = Math.cos(s.angle ?? 0), sn = Math.sin(s.angle ?? 0);
      const [t0, s0, t1, s1] = s.trim ?? WHOLE;
      for (const corner of CORNERS) {
        const cx = t0 + (t1 - t0) * corner[0], cy = s0 + (s1 - s0) * corner[1];
        const lx = (cx - 0.5) * s.size[0] + (s.bend ?? 0) * cy, ly = (0.5 - cy) * s.size[1];
        const o = n++ * STRIDE;
        verts[o] = s.at[0] + lx * c + ly * sn;
        verts[o + 1] = s.at[1] - lx * sn + ly * c;
        verts[o + 2] = u0 + (u1 - u0) * cx;
        verts[o + 3] = v0 + (v1 - v0) * cy;
        verts[o + 4] = cx;
        verts[o + 5] = cy;
        verts[o + 6] = r * alpha;
        verts[o + 7] = g * alpha;
        verts[o + 8] = b * alpha;
        verts[o + 9] = s.add ? 0 : alpha;
        verts[o + 10] = s.mode ?? 0;
        verts[o + 11] = p0;
        verts[o + 12] = p1;
        verts[o + 13] = p2;
      }
    }
    flush();
  }

  /** Pixel bounds of some sprites within the reduced layer, and the area their soft ones cover. */
  function extent(list: Sprite[]) {
    const aspect = width / height;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, area = 0;
    for (const s of list) {
      if ((s.alpha ?? 1) <= 0.002) continue;
      const c = Math.abs(Math.cos(s.angle ?? 0)), n = Math.abs(Math.sin(s.angle ?? 0));
      const ex = (c * s.size[0] + n * s.size[1]) / 2 + Math.abs(s.bend ?? 0), ey = (n * s.size[0] + c * s.size[1]) / 2;
      const l = Math.max(0, (s.at[0] - ex) / aspect + 0.5), r = Math.min(1, (s.at[0] + ex) / aspect + 0.5);
      const b = Math.max(0, s.at[1] - ey + 0.5), t = Math.min(1, s.at[1] + ey + 0.5);
      if (r <= l || t <= b) continue;
      if (isSoft(s)) area += (r - l) * (t - b);
      x0 = Math.min(x0, l); x1 = Math.max(x1, r); y0 = Math.min(y0, b); y1 = Math.max(y1, t);
    }
    return { x0, y0, x1, y1, area };
  }

  /** Draws a run of blurry sprites at reduced resolution and lays the result over the canvas. */
  function drawSoft(list: Sprite[]) {
    const e = extent(list);
    if (e.area < SOFT_MIN) return drawSprites(list);
    const l = Math.max(0, Math.floor(e.x0 * softW) - 1), r = Math.min(softW, Math.ceil(e.x1 * softW) + 1);
    const b = Math.max(0, Math.floor(e.y0 * softH) - 1), t = Math.min(softH, Math.ceil(e.y1 * softH) + 1);
    gl.enable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, softFb);
    gl.viewport(0, 0, softW, softH);
    gl.scissor(l, b, r - l, t - b);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawSprites(list);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    const kx = width / softW, ky = height / softH;
    const x = Math.floor(l * kx), y = Math.floor(b * ky);
    gl.scissor(x, y, Math.ceil(r * kx) - x, Math.ceil(t * ky) - y);
    layer.use();
    bind(0, "soft");
    layer.set("uBox", (l + 0.5) / softW, (b + 0.5) / softH, (r - 0.5) / softW, (t - 0.5) / softH);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  /** Draws sprites in order, sending runs of soft ones through the reduced layer. */
  function drawLayers(list: Sprite[]) {
    let i = 0, from = 0;
    while (i < list.length) {
      if (!isSoft(list[i])) {
        i++;
        continue;
      }
      let start = i, end = i + 1;
      while (start > from && joins(list[start - 1])) start--;
      while (end < list.length && (isSoft(list[end]) || joins(list[end]))) end++;
      if (start > from) drawSprites(list.slice(from, start));
      drawSoft(list.slice(start, end));
      i = from = end;
    }
    if (from < list.length) drawSprites(from ? list.slice(from) : list);
  }

  return {
    software,
    resize(w, h) {
      width = canvas.width = Math.max(1, Math.round(w));
      height = canvas.height = Math.max(1, Math.round(h));
      softW = Math.max(1, Math.round(width * SOFT_SCALE));
      softH = Math.max(1, Math.round(height * SOFT_SCALE));
      if (!textures.has("soft")) textures.set("soft", createTexture(gl));
      bind(0, "soft");
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, softW, softH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, softFb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures.get("soft")!, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    load(name, image) {
      const old = textures.get(name);
      if (old) gl.deleteTexture(old);
      textures.set(name, createTexture(gl, image, name === "glints", name !== "dusk" && name !== "galaxy"));
    },
    has: (name) => textures.has(name),
    loadModel: vehicle.load,
    snapshot(frame) {
      this.render(frame);
      if (!textures.has("snapshot")) textures.set("snapshot", createTexture(gl));
      bind(0, "snapshot");
      gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, width, height, 0);
    },
    render({ time, backdrop: b, sprites, bodies = [], front = [], firelight = [0, 0, 1, 0], flame, ambient = [0, 0, 0], low = false }, fade = 1) {
      if (!linked) link();
      const aspect = width / height;
      const hulls: Sprite[] = [];
      if (bodies.length) {
        const tex = (n: TextureName) => textures.get(n) ?? empty;
        const around = { dusk: tex("dusk"), day: tex("day"), night: tex("night") };
        for (const p of vehicle.draw(bodies, height, aspect, b, around, low)) if (p) hulls.push({ tex: "vehicle", ...p, scrim: 0.5 });
      }
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      shared(sky, b, time);
      skySamplers.forEach(([, name], i) => bind(i, name));
      sky.set("uAir", ...b.air);
      sky.set("uLight", ...b.light);
      sky.set("uSunGain", b.sunGain ?? 1);
      sky.set("uKindled", b.kindled ?? 0);
      sky.set("uPlate", ...b.plate);
      sky.set("uGlobe", ...b.globe);
      sky.set("uFire", ...b.fire, 0);
      sky.set("uGlare", ...b.glare);
      sky.set("uDeck", ...(b.deck && textures.has("clouds") ? b.deck.at : [0, 1, 1, 0]));
      sky.set("uDeckMove", ...(b.deck?.move ?? [0, 0, 0, 0]));
      sky.set("uDeckDim", b.deck?.dim ?? -9);
      let glows = 0;
      for (const g of b.glows ?? []) {
        const a = g.alpha ?? 1, col = g.color ?? [1, 1, 1];
        if (a <= 0.002 || glows === MAX_GLOWS) continue;
        glowAt.set([g.at[0], g.at[1], 2 / g.size[0], 2 / g.size[1]], glows * 4);
        glowCol.set([col[0] * a, col[1] * a, col[2] * a, g.scrim ?? 0], glows * 4);
        glows++;
      }
      sky.set("uGlowCount", glows);
      if (glows) {
        sky.vec4s("uGlowAt", glowAt);
        sky.vec4s("uGlowCol", glowCol);
      }
      gl.bindVertexArray(emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (b.stars[0] > 0.01) {
        shared(stars, b, time);
        stars.set("uStars", b.stars[0] * b.exposure, b.stars[1], Math.max(1, height / 900));
        stars.set("uGlare", ...b.glare);
        gl.bindVertexArray(starVao);
        gl.drawArrays(gl.POINTS, 0, STARS);
      }
      shared(sprite, b, time);
      sprite.set("uAspect", aspect);
      sprite.set("uTime", time);
      sprite.set("uFire", ...firelight);
      sprite.set("uFlame", ...(flame ?? [firelight[0], firelight[1]]));
      sprite.set("uAmbient", ...ambient);
      sprite.set("uLow", low ? 1 : 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, noise);
      drawLayers([...sprites, ...hulls, ...front]);
      if (fade < 1) drawSprites([{ tex: "snapshot", at: [0, 0], size: [aspect, 1], uv: [0, 1, 1, 0], alpha: 1 - fade }]);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
