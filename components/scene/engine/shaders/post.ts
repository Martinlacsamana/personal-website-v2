import { COMMON } from "./common";

export const DOWN = `${COMMON}
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uFirst;
vec3 tap(vec2 o) { return dec(texture(uSrc, vUv + o * uTexel).rgb); }
void main() {
  vec3 c = tap(vec2(0.0)) * 4.0 + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
  c /= 8.0;
  if (uFirst > 0.5) c = min(c, vec3(24.0));
  outColor = vec4(enc(c), 1.0);
}`;

export const UP = `${COMMON}
uniform sampler2D uSrc;
uniform sampler2D uBase;
uniform vec2 uTexel;
vec3 tap(vec2 o) { return dec(texture(uSrc, vUv + o * uTexel).rgb); }
void main() {
  vec3 c = tap(vec2(-1.0, 0.0)) + tap(vec2(1.0, 0.0)) + tap(vec2(0.0, -1.0)) + tap(vec2(0.0, 1.0));
  c = c * 2.0 + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
  outColor = vec4(enc(mix(dec(texture(uBase, vUv).rgb), c / 12.0, 0.6)), 1.0);
}`;

export const FINAL = `${COMMON}
uniform sampler2D uSrc;
uniform sampler2D uBloom;
uniform sampler2D uPrev;
uniform float uFade;
uniform float uExposure;
uniform float uBloomAmt;
uniform vec4 uScrim;   // x0, x1, strength, bottom strength

vec3 tonemap(vec3 x) {
  // ACES fit, slightly desaturated in the highlights.
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
void main() {
  vec3 c = dec(texture(uSrc, vUv).rgb);
  vec3 b = dec(texture(uBloom, vUv).rgb);
  c = mix(c, b, uBloomAmt) + max(b - 0.6, 0.0) * uBloomAmt * 1.5;
  c *= uExposure;
  // Keep the area behind text calm.
  float inside = smoothstep(uScrim.x - 0.15, uScrim.x, vUv.x) * (1.0 - smoothstep(uScrim.y, uScrim.y + 0.15, vUv.x));
  float k = uScrim.z * inside;
  // Compress highlights harder than shadows so bright areas never fight the text.
  c = c * (1.0 - k) / (1.0 + k * 6.0 * dot(c, vec3(0.3, 0.6, 0.1)));
  c *= 1.0 - uScrim.w * (1.0 - smoothstep(0.0, 0.5, vUv.y));
  vec2 v = vUv - 0.5;
  c *= 1.0 - dot(v, v) * 0.55;
  c = toSrgb(tonemap(c));
  if (uFade < 1.0) c = mix(texture(uPrev, vUv).rgb, c, uFade);
  // Triangular dither removes banding in the dark gradients.
  vec2 f = gl_FragCoord.xy + fract(uTime) * 61.0;
  float d = hash12(f) + hash12(f + 17.31) - 1.0;
  outColor = vec4(c + d * (1.5 / 255.0), 1.0);
}`;
