import { SHARED } from "./shared";

export const FULLSCREEN = `
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * One pass for the whole backdrop. The dusk photograph and the baked Earth plates share a single
 * horizon, so the climb from the ground to orbit is continuous.
 */
export const SKY = `${SHARED}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uDusk;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uGalaxy;

uniform vec4 uAir;     // dusk amount, compression, earth amount, atmosphere
uniform vec4 uPlate;   // dusk left, width, height, drift
uniform vec4 uGlobe;   // pan, zoom, night gain, galaxy gain
uniform vec4 uView;    // star shift xy, exposure, time
uniform vec4 uFire;    // x, y, strength, unused

const float HORIZON = 481.0 / 720.0;
const vec2 SPAN = vec2(3.2, 0.6);

float daylight(float s, float depth) {
  float d = abs(s - uSun.x);
  return exp(-sq(d / uSun.z)) * exp(-depth / (0.2 + uSun.z * 0.6));
}

vec3 duskSky(vec2 p, float h) {
  float u = (p.x - uPlate.x) / uPlate.y;
  float k = h * uAir.y / uPlate.z;
  float v = HORIZON * (1.0 - k) - 0.004;
  vec3 c = textureLod(uDusk, vec2(u + uPlate.w * smoothstep(0.05, 0.25, k), max(v, 0.01)), 0.0).rgb;
  c *= exp(-max(k - 1.0, 0.0) * 2.5);
  return c * 0.92;
}

vec3 duskSea(vec2 p, float depth) {
  float u = (p.x - uPlate.x) / uPlate.y;
  float k = depth / uPlate.z * HORIZON;
  float room = 1.0 - HORIZON - 0.012;
  float near = smoothstep(0.0, 0.2, depth);
  float wob = sin(depth * 260.0 / (0.3 + depth * 4.0) + uView.w * 1.2 + sin(p.x * 9.0 + uView.w * 0.4) * 2.0);
  float v = HORIZON + 0.006 + room * (1.0 - exp(-k / room * 1.15));
  vec3 c = textureLod(uDusk, vec2(u + wob * 0.0025 * near, v), 0.0).rgb;
  return c * mix(0.9, 0.6, smoothstep(0.05, 0.4, depth));
}

vec3 atmosphere(float s, float h) {
  float d = abs(s - uSun.x);
  float lit = exp(-sq(d / (uSun.z * 1.5)));
  float core = exp(-sq(d / (uSun.z * 0.45)));
  float H = 0.011 * uAir.w;
  // Layered limb: amber at the bottom near the sun, then pale, then deep blue.
  vec3 blue = vec3(0.16, 0.42, 1.0);
  vec3 c = blue * exp(-h / (H * 3.2)) * (0.10 + 0.5 * lit);
  c += mix(blue, vec3(0.55, 0.75, 1.0), 0.5) * exp(-h / H) * (0.12 + 0.85 * lit);
  c += vec3(0.85, 0.92, 1.0) * exp(-h / (H * 0.35)) * lit * 0.7;
  float warm = exp(-h / (H * 0.7)) * core;
  c = mix(c, vec3(1.0, 0.55, 0.22) * (0.6 + 0.6 * core), sat(warm * 1.1));
  c += vec3(1.0, 0.8, 0.5) * exp(-abs(h - H * 0.8) / (H * 0.4)) * core * 0.35;
  c += vec3(0.05, 0.12, 0.07) * exp(-sq((h - H * 3.0) / (H * 0.5))) * (1.0 - lit) * 0.5;
  return c;
}

vec3 globe(float s, float depth) {
  vec2 uv = vec2(0.5 + (s * uGlobe.y + uGlobe.x) / SPAN.x, depth * uGlobe.y / SPAN.y);
  vec3 day = texture(uDay, uv).rgb;
  vec3 night = texture(uNight, uv).rgb * uGlobe.z;
  float l = daylight(s, depth);
  vec3 tint = mix(vec3(1.0, 0.62, 0.42), vec3(1.0), smoothstep(0.15, 0.7, l));
  vec3 c = day * tint * pow(l, 0.8) * 1.05 + night * (1.0 - smoothstep(0.0, 0.35, l));
  float d = abs(s - uSun.x);
  float lit = exp(-sq(d / (uSun.z * 1.5)));
  float core = exp(-sq(d / (uSun.z * 0.45)));
  float edge = exp(-depth / 0.012);
  c += vec3(0.3, 0.5, 1.0) * edge * (0.1 + 0.6 * lit);
  c += vec3(0.12, 0.25, 0.6) * exp(-depth / 0.06) * lit * 0.35;
  c = mix(c, vec3(1.0, 0.6, 0.3), sat(exp(-depth / 0.008) * core * 0.8));
  return c * (1.0 - smoothstep(0.45, 0.75, depth * uGlobe.y) * 0.8);
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec2 hz = horizon(p);
  float h = hz.x, s = hz.y;
  float aa = 1.2 / uRes.y;
  vec3 c = vec3(0.012, 0.016, 0.03);

  if (uAir.x < 0.999) {
    vec3 above = c, below = c;
    if (h > -aa) {
      vec2 g = (p + uView.xy * 0.5) / vec2(2.6, 1.46);
      above += textureLod(uGalaxy, vec2(g.x + 0.5, 0.5 - g.y), 0.0).rgb * uGlobe.w;
      above += atmosphere(s, max(h, 0.0)) * uAir.z;
    }
    if (h < aa) below = mix(c, globe(s, max(-h, 0.0)), uAir.z);
    c = mix(below, above, smoothstep(-aa, aa, h));

    if (uSun.w > 0.0) {
      vec2 o = p - sunPos();
      float r = length(o);
      float up = smoothstep(-0.004, 0.006, h);
      vec3 sun = vec3(1.0, 0.97, 0.9) * (1.0 - smoothstep(0.006, 0.012, r)) * 3.0;
      sun += vec3(1.0, 0.85, 0.65) * exp(-r * 45.0) * 1.2;
      sun += vec3(1.0, 0.6, 0.35) * exp(-r * 14.0) * 0.3;
      sun += vec3(1.0, 0.75, 0.55) * exp(-abs(o.y) * 500.0) * exp(-abs(o.x) * 7.0) * 0.35;
      c += sun * uSun.w * mix(0.4, 1.0, up);
    }
  }

  if (uAir.x > 0.001) {
    vec3 d = h > 0.0 ? duskSky(p, h) : duskSea(p, -h);
    // The upper sky and the sea thin out first; the band on the horizon lingers.
    float gone = 1.0 - uAir.x;
    float keep = h > 0.0 ? exp(-h * 7.0 * gone) : exp(h * 10.0 * gone);
    float a = sat(uAir.x * 1.3) * keep;
    c = c * (1.0 - a) + d * a * mix(1.0, 0.8, gone);
  }

  if (uFire.z > 0.0) {
    vec2 o = (p - uFire.xy) * vec2(0.8, 1.0);
    c += vec3(1.0, 0.5, 0.2) * exp(-length(o) * 5.0) * 0.16 * uFire.z;
  }

  c *= uView.z;
  float k = shade(p);
  float lum = dot(c, vec3(0.3, 0.6, 0.1));
  c = c * (1.0 - k * 0.6) / (1.0 + k * lum * 3.0);
  vec2 v = vUv - 0.5;
  c *= 1.0 - dot(v, v) * 0.45;
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  outColor = vec4(c + (n - 0.5) / 255.0, 1.0);
}`;

/** Stars as points, so they stay crisp at any resolution. */
export const STAR_VS = `${SHARED}
in vec4 aStar; // x, y, brightness, warmth
uniform vec4 uView;
uniform vec3 uStars; // gain, minimum height above the limb, point scale
out vec4 vColor;
void main() {
  vec2 span = vec2(3.0, 1.6);
  vec2 p = mod(aStar.xy - uView.xy + span * 0.5, span) - span * 0.5;
  float h = horizon(p).x;
  float b = aStar.z * uStars.x * smoothstep(uStars.y, uStars.y + 0.25, h);
  b *= 1.0 - sat(shade(p) * 1.6);
  b *= mix(1.0, smoothstep(0.1, 0.7, length(p - sunPos())), uSun.w);
  vColor = vec4(mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.88, 0.76), aStar.w), 1.0) * min(b, 1.5);
  gl_PointSize = uStars.z * (2.0 + min(b, 1.0) * 2.5);
  gl_Position = vec4(p * 2.0 / vec2(uRes.x / uRes.y, 1.0), 0.0, 1.0);
  if (b < 0.01) gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
}`;

export const STAR_FS = `
in vec4 vColor;
out vec4 outColor;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  outColor = vec4(vColor.rgb * exp(-dot(d, d) * 5.0), 0.0);
}`;
