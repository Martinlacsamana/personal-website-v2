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
uniform vec3 uAmbient;
uniform float uScrim;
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

  // Dense-air flame: a tight column that frays downstream.
  float w = 0.034 + 0.03 * t + 0.05 * spread * t;
  float wob = (flow - 0.5) * 0.07 * t;
  float r = abs(x + wob) / w;
  float body = exp(-r * r * 1.6) * (1.0 - smoothstep(0.35, 1.0, k + (flow - 0.5) * 0.35));
  float core = exp(-r * r * 5.0) * exp(-t * 2.2) * (0.85 + 0.15 * sin(t * 60.0));
  vec3 flame = vec3(1.0, 0.42, 0.12) * body * (0.7 + 0.8 * fine) * 1.3 + vec3(1.0, 0.85, 0.6) * core * 1.6;
  flame += vec3(1.0, 0.4, 0.12) * exp(-r * r * 0.25) * (1.0 - k) * 0.18;
  if (open <= 0.0) return flame;

  // Thin-air plume: the same column opening into a bell of sunlit gas.
  float R = 0.04 + spread * (0.12 + 1.5 * open) * pow(t + 0.02, mix(0.95, 0.6, open * sat(spread)));
  float q = x / R;
  float aq = abs(q);
  float ang = x / (t + 0.25);
  float streak = texture(uNoise, vec2(ang * 0.35 + 0.5, t * 0.06 - uTime * 0.1)).r;
  float streak2 = texture(uNoise, vec2(ang * 1.1, t * 0.12 - uTime * 0.16)).b;
  float reach = len * (1.0 - 0.35 * aq * aq);
  float along = pow(1.0 - smoothstep(0.0, 1.0, t / reach), 1.3);
  float inside = 1.0 - smoothstep(0.6, 1.05, aq);
  float shell = exp(-sq((aq - 0.82) * 5.0));
  float dens = (0.3 + 1.8 * streak * streak2) * inside * (1.0 - 0.4 * aq) + shell * 0.6 * (0.4 + streak);
  float side = 0.75 + 0.35 * q;
  vec3 tint = mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.68, 0.5), smoothstep(0.25, 0.85, t / len) * 0.7);
  vec3 plume = tint * dens * along * side * (0.6 + 0.9 * exp(-t * 2.0)) * smoothstep(0.0, 0.08, t);
  float jet = exp(-sq(x / (0.03 + 0.12 * t))) * exp(-t * 3.0);
  plume += vec3(0.75, 0.82, 1.0) * jet * 1.3;
  vec2 edge = abs(vLocal * 2.0 - 1.0);
  return mix(flame, plume, open) * (1.0 - smoothstep(0.85, 1.0, edge.x));
}

void main() {
  float mode = vMode.x;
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
    vec2 n = texture(uNoise, vPos * 2.2 + vec2(seed, uTime * 0.03)).rg - 0.5;
    vec2 flow = (n * 0.012 + vec2(vMode.w, -0.006)) * vec2(0.6, 1.0);
    float ph = fract(uTime * 0.12 + seed), ph2 = fract(ph + 0.5);
    vec3 s = mix(texture(uTex, vUv - flow * (ph - 0.5)).rgb, texture(uTex, vUv - flow * (ph2 - 0.5) + 0.002).rgb, abs(ph * 2.0 - 1.0));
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
    vec3 col = uAmbient * (s.r * 1.05 + a * 0.17) + fireRamp(s.g * 1.25 * light / max(a, 0.05)) * a;
    // Afterglow from the sky behind catches the far side.
    col += vec3(0.5, 0.24, 0.12) * s.r * smoothstep(0.2, 1.4, o.x);
    c = vec4(col * vColor.rgb, a * vColor.a) * mask;
  } else if (mode < 5.5) {
    // Cloud deck: brightness doubles as density.
    float d = texture(uTex, vUv).r;
    float a = sat(d * 1.3);
    c = vec4(vColor.rgb * a * (0.7 + d * 0.6), a * vColor.a * 0.6);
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
