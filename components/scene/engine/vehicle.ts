import { createProgram, createTexture } from "./gl";
import { norm, orient, type Vec2, type Vec3, type Vec4 } from "./math";
import { buildVehicle, MESH_STRIDE, SPLIT } from "./mesh";
import { createModelPass, type Model, type Placement, type Surroundings } from "./model";
import type { Backdrop } from "./renderer";
import { VEHICLE_FS, VEHICLE_VS } from "./shaders/vehicle";

/** Light around the vehicle, in view space (x right, y up, z toward the viewer). */
export type Lighting = {
  key: Vec3; keyCol: Vec3;
  rim: Vec3; rimCol: Vec3;
  sky: Vec3; ground: Vec3; band: Vec3;
  under: Vec3;
  frost: number;
};

export type Body = {
  part: "stack" | "ship" | "booster";
  /** Where model height `pivot` lands on screen. */
  at: Vec2;
  pivot: number;
  /** Length of the full stack on screen. */
  len: number;
  pitch: number;
  lean: number;
  roll: number;
  /** Camera distance in screen units; nearer exaggerates perspective. */
  dist?: number;
  alpha?: number;
  light: Lighting;
};

export type Placed = { at: Vec2; size: Vec2; uv: Vec4 };

const SPAN = { stack: [-0.02, 1], booster: [-0.02, SPLIT], ship: [SPLIT - 0.03, 1] } as const;
const W = 1536, H = 1024;

/** Draws each body into its own antialiased slot of an offscreen target, for the compositor to place. */
export function createVehiclePass(gl: WebGL2RenderingContext, noise: WebGLTexture, supersample: number) {
  const prog = createProgram(gl, VEHICLE_VS, VEHICLE_FS, ["uNoise"]);
  const mesh = buildVehicle();
  const vao = gl.createVertexArray();
  const ms = gl.createFramebuffer(), resolved = gl.createFramebuffer();
  const texture = createTexture(gl);
  let ready = false, tick = 0;
  /** The body whose shadow map is still valid. */
  let cast: string | null = null;
  let model: ReturnType<typeof createModelPass> | null = null;

  /** Swaps in the authored model. The built-in mesh stays if that fails. */
  function load(m: Model) {
    try {
      model = createModelPass(gl, m, noise);
    } catch (err) {
      console.warn(err);
    }
  }

  function setup() {
    ready = true;
    prog.ready();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
    for (const [name, size, off] of [["aPos", 3, 0], ["aNormal", 3, 3], ["aMat", 1, 6]] as const) {
      const l = prog.attrib(name);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, MESH_STRIDE * 4, off * 4);
    }
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    for (const [format, slot] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT]]) {
      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, rb);
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, resolved);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  }

  /** `pixels` and `aspect` describe the canvas. Bodies outside it come back as null. */
  function draw(bodies: Body[], pixels: number, aspect: number, sky: Backdrop, around: Surroundings, low = false): (Placed | null)[] {
    const exposure = sky.exposure;
    tick++;
    if (!ready) setup();
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    prog.use();

    const slot = Math.floor(W / Math.max(1, bodies.length));
    const placed = bodies.map((b, i) => {
      const [y0, y1] = SPAN[b.part];
      const mid = ((y0 + y1) / 2 - b.pivot) * b.len;
      const halfLen = ((y1 - y0) / 2) * b.len, rad = 0.11 * b.len;
      const s = Math.sin(b.pitch), c = Math.cos(b.pitch);
      const cx = b.at[0] + s * mid, cy = b.at[1] + c * mid;
      const ex = Math.abs(s) * halfLen + rad, ey = Math.abs(c) * halfLen + rad;
      const x0 = Math.max(cx - ex, -aspect / 2), x1 = Math.min(cx + ex, aspect / 2);
      const b0 = Math.max(cy - ey, -0.5), b1 = Math.min(cy + ey, 0.5);
      if (x1 <= x0 || b1 <= b0) return null;
      const at: Vec2 = [(x0 + x1) / 2, (b0 + b1) / 2];
      const k = Math.min(pixels * (low ? 1 : supersample), (slot - 6) / (x1 - x0), (H - 6) / (b1 - b0));
      const w = Math.ceil((x1 - x0) * k) + 2, h = Math.ceil((b1 - b0) * k) + 2;
      const size: Vec2 = [w / k, h / k];
      const x = i * slot + 1;

      const rot = orient(b.pitch, b.lean, b.roll);
      const frame: Placement["frame"] = [at[0] - size[0] / 2, at[1] - size[1] / 2, size[0], size[1]];
      const pl: Placement = { body: b, rot, frame, span: [y0, y1], exposure };
      // At the cheapest tier a lone body reuses its shadow map for a few frames.
      const reuse = low && bodies.length === 1 && cast === b.part && tick % 4 !== 0;
      if (!reuse) {
        model?.castShadow(pl, sky);
        cast = model && bodies.length === 1 ? b.part : null;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.viewport(x, 1, w, h);
      gl.scissor(x - 1, 0, w + 2, h + 2);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (model) model.draw(pl, sky, around);
      else {
        const L = b.light;
        prog.mat3("uRot", rot);
        prog.set("uBody", b.at[0], b.at[1], b.len, b.pivot);
        prog.set("uFrame", ...frame);
        prog.set("uDist", b.dist ?? 1.8);
        prog.set("uKey", ...norm(L.key));
        prog.set("uKeyCol", ...L.keyCol);
        prog.set("uRim", ...norm(L.rim));
        prog.set("uRimCol", ...L.rimCol);
        prog.set("uSky", ...L.sky);
        prog.set("uGround", ...L.ground);
        prog.set("uBand", ...L.band);
        prog.set("uUnder", ...L.under);
        prog.set("uState", L.frost, b.part === "ship" ? SPLIT : 0, b.alpha ?? 1, exposure);
        if (b.part !== "ship") gl.drawArrays(gl.TRIANGLES, ...mesh.booster);
        if (b.part !== "booster") gl.drawArrays(gl.TRIANGLES, ...mesh.ship);
      }

      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved);
      gl.blitFramebuffer(x - 1, 0, x + w + 1, h + 2, x - 1, 0, x + w + 1, h + 2, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      return { at, size, uv: [x / W, (h + 1) / H, (x + w) / W, 1 / H] as Vec4 };
    });

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.SCISSOR_TEST);
    return placed;
  }
  return { texture, draw, load };
}
