import { SHARED } from "./shared";

export const SPRITE_VS = `
in vec2 aPos;
in vec2 aUv;
in vec2 aLocal;
in vec4 aColor;
in vec4 aMode;
uniform float uAspect;
out vec2 vUv;
out vec2 vLocal;
out vec2 vPos;
out vec4 vColor;
out vec4 vMode;
void main() {
  vUv = aUv;
  vLocal = aLocal;
  vPos = aPos;
  vColor = aColor;
  vMode = aMode;
  gl_Position = vec4(aPos.x * 2.0 / uAspect, aPos.y * 2.0, 0.0, 1.0);
}`;

/** Premultiplied output: alpha 0 adds light, alpha 1 covers. */
export const SPRITE_FS = `${SHARED}
in vec2 vUv;
in vec2 vLocal;
in vec2 vPos;
in vec4 vColor;
in vec4 vMode; // mode, then three parameters
uniform sampler2D uTex;
uniform sampler2D uNoise;
uniform float uTime;
uniform vec4 uFire;   // x, y, reach, strength of the light on the smoke
uniform vec2 uFlame;  // where the engines are
uniform vec3 uAmbient;
uniform float uScrim;
uniform float uLow;
out vec4 outColor;

vec3 fireRamp(float f) {
  return vec3(f * 1.15, f * 0.5 + max(f - 0.7, 0.0) * 0.45, f * 0.15 + max(f - 0.95, 0.0) * 0.3);
}

// One exhaust from the pad to vacuum. vUv is in vehicle lengths: x across, y downstream.
vec3 exhaust() {
  float spread = vMode.y, len = vMode.z, open = vMode.w;
  float t = vUv.y, x = vUv.x;
  float k = sat(t / len);
  float flow = texture(uNoise, vec2(x * 1.6, t * 0.35 - uTime * 1.7)).r;
  float fine = texture(uNoise, vec2(x * 4.0 + 0.3, t * 0.9 - uTime * 2.6)).g;

  // Dense-air flame: a tight core that widens and frays downstream.
  float w = 0.042 + 0.07 * t * t + 0.04 * t + 0.08 * spread * t;
  float wob = (flow - 0.5) * 0.16 * t + (fine - 0.5) * 0.05 * t;
  float r = abs(x + wob) / w;
  float body = exp(-r * r * 1.5) * (1.0 - smoothstep(0.3, 1.0, k + (flow - 0.5) * 0.5));
  float core = exp(-r * r * 5.0) * exp(-t * 2.4) * (0.85 + 0.15 * sin(t * 60.0));
  vec3 flame = mix(vec3(1.0, 0.55, 0.2), vec3(1.0, 0.32, 0.08), k) * body * (0.55 + 1.1 * fine) * 1.3 + vec3(1.0, 0.85, 0.6) * core * 1.6;
  flame += vec3(1.0, 0.4, 0.12) * exp(-r * r * 0.2) * (1.0 - k) * 0.2;
  vec2 edge = abs(vLocal * 2.0 - 1.0);
  float border = (1.0 - smoothstep(0.8, 1.0, edge.x)) * (1.0 - smoothstep(0.55, 1.0, k));
  if (open <= 0.0) return flame * border;

  // Thin-air plume: the same column opening into a soft, uneven bell of sunlit gas.
  float bend = 0.03 * t * t * open * spread;
  float px = x - bend;
  float R = 0.05 + spread * (0.12 + 1.4 * open) * pow(t + 0.04, mix(0.95, 0.62, open * sat(spread)));
  float q = px / R;
  float billow = texture(uNoise, vec2(q * 0.4 + 0.2, t * 0.22 - uTime * 0.05)).g;
  float aq = abs(q) + (billow - 0.5) * 0.25 * sat(t);
  float ang = px / (t + 0.4);
  float streak = texture(uNoise, vec2(ang * 0.3 + billow * 0.08 + 0.5, t * 0.1 - uTime * 0.08)).r;
  float streak2 = texture(uNoise, vec2(ang * 0.9 + billow * 0.1, t * 0.18 - uTime * 0.12)).b;
  float reach = len * (1.0 - 0.4 * min(aq * aq, 1.5));
  float along = pow(1.0 - smoothstep(0.0, 1.0, t / reach), 1.4);
  float inside = 1.0 - smoothstep(0.35, 1.1, aq);
  float shell = exp(-sq((aq - 0.75) * 3.5));
  float dens = (0.3 + 1.3 * streak * (0.4 + streak2) + 0.4 * billow * billow) * inside + shell * 0.4 * (0.3 + billow);
  float side = 0.65 + 0.45 * clamp(q, -1.0, 1.0);
  vec3 tint = mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.68, 0.5), smoothstep(0.25, 0.85, t / len) * 0.7);
  vec3 plume = tint * dens * along * side * (0.55 + 0.8 * exp(-t * 2.0)) * smoothstep(0.0, 0.2, t);
  float jet = exp(-sq(x / (0.03 + 0.12 * t))) * exp(-t * 3.0);
  plume += vec3(0.75, 0.82, 1.0) * jet * 1.2;
  return mix(flame, plume, open) * border;
}

void main() {
  float mode = vMode.x;
  vec2 uvStep = sign(vec2(dFdx(vUv.x), dFdy(vUv.y)));
  vec4 c;
  if (mode < 0.5) {
    c = texture(uTex, vUv) * vColor;
  } else if (mode < 1.5) {
    float r = length(vUv * 2.0 - 1.0);
    c = vec4(vColor.rgb * exp(-r * r * 5.0) * (1.0 - smoothstep(0.6, 1.0, r)), 0.0);
  } else if (mode < 2.5) {
    float w = mix(0.08, 1.0, vUv.y);
    float g = exp(-sq(abs(vUv.x * 2.0 - 1.0) / w) * 3.0) * sq(1.0 - vUv.y) * smoothstep(0.0, 0.08, vUv.y);
    c = vec4(vColor.rgb * g, 0.0);
  } else if (mode < 3.5) {
    c = vec4(exhaust() * vColor.rgb, 0.0);
  } else if (mode < 4.5) {
    // Smoke. The atlas holds shading, fire response, and coverage. Two offset phases keep it rolling.
    float seed = vMode.z;
    vec2 n = texture(uNoise, vPos * 2.2 + vec2(seed, uTime * 0.05)).rg - 0.5;
    vec2 flow = (n * 0.02 + vec2(vMode.w * 1.6, -0.01)) * vec2(0.6, 1.0);
    float ph = fract(uTime * 0.16 + seed), ph2 = fract(ph + 0.5);
    // A sharpened blend keeps the billows crisp while they roll.
    float blend = smoothstep(0.2, 0.8, abs(ph * 2.0 - 1.0));
    vec3 s = mix(texture(uTex, vUv - flow * (ph - 0.5), -0.7).rgb, texture(uTex, vUv - flow * (ph2 - 0.5) + 0.002, -0.7).rgb, blend);
    float mask = 1.0;
    if (vMode.y > 0.5) {
      // A soft-edged piece cut from the larger cloud.
      vec2 e = vLocal * 2.0 - 1.0;
      mask = 1.0 - smoothstep(0.45, 1.0, length(e) + n.x * 0.3);
    }
    mask *= smoothstep(uFire.y - uFire.z * 0.24, uFire.y - uFire.z * 0.17, vPos.y);
    vec2 o = (vPos - uFire.xy) / uFire.z;
    float light = uFire.w * exp(-dot(o, o));
    float a = s.b;
    float relief = s.r / max(a, 0.05);
    // Faces turned toward the flame catch its light; thin edges let it through.
    vec2 toFlame = (uFlame - vPos) / uFire.z;
    float near = uFire.w * exp(-dot(toFlame, toFlame) * 1.8);
    float facing = 0.5;
    if (uLow < 0.5) {
      vec2 uvDir = normalize(toFlame + 1e-4) * uvStep;
      vec3 ahead = textureLod(uTex, vUv + uvDir * vec2(0.012, 0.02), 3.0).rgb;
      facing = sat(0.5 + (a - ahead.b) * 2.5 + (relief - ahead.r / max(ahead.b, 0.05)) * 2.0);
    }
    float through = (1.0 - smoothstep(0.15, 0.9, a)) * a;
    // Cool skylight from above, falling off toward the ground.
    float high = sat((vPos.y - uFire.y) / uFire.z + 0.3);
    vec3 col = uAmbient * vec3(0.85, 0.92, 1.15) * (s.r * (0.6 + 1.1 * relief) * mix(0.75, 1.15, high) + a * 0.12);
    float fire = s.g * 1.25 * light / max(a, 0.05) + near * (facing * 0.7 * relief + through * 1.2);
    // Roll the fire off so the billows keep their form close to the flame.
    col += fireRamp(2.2 * (1.0 - exp(-fire * 0.6))) * a;
    // Afterglow from the sky behind catches the far side.
    col += vec3(0.5, 0.24, 0.12) * s.r * smoothstep(0.2, 1.4, o.x);
    c = vec4(col * vColor.rgb, a * vColor.a) * mask;
  } else if (mode > 10.5) {
    // A photographed flame, churned by turbulence that streams down its length.
    float t = vUv.y;
    vec2 n = texture(uNoise, vec2(vUv.x * 0.7, t * 1.2 - uTime * 2.2)).rg - 0.5;
    float fine = texture(uNoise, vec2(vUv.x * 1.8 + 0.4, t * 2.5 - uTime * 3.4)).b;
    vec2 uv = vec2(vUv.x + n.x * 0.16 * t, t + n.y * 0.05 * t);
    vec3 f = texture(uTex, uv).rgb;
    f *= mix(1.0, 0.55 + 0.9 * fine, smoothstep(0.1, 0.6, t));
    // A white-hot core with a train of shock diamonds.
    float x = (vUv.x - 0.5) * 2.0;
    float core = exp(-sq(x / (0.07 + 0.1 * t))) * exp(-t * 5.0);
    float diamonds = 0.6 + 0.8 * pow(0.5 + 0.5 * cos(t * 70.0), 3.0);
    f += mix(vec3(0.75, 0.8, 1.0), vec3(1.0, 0.85, 0.6), smoothstep(0.0, 0.12, t)) * core * diamonds * 0.8;
    c = vec4(f * vColor.rgb * (1.0 - smoothstep(0.6, 1.0, t)), 0.0);
  } else if (mode > 9.5) {
    // A hard sun: core, halo, a horizontal streak, and a few thin rays.
    vec2 q = vUv * 2.0 - 1.0;
    float r = length(q), ang = atan(q.y, q.x) + vMode.y;
    float edge = 1.0 - smoothstep(0.6, 1.0, r);
    float g = (1.0 - smoothstep(0.012, 0.022, r)) * 4.0 + exp(-r * 30.0) * 1.4 + exp(-r * 9.0) * 0.22;
    g += exp(-abs(q.y) * 160.0) * exp(-abs(q.x) * 4.0) * 0.7 + exp(-abs(q.y) * 30.0) * exp(-abs(q.x) * 7.0) * 0.12;
    g += (pow(abs(cos(ang * 3.0)), 120.0) * 0.35 + pow(abs(cos(ang * 5.0 + 1.0)), 160.0) * 0.15) * exp(-r * 11.0);
    c = vec4(vColor.rgb * g * edge, 0.0);
  } else if (mode > 8.5) {
    // Steelwork beside the engines: dark against the dusk, with fire catching the faces turned toward it.
    c = texture(uTex, vUv) * vColor;
    vec2 o = (vPos - uFlame) / uFire.z;
    float light = uFire.w * exp(-dot(o * vec2(1.6, 0.8), o * vec2(1.6, 0.8)) * 2.2);
    vec3 own = c.rgb / max(c.a, 0.05);
    float grain = dot(own, vec3(0.33));
    vec2 toward = normalize(vec2(-o.x, o.y) + 1e-4);
    vec4 ahead = textureLod(uTex, vUv + toward * vec2(0.02, 0.008), 1.0);
    float rim = sat((c.a - ahead.a) * 1.5);
    float bevel = sat((grain - dot(ahead.rgb, vec3(0.33)) / max(ahead.a, 0.05)) * 6.0);
    float side = exp(-max(vLocal.x - 0.3, 0.0) * 4.5);
    // Keep the tower's own lamps and cool the rest into silhouette.
    float lamp = smoothstep(0.55, 0.9, grain);
    c.rgb = mix(mix(own, vec3(grain) * vec3(0.7, 0.75, 0.95), 0.7) * 0.8, own, lamp) * c.a;
    c.rgb += fireRamp(light * (0.25 + grain * 1.6 + rim * 1.4 + bevel * 0.8) * (0.1 + 0.9 * side)) * c.a * vMode.y;
  } else if (mode > 7.5) {
    // A fleck of ice catching the light.
    vec2 q = abs(vUv * 2.0 - 1.0);
    float r = length(q);
    float g = exp(-r * r * 40.0) * 1.5 + exp(-r * r * 8.0) * 0.15 + (exp(-q.x * 40.0) * sq(1.0 - q.y) + exp(-q.y * 40.0) * sq(1.0 - q.x)) * vMode.y;
    c = vec4(vColor.rgb * g, 0.0);
  } else if (mode > 6.5) {
    // A burst of cold gas.
    float t = vUv.y, w = mix(0.06, 1.0, sqrt(t));
    float n = texture(uNoise, vec2(vUv.x * 0.8 + vMode.z, t * 0.6 - vMode.y)).r;
    float g = exp(-sq(abs(vUv.x * 2.0 - 1.0) / w) * 5.0) * sq(1.0 - t) * smoothstep(0.0, 0.06, t) * (0.4 + 1.4 * n);
    c = vec4(vColor.rgb * g, 0.0);
  } else {
    // Reflection on moving water.
    float y = vLocal.y;
    float wob = texture(uNoise, vec2(vPos.x * 1.5, vPos.y * 14.0 + uTime * 0.15)).r - 0.5;
    vec3 s = textureLod(uTex, vUv + vec2(wob * 0.03, 0.0), 3.0).rgb;
    vec2 o = (vec2(vPos.x, uFire.y) - uFire.xy) / uFire.z;
    float light = uFire.w * exp(-dot(o, o));
    float f = sq(1.0 - y) * (0.6 + wob * 1.5);
    c = vec4((uAmbient * s.r + fireRamp(s.g * light)) * vColor.rgb, s.b * 0.5 * vColor.a) * f;
  }
  if (uScrim > 0.0) c *= 1.0 - shade(vPos) * uScrim;
  outColor = c;
}`;

/** Lays the reduced-resolution layer over the canvas. */
export const LAYER_FS = `
in vec2 vUv;
uniform sampler2D uTex;
uniform vec4 uBox; // uv bounds of the drawn region
out vec4 outColor;
void main() {
  outColor = texture(uTex, clamp(vUv, uBox.xy, uBox.zw));
}`;
