import { createProgram, createTarget, createTexture, deleteTarget, drawTo, type Program, type Target } from "./gl";
import { buildVolumeNoise, buildWhiteNoise } from "./noise";
import { DOWN, FINAL, UP } from "./shaders/post";
import { SCENE } from "./shaders/scene";
import { SKY } from "./shaders/sky";
import { SMOKE } from "./shaders/smoke";
import { drawTower, TOWER_BOX } from "./tower";

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];

/** One rigid body. `origin` is where the model's engine end sits in view space. */
export type Body = {
  origin: Vec3;
  rotation: number[];
  scale: number;
  part: 0 | 1 | 2;
  opacity: number;
  /** Height of the nozzle in model units. */
  nozzle: number;
  /** Approximate on-screen length, used to fade fine detail. */
  screenLength: number;
};

/** Everything the renderer needs for one frame. Screen units are viewport heights, origin at center. */
export type Frame = {
  time: number;
  ground: number;
  low: number;
  climb: number;
  glowX: number;
  pad: Vec4;
  towerSize: number;
  grow: number;
  trail: number;
  /** Nozzle position, pitch and length on screen. */
  rocket: Vec4;
  body: Body;
  booster: Body;
  perspective: number;
  thrust: number;
  vacuum: number;
  plumeBloom: number;
  puff: Vec4;
  dust: number;
  parallax: Vec2;
  key: Vec3;
  keyColor: Vec3;
  fillColor: Vec3;
  rim: Vec3;
  rimColor: Vec3;
  earth: Vec4;
  spin: number[];
  sun: Vec3;
  sunDisc: Vec3;
  space: number;
  atmosphere: number;
  galaxy: number;
  starShift: Vec2;
  exposure: number;
  scrim: Vec4;
};

export type Quality = { skyScale: number; smokeScale: number; steps: number; bloomLevels: number };

export type Renderer = {
  software: boolean;
  resize: (width: number, height: number, quality: Quality) => void;
  render: (frame: Frame, fade?: number) => void;
  snapshot: () => void;
  setEarth: (day: TexImageSource, maps: TexImageSource) => void;
  dispose: () => void;
};

export function createRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false, alpha: false, depth: false, stencil: false,
    powerPreference: "high-performance", preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  const hdr = !!gl.getExtension("EXT_color_buffer_float");
  gl.getExtension("KHR_parallel_shader_compile");
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  const sky = createProgram(gl, SKY);
  const smoke = createProgram(gl, SMOKE);
  const comp = createProgram(gl, SCENE);
  const down = createProgram(gl, DOWN);
  const up = createProgram(gl, UP);
  const final = createProgram(gl, FINAL);

  const noise = createTexture(gl, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildWhiteNoise());
  const vol = createTexture(gl, gl.REPEAT, gl.TEXTURE_3D);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA, 64, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildVolumeNoise(64));

  const upload = (tex: WebGLTexture, src: TexImageSource) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };
  const blank = () => {
    const t = createTexture(gl);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return t;
  };
  const tower = createTexture(gl);
  upload(tower, drawTower());
  const day = blank(), maps = blank();
  let earthReady = 0;

  let targets: Target[] = [];
  let skyT: Target, smokeT: Target, compT: Target, outT: Target, prevT: Target;
  let chain: Target[] = [], ups: Target[] = [];
  let quality: Quality = { skyScale: 1, smokeScale: 0.5, steps: 32, bloomLevels: 5 };
  let width = 1, height = 1;

  const make = (w: number, h: number, float = hdr, dual = false) => {
    const t = createTarget(gl, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), float, dual);
    targets.push(t);
    return t;
  };

  const begin = (p: Program, t: Target | null, time: number) => {
    p.use();
    p.set("uRes", t ? [t.width, t.height] : [width, height]);
    p.set("uTime", time);
    p.set("uEncode", hdr ? 0 : 1);
  };

  return {
    software,
    resize(w, h, q) {
      width = canvas.width = Math.max(1, Math.round(w));
      height = canvas.height = Math.max(1, Math.round(h));
      quality = q;
      targets.forEach((t) => deleteTarget(gl, t));
      targets = [];
      skyT = make(width * q.skyScale, height * q.skyScale);
      compT = make(width, height);
      outT = make(width, height, false);
      prevT = make(width, height, false);
      smokeT = make(width * q.smokeScale, height * q.smokeScale, hdr, true);
      chain = [];
      ups = [];
      let bw = width / 2, bh = height / 2;
      for (let i = 0; i < q.bloomLevels; i++) {
        chain.push(make(bw, bh));
        ups.push(make(bw, bh));
        bw /= 2;
        bh /= 2;
      }
    },
    setEarth(d, m) {
      for (const [t, src] of [[day, d], [maps, m]] as const) {
        upload(t, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      }
      earthReady = 1;
    },
    snapshot() {
      [outT, prevT] = [prevT, outT];
    },
    render(f, fade = 1) {
      const common = (p: Program) => {
        p.set("uPad", f.pad);
        p.set("uRocket", f.rocket);
        p.set("uThrust", f.thrust);
      };

      begin(sky, skyT, f.time);
      common(sky);
      sky.texture("uVol", 0, vol, gl.TEXTURE_3D);
      sky.texture("uNoise", 1, noise);
      sky.texture("uDay", 2, day);
      sky.texture("uMaps", 3, maps);
      sky.set("uGround", f.ground);
      sky.set("uLow", f.low);
      sky.set("uClimb", f.climb);
      sky.set("uGlowX", f.glowX);
      sky.set("uEarth", f.earth);
      sky.set("uSpin", f.spin);
      sky.set("uSun", f.sun);
      sky.set("uSunDisc", f.sunDisc);
      sky.set("uSpace", f.space);
      sky.set("uAtmo", f.atmosphere);
      sky.set("uGalaxy", f.galaxy);
      sky.set("uStarShift", f.starShift);
      sky.set("uTexReady", earthReady);
      drawTo(gl, skyT);

      const smokeOn = f.pad[3] > 0.001;
      if (smokeOn) {
        begin(smoke, smokeT, f.time);
        common(smoke);
        smoke.texture("uVol", 0, vol, gl.TEXTURE_3D);
        smoke.set("uGrow", f.grow);
        smoke.set("uTrail", f.trail);
        smoke.set("uAxis", [Math.sin(f.rocket[2]), Math.cos(f.rocket[2])]);
        smoke.setInt("uSteps", quality.steps);
        drawTo(gl, smokeT);
      }

      begin(comp, compT, f.time);
      common(comp);
      comp.texture("uSky", 0, skyT.tex);
      comp.texture("uSmoke", 1, smokeT.tex);
      comp.texture("uSmokeFront", 5, smokeT.tex2!);
      comp.texture("uTower", 2, tower);
      comp.texture("uNoise", 3, noise);
      comp.texture("uVol", 4, vol, gl.TEXTURE_3D);
      comp.set("uSmokeTexel", [1 / smokeT.width, 1 / smokeT.height]);
      comp.set("uSmokeOn", smokeOn ? 1 : 0);
      const s = f.towerSize;
      comp.set("uTowerRect", [f.pad[0] + TOWER_BOX.x * s, f.pad[1] + TOWER_BOX.y * s, TOWER_BOX.w * s, TOWER_BOX.h * s]);
      for (const [id, b] of [["A", f.body], ["B", f.booster]] as const) {
        comp.set(`uBody${id}`, [...b.origin, b.scale]);
        comp.set(`uRot${id}`, b.rotation);
        comp.set(`uInfo${id}`, [b.part, b.opacity, b.nozzle, b.screenLength]);
      }
      comp.set("uPersp", f.perspective);
      comp.set("uKey", f.key);
      comp.set("uKeyCol", f.keyColor);
      comp.set("uFillCol", f.fillColor);
      comp.set("uRim", f.rim);
      comp.set("uRimCol", f.rimColor);
      comp.set("uVacuum", f.vacuum);
      comp.set("uBloomPlume", f.plumeBloom);
      comp.set("uPuff", f.puff);
      comp.set("uDust", f.dust);
      comp.set("uParallax", f.parallax);
      drawTo(gl, compT);

      let src = compT;
      chain.forEach((t, i) => {
        begin(down, t, f.time);
        down.texture("uSrc", 0, src.tex);
        down.set("uTexel", [1 / src.width, 1 / src.height]);
        down.set("uFirst", i === 0 ? 1 : 0);
        drawTo(gl, t);
        src = t;
      });
      for (let i = chain.length - 2; i >= 0; i--) {
        begin(up, ups[i], f.time);
        up.texture("uSrc", 0, src.tex);
        up.texture("uBase", 1, chain[i].tex);
        up.set("uTexel", [1 / src.width, 1 / src.height]);
        drawTo(gl, ups[i]);
        src = ups[i];
      }

      begin(final, outT, f.time);
      final.texture("uSrc", 0, compT.tex);
      final.texture("uBloom", 1, src.tex);
      final.texture("uPrev", 2, prevT.tex);
      final.set("uFade", fade);
      final.set("uExposure", f.exposure);
      final.set("uBloomAmt", 0.08);
      final.set("uScrim", f.scrim);
      drawTo(gl, outT);

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, outT.fbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    },
    dispose() {
      targets.forEach((t) => deleteTarget(gl, t));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
