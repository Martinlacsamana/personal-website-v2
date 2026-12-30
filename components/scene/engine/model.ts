import { createProgram } from "./gl";
import { clamp, mix, mix3, norm, scale3, type Mat3, type Vec2, type Vec3 } from "./math";
import { SPLIT } from "./mesh";
import type { Backdrop } from "./renderer";
import { MODEL_FS, MODEL_VS, SHADOW_FS, SHADOW_VS } from "./shaders/model";
import type { Body } from "./vehicle";

/** One stage of the authored vehicle, read from a GLB in public/scene. */
export type ModelPart = {
  /** Normalized int16 positions, four per vertex; `offset + scale * p` gives model units. */
  position: Int16Array;
  /** Normalized int8 normals, four per vertex. */
  normal: Int8Array;
  uv: Uint16Array;
  index: Uint16Array;
  offset: Vec3;
  scale: number;
  normalScale: number;
  /** Base color, occlusion/roughness/metalness, normal map. */
  maps: ImageBitmap[];
};
export type Model = { ship: ModelPart; booster: ModelPart };

type Ref = { index: number; scale?: number };
type Gltf = {
  nodes: { name: keyof Model; mesh: number; translation: Vec3; scale: Vec3 }[];
  meshes: { primitives: { attributes: Record<"POSITION" | "NORMAL" | "TEXCOORD_0", number>; indices: number; material: number }[] }[];
  accessors: { bufferView: number; count: number }[];
  bufferViews: { byteOffset: number; byteLength: number }[];
  materials: { pbrMetallicRoughness: { baseColorTexture: Ref; metallicRoughnessTexture: Ref }; normalTexture: Ref }[];
  textures: { extensions: { EXT_texture_webp: { source: number } } }[];
  images: { bufferView: number; mimeType: string }[];
};

/** Reads the fixed layout written for this vehicle: quantized attributes and WebP textures. */
export async function parseModel(blob: Blob): Promise<Model> {
  const buf = await blob.arrayBuffer();
  const head = new DataView(buf);
  if (head.getUint32(0, true) !== 0x46546c67) throw new Error("Not a GLB");
  const jsonLength = head.getUint32(12, true);
  const g: Gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLength)));
  const bin = 28 + jsonLength;
  const view = (i: number) => ({ at: bin + g.bufferViews[i].byteOffset, size: g.bufferViews[i].byteLength });
  const read = <T,>(i: number, per: number, make: (at: number, n: number) => T) => {
    const a = g.accessors[i];
    return make(view(a.bufferView).at, a.count * per);
  };
  const image = (ref: Ref) => {
    const img = g.images[g.textures[ref.index].extensions.EXT_texture_webp.source];
    const v = view(img.bufferView);
    return createImageBitmap(new Blob([new Uint8Array(buf, v.at, v.size)], { type: img.mimeType }), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  };

  const model = {} as Model;
  await Promise.all(g.nodes.map(async (node) => {
    const p = g.meshes[node.mesh].primitives[0];
    const m = g.materials[p.material];
    model[node.name] = {
      position: read(p.attributes.POSITION, 4, (at, n) => new Int16Array(buf, at, n)),
      normal: read(p.attributes.NORMAL, 4, (at, n) => new Int8Array(buf, at, n)),
      uv: read(p.attributes.TEXCOORD_0, 2, (at, n) => new Uint16Array(buf, at, n)),
      index: read(p.indices, 1, (at, n) => new Uint16Array(buf, at, n)),
      offset: node.translation,
      scale: node.scale[0],
      normalScale: m.normalTexture.scale ?? 1,
      maps: await Promise.all([m.pbrMetallicRoughness.baseColorTexture, m.pbrMetallicRoughness.metallicRoughnessTexture, m.normalTexture].map(image)),
    };
  }));
  if (!model.ship || !model.booster) throw new Error("Incomplete vehicle model");
  return model;
}

/** The backdrop textures the hull reflects. */
export type Surroundings = { dusk: WebGLTexture; day: WebGLTexture; night: WebGLTexture };
export type Placement = { body: Body; rot: Mat3; frame: [number, number, number, number]; span: readonly [number, number]; exposure: number };

const SAMPLERS = ["uNoise", "uBase", "uOrm", "uNormal", "uDusk", "uDay", "uNight", "uShadow"];
const SHADOW_SIZE = 1024;

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const apply = (m: Mat3, v: Vec3): Vec3 => [0, 3, 6].map((i) => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]) as Vec3;
const unapply = (m: Mat3, v: Vec3): Vec3 => [0, 1, 2].map((i) => m[i] * v[0] + m[i + 3] * v[1] + m[i + 6] * v[2]) as Vec3;

/** Where the backdrop's sun sits on screen. */
function sunAt({ horizon: [x, y, r], sun }: Backdrop): Vec2 {
  const a = sun[0] / r;
  return [x + Math.sin(a) * (r + sun[1]), y - r + Math.cos(a) * (r + sun[1])];
}

/** Draws the authored model, lit by each body's lights and the backdrop behind it. */
export function createModelPass(gl: WebGL2RenderingContext, model: Model, noise: WebGLTexture) {
  const prog = createProgram(gl, MODEL_VS, MODEL_FS, SAMPLERS);
  const depth = createProgram(gl, SHADOW_VS, SHADOW_FS);
  prog.ready();
  depth.ready();
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  const upload = (img: ImageBitmap, srgb: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    img.close();
    return t;
  };
  const buffer = (target: number, data: ArrayBufferView) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return b;
  };
  const prepare = (p: ModelPart) => {
    const attrs = [
      ["aPos", buffer(gl.ARRAY_BUFFER, p.position), 3, gl.SHORT, 8],
      ["aNormal", buffer(gl.ARRAY_BUFFER, p.normal), 3, gl.BYTE, 4],
      ["aUV", buffer(gl.ARRAY_BUFFER, p.uv), 2, gl.UNSIGNED_SHORT, 4],
    ] as const;
    const vao = (pr: typeof prog) => {
      const v = gl.createVertexArray();
      gl.bindVertexArray(v);
      for (const [name, b, size, type, stride] of attrs) {
        const l = pr.attrib(name);
        if (l < 0) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, size, type, true, stride, 0);
      }
      buffer(gl.ELEMENT_ARRAY_BUFFER, p.index);
      return v;
    };
    return { ...p, vao: vao(prog), depthVao: vao(depth), maps: p.maps.map((m, i) => upload(m, i === 0)) };
  };
  const parts = { ship: prepare(model.ship), booster: prepare(model.booster) };

  const size = SHADOW_SIZE;
  const shadowMap = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const shadowFb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const bind = (unit: number, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };
  const partsOf = (b: Body) => (b.part === "stack" ? [parts.booster, parts.ship] : [parts[b.part]]);

  /** Lights for one body, bent toward the sun actually on screen. */
  function lighting({ body: b, rot, span }: Placement, sky: Backdrop) {
    const L = b.light;
    const deep = sky.horizon[1] < -10;
    const earth = deep ? 0 : sky.air[2];
    let key = norm(L.key), rim = norm(L.rim);
    if (earth > 0) {
      const s = sunAt(sky);
      const dx = s[0] - b.at[0], dy = s[1] - b.at[1], d = Math.hypot(dx, dy) || 1;
      const pull = earth * (sky.sunGain ?? 1) * mix(0.35, 0.8, sky.sun[3]);
      const toward = (v: Vec3): Vec3 => norm(mix3(v, norm([dx / d, dy / d, v[2]]), pull));
      // The rim follows the sun. The key holds its side so the form stays readable, until the sun is in frame.
      rim = toward(rim);
      key = norm(mix3(key, toward(key), sky.sun[3] * 0.7));
    }
    // Light space: looking along -key in model coordinates.
    const z = scale3(unapply(rot, key), -1);
    const x = norm(cross(Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], z));
    const srot = [...x, ...cross(z, x), ...z];
    const center = apply(srot, [0, (span[0] + span[1]) / 2, 0]);
    const box = [...center, (span[1] - span[0]) / 2 + 0.03] as [number, number, number, number];
    return { key, rim, srot, box, deep, earth };
  }

  /** Light space of the shadow map last rendered. */
  let cast: { srot: Mat3; box: [number, number, number, number] } | null = null;

  /** Renders the shadow map for one body. Leaves the framebuffer changed. */
  function castShadow(pl: Placement, sky: Backdrop) {
    const { srot, box } = lighting(pl, sky);
    cast = { srot, box };
    bind(7, noise);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, size, size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    depth.use();
    depth.mat3("uShadowRot", srot);
    depth.set("uShadowBox", ...box);
    for (const p of partsOf(pl.body)) {
      depth.set("uPlace", ...p.offset, p.scale);
      gl.bindVertexArray(p.depthVao);
      gl.drawElements(gl.TRIANGLES, p.index.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.enable(gl.SCISSOR_TEST);
  }

  function draw(pl: Placement, sky: Backdrop, around: Surroundings) {
    const { body: b, rot, frame, exposure } = pl;
    const L = b.light;
    const lit = lighting(pl, sky);
    const { key, rim, deep, earth } = lit;
    const { srot, box } = cast ?? lit;
    prog.use();
    bind(0, noise);
    bind(4, around.dusk); bind(5, around.day); bind(6, around.night);
    bind(7, shadowMap);
    prog.mat3("uRot", rot);
    prog.mat3("uShadowRot", srot);
    prog.set("uShadowBox", ...box);
    prog.set("uBody", b.at[0], b.at[1], b.len, b.pivot);
    prog.set("uFrame", ...frame);
    prog.set("uDist", b.dist ?? 1.8);
    prog.set("uKey", ...key);
    prog.set("uKeyCol", ...L.keyCol);
    prog.set("uRim", ...rim);
    prog.set("uRimCol", ...L.rimCol);
    prog.set("uSky", ...L.sky);
    prog.set("uGround", ...L.ground);
    prog.set("uBand", ...L.band);
    prog.set("uUnder", ...L.under);
    // A frame across the hull, so highlights run down its length at any attitude.
    const axis = apply(rot, [0, 1, 0]);
    const side = norm(cross(axis, [0, 0, 1]));
    prog.set("uAxis", ...axis);
    prog.set("uSide", ...side);
    prog.set("uFace", ...cross(side, axis));
    prog.set("uDawn", deep ? 0 : sky.sun[3] * earth);
    if (!deep && sky.sun[3] > 0) {
      const s = sunAt(sky);
      prog.set("uSunAt", s[0] - b.at[0], s[1] - b.at[1]);
      prog.set("uSunReach", b.len * 0.25);
    }
    prog.set("uLit", clamp((side[0] * key[0] + side[1] * key[1] + side[2] * key[2]) * 4, -1, 1));
    prog.set("uState", L.frost, b.part === "ship" ? SPLIT : 0, b.alpha ?? 1, exposure);
    const dip = deep ? 0 : clamp(0.9 / Math.sqrt(sky.horizon[2]), 0.05, 0.4) * earth;
    prog.set("uWorld", sky.air[0], earth, dip, deep ? 1 : 0);
    prog.set("uSun", sky.sun[0] - (b.at[0] - sky.horizon[0]), sky.sun[2], sky.sunGain ?? 1);
    prog.set("uLight", sky.light[0], sky.light[1], sky.light[2], sky.air[3]);
    prog.set("uGlobe", sky.globe[0], sky.globe[1], sky.globe[2]);
    gl.enable(gl.CULL_FACE);
    for (const p of partsOf(b)) {
      p.maps.forEach((t, i) => bind(i + 1, t));
      prog.set("uPlace", ...p.offset, p.scale);
      prog.set("uMat", p.normalScale, b.dist ?? 1.8, 1 / size);
      gl.bindVertexArray(p.vao);
      gl.drawElements(gl.TRIANGLES, p.index.length, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.CULL_FACE);
  }
  return { castShadow, draw };
}
