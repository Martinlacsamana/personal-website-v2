import { createNoise, createProgram, createTexture, type Program } from "./gl";
import { random, type Vec2, type Vec3, type Vec4 } from "./math";
import type { Model } from "./model";
import { FULLSCREEN, SKY, STAR_FS, STAR_VS } from "./shaders/sky";
import { SPRITE_FS, SPRITE_VS } from "./shaders/sprite";
import { createVehiclePass, type Body } from "./vehicle";

export type TextureName =
  | "dusk" | "smoke" | "clouds" | "burst" | "trail" | "tower" | "shore" | "glints"
  | "galaxy" | "far-earth" | "day" | "night" | "snapshot" | "vehicle";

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
  lowShade: Vec2;
  /** Overall strength of the sunlight, 1 by default. */
  sunGain?: number;
  /** How many clusters of city lights have come on, one per whole step. */
  kindled?: number;
  /** Dissolves the planet into the dark: the y where it is gone and the height of the fade. */
  floor?: Vec2;
};

export const Mode = { plain: 0, glow: 1, cone: 2, exhaust: 3, smoke: 4, cloud: 5, mirror: 6, gas: 7, fleck: 8, lit: 9, flare: 10 } as const;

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

  const skySamplers: [string, TextureName][] = [["uDusk", "dusk"], ["uDay", "day"], ["uNight", "night"], ["uGalaxy", "galaxy"]];
  const sky = createProgram(gl, FULLSCREEN, SKY, skySamplers.map(([u]) => u));
  const stars = createProgram(gl, STAR_VS, STAR_FS);
  const sprite = createProgram(gl, SPRITE_VS, SPRITE_FS, ["uTex", "uNoise"]);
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

  let width = 1, height = 1;

  function link() {
    linked = true;
    [sky, stars, sprite].forEach((p) => p.ready());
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
    p.set("uShade", ...b.shade, 0, 0);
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
      for (const [cx, cy] of CORNERS) {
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

  return {
    software,
    resize(w, h) {
      width = canvas.width = Math.max(1, Math.round(w));
      height = canvas.height = Math.max(1, Math.round(h));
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
    render({ time, backdrop: b, sprites, bodies = [], front = [], firelight = [0, 0, 1, 0], flame, ambient = [0, 0, 0] }, fade = 1) {
      if (!linked) link();
      const aspect = width / height;
      const hulls: Sprite[] = [];
      if (bodies.length) {
        const tex = (n: TextureName) => textures.get(n) ?? empty;
        const around = { dusk: tex("dusk"), day: tex("day"), night: tex("night") };
        for (const p of vehicle.draw(bodies, height, aspect, b, around)) if (p) hulls.push({ tex: "vehicle", ...p, scrim: 0.5 });
      }
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      shared(sky, b, time);
      skySamplers.forEach(([, name], i) => bind(i, name));
      sky.set("uAir", ...b.air);
      sky.set("uLight", ...b.light);
      sky.set("uSunGain", b.sunGain ?? 1);
      sky.set("uKindled", b.kindled ?? 0);
      sky.set("uFloor", ...(b.floor ?? [0, 0]));
      sky.set("uPlate", ...b.plate);
      sky.set("uGlobe", ...b.globe);
      sky.set("uFire", ...b.fire, 0);
      sky.set("uGlare", ...b.glare);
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
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, noise);
      drawSprites([...sprites, ...hulls, ...front]);
      if (fade < 1) drawSprites([{ tex: "snapshot", at: [0, 0], size: [aspect, 1], uv: [0, 1, 1, 0], alpha: 1 - fade }]);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
