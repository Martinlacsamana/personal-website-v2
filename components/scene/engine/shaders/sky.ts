import { MAX_GLOWS, SHARED } from "./shared";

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
uniform sampler2D uClouds;
uniform vec4 uDeck;    // horizon y, width, height, opacity of the cloud sea
uniform vec4 uDeckMove; // horizontal offset, camera travel, height of the near bank, its opacity
uniform float uDeckDim; // top of the page text below, which the deck darkens behind

uniform vec4 uAir;     // dusk amount, compression, earth amount, atmosphere
uniform vec4 uPlate;   // dusk left, width, height, drift
uniform vec4 uGlobe;   // pan, zoom, night gain, galaxy gain
uniform vec4 uView;    // star shift xy, exposure, time
uniform vec4 uFire;    // x, y, strength, unused
uniform vec4 uLight;   // depth daylight reaches, warmth, surface exposure, glint
uniform float uSunGain;
uniform float uKindled;
uniform vec4 uGlare;   // x, y, strength, warmth of a light off frame
uniform float uGlowCount;
uniform vec4 uGlowAt[${MAX_GLOWS}];    // center and inverse half size of a wide glow
uniform vec4 uGlowCol[${MAX_GLOWS}];   // its light and how much the shade holds it back

const float HORIZON = 481.0 / 720.0;
const vec2 SPAN = vec2(3.2, 0.6);

// Daylight spreads along the limb and a limited way toward the viewer.
float daylight(float s, float depth) {
  float d = (s - uSun.x) / uSun.z;
  float e = depth / uLight.x;
  return exp(-(d * d + e * e));
}

vec3 duskSky(vec2 p, float h) {
  float u = (p.x - uPlate.x) / uPlate.y;
  float k = h * uAir.y / uPlate.z;
  float v = HORIZON * (1.0 - k) - 0.004;
  vec3 c = textureLod(uDusk, vec2(u + uPlate.w * smoothstep(0.05, 0.25, k), max(v, 0.01)), 0.0).rgb;
  c *= exp(-max(k - 1.0, 0.0) * 2.5);
  // Slightly deeper and cooler than the source plate.
  return mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.9) * vec3(0.84, 0.85, 0.9);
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
  float lit = exp(-sq(d / (uSun.z * 1.4))) * uSunGain;
  float core = exp(-sq(d / (uSun.z * 0.5))) * uLight.y * uSunGain;
  float H = 0.012 * uAir.w;
  vec3 blue = vec3(0.14, 0.38, 1.0);
  vec3 c = blue * exp(-h / (H * 6.0)) * (0.05 + 0.22 * lit);
  c += blue * exp(-h / (H * 2.4)) * (0.1 + 0.5 * lit);
  c += vec3(0.4, 0.65, 1.0) * exp(-h / H) * (0.1 + 0.8 * lit);
  c += vec3(0.85, 0.92, 1.0) * exp(-h / (H * 0.4)) * lit * 0.6 * (1.0 - core * 0.6);
  // Twilight grades from deep orange through gold into the blue.
  float x = h / H;
  vec3 warm = mix(vec3(1.0, 0.36, 0.12), vec3(1.0, 0.72, 0.4), smoothstep(0.0, 1.6, x));
  warm = mix(warm, vec3(0.75, 0.6, 0.75), smoothstep(1.2, 3.5, x));
  c = mix(c, warm * (0.5 + 0.7 * core) * exp(-x * 0.35), sat(core * 1.2 * exp(-x * 0.45)));
  c += vec3(1.0, 0.5, 0.25) * exp(-x * 0.18) * core * 0.1;
  c += vec3(0.05, 0.12, 0.07) * exp(-sq((x - 3.2) / 0.6)) * (1.0 - lit) * 0.45;
  return c;
}

vec3 globe(float s, float depth) {
  vec2 uv = vec2(0.5 + (s * uGlobe.y + uGlobe.x) / SPAN.x, depth * uGlobe.y / SPAN.y);
  vec3 day = texture(uDay, uv).rgb;
  vec3 night = texture(uNight, uv).rgb * uGlobe.z;
  float lum = dot(day, vec3(0.3, 0.6, 0.1));
  day = mix(vec3(lum), day, 0.85);
  float l = daylight(s, depth) * uSunGain;
  // Low sun leaves only the brightest cloud tops lit, in warm light, with the rest in shadow.
  float tops = smoothstep(0.3, 0.8, lum);
  float graze = smoothstep(0.1, 0.7, l) * (1.0 - uLight.y * 0.6);
  float low = l * (0.12 + 1.7 * tops * tops + 0.5 * tops);
  float amount = mix(low, l, graze);
  vec3 tint = mix(vec3(1.0, 0.5, 0.3), vec3(1.0, 0.78, 0.6), smoothstep(0.05, 0.45, l));
  tint = mix(tint, vec3(1.0, 0.98, 0.96), smoothstep(0.3, 0.8, l) * (1.0 - uLight.y * 0.55));
  vec3 c = day * tint * amount * uLight.z;
  if (uKindled > 0.0) {
    // Clusters of cities come on one after another, each with a brief flare.
    float wide = uRes.x / uRes.y * 0.5;
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float on = sat(uKindled - k);
      vec2 at = vec2((k - 1.0) * wide * 0.5, 0.05 + 0.02 * mod(k, 2.0));
      vec2 d = (vec2(s, depth) - at) / vec2(wide * 0.35, 0.06);
      float spot = exp(-dot(d, d)) * on;
      float flare = 1.0 + 1.5 * sin(on * 3.14159);
      night += night * spot * 1.6 * flare + vec3(1.0, 0.55, 0.25) * spot * 0.16 * flare;
    }
  }
  // Roll off the brightest cities so they keep their amber detail.
  float peak = max(night.r, max(night.g, night.b));
  if (peak > 0.7) night *= (0.7 + 0.5 * (1.0 - exp(-(peak - 0.7) / 0.8))) / peak;
  night = mix(night, night * vec3(1.0, 0.82, 0.6), smoothstep(0.8, 2.0, peak));
  c += night * (1.0 - smoothstep(0.05, 0.4, l));
  c += day * vec3(0.4, 0.6, 1.0) * 0.045 * (1.0 - graze);

  float d = abs(s - uSun.x);
  float lit = exp(-sq(d / (uSun.z * 1.4))) * uSunGain;
  float core = exp(-sq(d / (uSun.z * 0.5))) * uLight.y * uSunGain;
  // Sun glint on open water.
  float water = sat((day.b - day.r) * 6.0) * (1.0 - tops);
  c += vec3(1.0, 0.75, 0.5) * water * exp(-sq(d / (0.03 + depth * 0.5))) * exp(-depth * 9.0) * uLight.w * 0.45;

  // Distance haze toward the limb.
  float haze = exp(-depth / 0.05);
  vec3 air = mix(vec3(0.015, 0.03, 0.08), vec3(0.3, 0.48, 0.85), lit * sat(0.2 + l));
  air = mix(air, vec3(0.95, 0.5, 0.25), core * exp(-depth / 0.025) * 0.8);
  c = mix(c, air, haze * 0.7);
  c += mix(vec3(0.3, 0.5, 1.0), vec3(1.0, 0.6, 0.3), sat(core)) * exp(-depth / 0.01) * (0.08 + 0.5 * lit);
  return c * (1.0 - smoothstep(0.45, 0.75, depth * uGlobe.y) * 0.8);
}

vec3 hash3(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}

// Fine unresolved starlight, one point per cell, so the galaxy stays crisp however far it is enlarged.
float dust(vec2 g, float cells, float density) {
  vec2 q = g * cells;
  vec3 r = hash3(floor(q));
  if (r.z > density) return 0.0;
  vec2 o = (fract(q) - 0.25 - r.xy * 0.5) / cells * uRes.y;
  return exp(-dot(o, o) * 1.6) * (0.3 + 0.7 * fract(r.z * 91.7));
}

void main() {
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec2 hz = horizon(p);
  float h = hz.x, s = hz.y;
  float aa = 1.2 / uRes.y;
  vec3 c = vec3(0.012, 0.016, 0.03);

  if (uAir.x < 0.999 && uDeck.w < 0.999) {
    vec3 above = c, below = c;
    if (h > -aa) {
      vec2 g = (p + uView.xy * 0.5) / vec2(2.4, 1.35);
      float wash = mix(1.0, smoothstep(0.15, 1.1, length(p - sunPos())), uSun.w);
      if (uGlobe.w > 0.0) {
        // Stored as a square root to keep precision in the darks. A sub-texel jitter hides compression blocks.
        vec2 size = vec2(textureSize(uGalaxy, 0));
        vec2 texel = 1.0 / size;
        float lod = max(log2(size.y / (1.35 * uRes.y)), 0.0);
        vec2 jitter = (vec2(grain, fract(grain * 7.31 + 0.37)) - 0.5) * texel * 1.5;
        vec3 gal = textureLod(uGalaxy, vec2(g.x + 0.5, 0.5 - g.y) + jitter, lod).rgb;
        gal *= gal;
        float dense = dot(gal, vec3(0.3, 0.6, 0.1));
        if (dense > 0.02) {
          vec2 at = p + uView.xy * 0.5;
          float stars = dust(at, 150.0, sat(dense * 2.2)) + dust(at + 3.7, 260.0, sat(dense * 2.6)) * 0.6;
          gal += vec3(1.0, 0.94, 0.88) * stars * 0.35;
        }
        above += gal * uGlobe.w * wash;
      }
      above += atmosphere(s, max(h, 0.0)) * uAir.z;
    }
    if (h < aa) below = mix(c, globe(s, max(-h, 0.0)), uAir.z);
      c = mix(below, above, smoothstep(-aa, aa, h));

    if (uSun.w > 0.0) {
      vec2 o = p - sunPos();
      float r = length(o);
      float up = smoothstep(-0.004, 0.006, h);
      vec3 sun = vec3(1.0, 0.98, 0.94) * (1.0 - smoothstep(0.003, 0.007, r)) * 6.0 * up;
      sun += vec3(1.0, 0.9, 0.75) * exp(-r * 70.0) * 1.6;
      sun += vec3(1.0, 0.62, 0.36) * exp(-r * 16.0) * 0.35;
      sun += vec3(0.9, 0.6, 0.5) * exp(-r * 4.0) * 0.08;
      // Light spread along the atmosphere.
      sun += vec3(1.0, 0.72, 0.45) * exp(-abs(h) * 90.0) * exp(-abs(o.x) * 3.0) * 0.4;
      sun += vec3(1.0, 0.8, 0.62) * exp(-abs(o.y) * 700.0) * exp(-abs(o.x) * 4.0) * 0.45;
      // Faint lens glare.
      float ang = atan(o.y, o.x);
      sun += vec3(1.0, 0.85, 0.7) * pow(abs(cos(ang * 3.0 + 0.4)), 60.0) * exp(-r * 28.0) * 0.18;
      vec2 ghost = p + sunPos() * 0.6;
      sun += vec3(0.4, 0.6, 1.0) * (1.0 - smoothstep(0.02, 0.035, length(ghost))) * 0.025;
      c += sun * uSun.w * mix(0.55, 1.0, up);
    }
  }

  if (uAir.x > 0.001 && uDeck.w < 0.999) {
    vec3 d = h > 0.0 ? duskSky(p, h) : duskSea(p, -h);
    // The upper sky and the sea thin out first; the band on the horizon lingers.
    float gone = 1.0 - uAir.x;
    float keep = h > 0.0 ? exp(-h * 6.0 * gone) : exp(h * 8.0 * gone);
    float a = sat(uAir.x * 1.25) * keep;
    // As the air thins the sky deepens toward blue from the top down.
    d *= mix(vec3(1.0), vec3(0.6, 0.75, 1.1), gone * smoothstep(0.0, 0.3, h));
    c = c * (1.0 - a) + d * a;
  }

  if (uDeck.w > 0.0) {
    // A sea of cloud seen from above. The plate's horizon sits 46% down its 720 of 1120 rows.
    float travel = uDeckMove.y;
    float v = 0.46 - (p.y - uDeck.x) / uDeck.z;
    float u = 0.5 + (p.x - uDeckMove.x) / uDeck.y;
    // Treat the sea as a ground plane: as the camera climbs, near cloud recedes faster than far.
    float depth = max(v - 0.46, 0.0);
    float lift = mix(0.62, 1.15, travel);
    lift = mix(1.0, lift, smoothstep(0.0, 0.3, depth));
    float vv = v > 0.46 ? 0.46 + depth * lift : v;
    u = 0.5 + (u - 0.5) * min(lift, 1.0) * 0.95 + (travel - 0.5) * 0.08 * depth;
    vec3 d = textureLod(uClouds, vec2(clamp(u, 0.002, 0.998), clamp(vv, 0.004, 0.994) * (720.0 / 1120.0)), 0.0).rgb;
    d *= exp(-max(-v, 0.0) * 3.0) * (1.0 - 0.5 * smoothstep(0.95, 1.4, vv));
    d = d * 1.05 + vec3(0.02, 0.02, 0.03);
    // Haze gathers toward the horizon as the air between grows.
    d = mix(d, vec3(0.42, 0.36, 0.4), exp(-abs(v - 0.5) * 9.0) * 0.25 * travel);
    if (uDeckMove.w > 0.0) {
      // A nearer bank in the lower 400 rows falls away much faster.
      float nh = uDeck.z * 0.62;
      float nv = (uDeckMove.z - p.y) / nh;
      if (nv > 0.0) {
        float nu = 0.5 + (p.x - uDeckMove.x * 0.5) / (uDeck.y * 1.25) - travel * 0.06;
        vec4 n = textureLod(uClouds, vec2(clamp(nu, 0.002, 0.998), (722.0 + clamp(nv, 0.0, 0.99) * 396.0) / 1120.0), 0.0);
        // Premultiplied. The feathered rim takes on the light of the sea behind it.
        vec3 bank = mix(d * n.a, n.rgb * 0.95, smoothstep(0.1, 0.9, n.a));
        d = d * (1.0 - n.a * uDeckMove.w) + bank * uDeckMove.w;
      }
    }
    // Keep text below the open sky readable.
    d *= 1.0 - 0.75 * (1.0 - smoothstep(uDeckDim - 0.25, uDeckDim + 0.1, p.y));
    // The deck arrives from below and sinks away last, so the sky opens above it.
    c = mix(c, d, sat(uDeck.w * 1.6 - 0.6 * sat(p.y + 0.5)));
  }

  if (uFire.z > 0.0) {
    vec2 o = (p - uFire.xy) * vec2(0.8, 1.0);
    c += vec3(1.0, 0.5, 0.2) * exp(-length(o) * 5.0) * 0.16 * uFire.z;
  }

  if (uGlare.z > 0.0) {
    float r = length(p - uGlare.xy);
    vec3 g = mix(vec3(0.55, 0.7, 1.0), vec3(1.0, 0.85, 0.7), uGlare.w);
    c += g * (exp(-r * 9.0) * 0.8 + exp(-r * 2.6) * 0.16) * uGlare.z;
  }

  c *= uView.z;
  float k = shade(p);
  float lum = dot(c, vec3(0.3, 0.6, 0.1));
  c = c * (1.0 - k * 0.6) / (1.0 + k * lum * 3.0);
  vec2 v = vUv - 0.5;
  c *= 1.0 - dot(v, v) * 0.45;
  // Wide glows, added as sprites would add them but without covering the screen again.
  for (int i = 0; i < ${MAX_GLOWS}; i++) {
    if (float(i) >= uGlowCount) break;
    vec2 o = (p - uGlowAt[i].xy) * uGlowAt[i].zw;
    float r2 = dot(o, o);
    if (r2 < 1.0) c += uGlowCol[i].rgb * exp(-r2 * 5.0) * (1.0 - smoothstep(0.6, 1.0, sqrt(r2))) * (1.0 - k * uGlowCol[i].w);
  }
  // Triangular dither against banding in the darks.
  float grain2 = fract(grain * 13.17 + dot(gl_FragCoord.xy, vec2(0.7548777, 0.5698403)));
  outColor = vec4(c + (grain + grain2 - 1.0) / 255.0, 1.0);
}`;

/** Stars as points, so they stay crisp at any resolution. */
export const STAR_VS = `${SHARED}
in vec4 aStar; // x, y, brightness, warmth
uniform vec4 uView;
uniform vec3 uStars; // gain, minimum height above the limb, point scale
uniform vec4 uGlare;
out vec4 vColor;
void main() {
  vec2 span = vec2(3.0, 1.6);
  vec2 p = mod(aStar.xy - uView.xy + span * 0.5, span) - span * 0.5;
  float h = horizon(p).x;
  float b = aStar.z * uStars.x * smoothstep(uStars.y, uStars.y + 0.25, h);
  b *= 1.0 - sat(shade(p) * 1.6);
  b *= mix(1.0, 0.5 * smoothstep(0.2, 1.0, length(p - sunPos())), uSun.w);
  b *= mix(1.0, smoothstep(0.1, 0.8, length(p - uGlare.xy)), sat(uGlare.z));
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
