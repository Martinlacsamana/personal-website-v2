import { COMMON } from "./common";

/** Twilight sky, water, stars and the Earth. */
export const SKY = `${COMMON}
uniform sampler3D uVol;
uniform sampler2D uNoise;
uniform sampler2D uDay;
uniform sampler2D uMaps;

uniform float uGround;     // horizon height on screen
uniform float uLow;        // 1 at ground level, 0 in space
uniform float uClimb;      // camera tilt during ascent
uniform float uGlowX;      // where the afterglow sits
uniform vec4 uPad;         // x, y, scale, visibility
uniform vec4 uRocket;      // nozzle x, y, angle, length
uniform float uThrust;

uniform vec4 uEarth;       // center xyz, radius (view space)
uniform mat3 uSpin;
uniform vec3 uSun;
uniform vec3 uSunDisc;
uniform float uSpace;      // visibility of the orbital scene
uniform float uAtmo;
uniform float uGalaxy;
uniform vec2 uStarShift;
uniform float uTexReady;

const float FOCAL = 1.6;

float n2(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / 256.0).r;
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { s += a * n2(p); p = r * p + 3.7; a *= 0.5; }
  return s;
}

// ---------- Stars ----------
vec3 starLayer(vec2 p, float scale, float density, float gain) {
  vec2 g = p * scale;
  vec2 id = floor(g);
  vec3 h = hash32(id + scale);
  if (h.x > density) return vec3(0.0);
  vec2 d = (fract(g) - 0.25 - h.yz * 0.5) / scale;
  float px = 1.0 / uRes.y;
  float mag = pow(hash12(id + 11.0), 9.0);
  float r = max(px * 0.75, 0.0007) * (1.0 + mag * 0.6);
  float core = exp(-dot(d, d) / (r * r));
  vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.72), h.y);
  return tint * core * (0.035 + 1.6 * mag) * gain;
}

vec3 deepSpace(vec2 p) {
  vec2 s = p + uStarShift;
  vec2 q = mat2(0.82, 0.57, -0.57, 0.82) * s;
  float band = exp(-sq((q.y - 0.08) * 3.2));
  vec3 col = vec3(0.0);
  float dust = 0.0;
  if (uGalaxy > 0.0) {
    vec3 v = vec3(q * vec2(0.35, 0.6), 0.3);
    float n = texture(uVol, v).b * 0.6 + texture(uVol, v * 2.7 + 0.4).b * 0.4;
    dust = smoothstep(0.45, 0.75, texture(uVol, v * vec3(0.8, 1.6, 1.0) + 0.7).b) * band;
    float glow = band * smoothstep(0.25, 0.85, n);
    col += mix(vec3(0.012, 0.016, 0.028), vec3(0.03, 0.03, 0.036), glow) * glow * (1.0 - dust * 0.8) * uGalaxy;
  }
  float dens = 1.0 + band * uGalaxy * 1.5;
  col += starLayer(s, 38.0, 0.07, 1.0);
  col += starLayer(s + 3.1, 90.0, 0.04 * dens, 0.5);
  col += starLayer(s + 7.7, 190.0, 0.025 * dens, 0.3) * (1.0 - dust * 0.7);
  return col;
}

// ---------- Twilight ----------
vec3 twilight(float x, float h) {
  h = max(h, 0.0);
  float side = exp(-sq((x - uGlowX) * 1.0));
  float wide = exp(-sq((x - uGlowX) * 0.4));
  vec3 zenith = vec3(0.0022, 0.0045, 0.013);
  vec3 mid = vec3(0.010, 0.026, 0.072);
  vec3 lowc = vec3(0.045, 0.075, 0.125);
  vec3 c = mix(lowc, mid, 1.0 - exp(-h * 7.0));
  c = mix(c, zenith, smoothstep(0.1, 0.85, h));
  c += vec3(1.25, 0.50, 0.16) * exp(-h * 30.0) * (0.05 + 0.75 * side);
  c += vec3(0.55, 0.20, 0.11) * exp(-h * 12.0) * (0.03 + 0.6 * side);
  c += vec3(0.05, 0.035, 0.06) * exp(-h * 5.0) * (0.15 + 0.7 * wide);
  return c;
}

float cloudField(vec2 q) {
  vec2 w = vec2(texture(uVol, vec3(q * 0.08, 0.1)).b, texture(uVol, vec3(q * 0.08, 0.6)).b) - 0.5;
  return fbm(q + w * 1.6);
}

vec3 skyLow(vec2 p, float h, bool detail) {
  vec3 c = twilight(p.x, h);
  float hc = h + uClimb;
  if (detail) c += starLayer(p + vec2(0.0, uClimb), 30.0, 0.05, 0.6) * smoothstep(0.3, 0.7, hc);

  float side = exp(-sq((p.x - uGlowX) * 0.8));
  vec2 toFire = p - uRocket.xy;
  float fireNear = exp(-length(toFire) * 4.0) * uThrust * uPad.w;

  // High cirrus on a perspective plane.
  float z = 1.0 / (h + 0.06);
  vec2 q = vec2(p.x * z * 0.55 + uTime * 0.004, z * 1.3);
  float fade = smoothstep(0.015, 0.09, h) * (1.0 - smoothstep(0.45, 0.95, h));
  if (fade > 0.0) {
    float d = cloudField(q * vec2(1.0, 1.7));
    float cov = smoothstep(0.50, 0.78, d) * fade;
    float lit = sat((d - cloudField(q * vec2(1.0, 1.7) + vec2(0.0, 0.12))) * 5.0 + 0.5);
    float under = exp(-h * 5.5);
    vec3 shade = mix(vec3(0.008, 0.014, 0.03), vec3(0.04, 0.04, 0.06), under);
    vec3 warm = mix(vec3(0.10, 0.08, 0.12), vec3(0.85, 0.36, 0.15), exp(-h * 10.0)) * (0.25 + 0.9 * side);
    vec3 cc = shade + warm * under * (0.35 + 0.9 * lit) * 1.6;
    cc += vec3(0.03, 0.045, 0.08) * lit * (1.0 - under);
    cc += FIRE * fireNear * 0.22;
    c = mix(c, cc, cov * 0.8);
  }
  // Distant cloud bank resting on the horizon.
  if (h < 0.16) {
    float bank = fbm(vec2(p.x * 2.2 + 8.0, h * 16.0));
    float top = 0.015 + 0.07 * smoothstep(0.35, 0.75, n2(vec2(p.x * 1.6, 3.0)));
    float m = smoothstep(0.0, 0.5, (top - h) * 18.0 + (bank - 0.5) * 3.0);
    vec3 bc = twilight(p.x, h) * 0.55 + vec3(0.012, 0.012, 0.02);
    bc += FIRE * exp(-abs(p.x - uPad.x) / (0.3 * uPad.z)) * 0.12 * uPad.w;
    c = mix(c, bc, m * 0.65);
  }
  // Atmospheric haze hugging the horizon.
  c += twilight(p.x, 0.0) * exp(-h * 60.0) * 0.25;
  return c;
}

vec3 water(vec2 p, float depth) {
  // Perspective ripples.
  float z = 0.08 / (depth + 0.012);
  vec2 w = vec2(p.x * z * 6.0, z * 6.0);
  float t = uTime;
  float a = n2(w * vec2(1.0, 3.0) + vec2(0.0, t * 0.35));
  float b = n2(w * vec2(2.3, 7.0) + vec2(t * 0.1, -t * 0.5));
  float c3 = n2(w * vec2(5.0, 15.0) + vec2(-t * 0.2, t * 0.8));
  float atten = 1.0 - smoothstep(2.0, 6.5, z);
  float rip = ((a - 0.5) * 0.6 + (b - 0.5) * 0.3 + (c3 - 0.5) * 0.2 * atten) * mix(0.35, 1.0, atten);

  float rh = depth * 1.15 + rip * (0.02 + depth * 0.5);
  vec3 refl = skyLow(vec2(p.x + rip * 0.03, 0.0), max(rh, 0.0), false);
  float fres = mix(0.55, 0.12, smoothstep(0.0, 0.25, depth));
  vec3 col = refl * fres + vec3(0.001, 0.002, 0.004);

  // Reflection of the flame and the lit smoke.
  float S = uPad.z;
  float vis = uPad.w;
  float spread = (0.006 + depth * 0.22) * S;
  float dx = p.x - uRocket.x + rip * (0.03 + depth * 0.9) * S;
  float glint = smoothstep(-0.1, 0.35, rip + 0.1 * (c3 - 0.5));
  float streak = exp(-sq(dx / spread));
  float reach = exp(-depth * 4.5);
  col += FIRE * streak * (0.25 + 1.6 * glint) * reach * 1.1 * vis * uThrust;
  col += vec3(1.0, 0.7, 0.4) * exp(-sq(dx / (spread * 0.35))) * glint * reach * 0.8 * vis * uThrust;
  float wideR = exp(-sq((p.x - uPad.x + rip * 0.1) / ((0.16 + depth * 0.3) * S)));
  col += FIRE * wideR * exp(-depth * 16.0) * (0.10 + 0.12 * glint) * vis;

  // Far shoreline with a few lights.
  float shoreH = 0.0025 + 0.0035 * n2(vec2(p.x * 9.0, 1.0)) + 0.0015 * n2(vec2(p.x * 60.0, 5.0));
  float aa = 1.5 / uRes.y;
  float shore = 1.0 - smoothstep(shoreH - aa, shoreH + aa, depth);
  vec3 land = mix(vec3(0.008, 0.010, 0.018), twilight(p.x, 0.0) * 0.3, 0.6);
  col = mix(col, land, shore);
  float cell = floor(p.x * 140.0);
  float lh = hash12(vec2(cell, 4.0));
  if (lh > 0.975) {
    vec2 lp = vec2((cell + 0.5) / 140.0, shoreH * 0.4);
    vec2 ld = (vec2(p.x, depth) - lp) * uRes.y;
    col += vec3(1.0, 0.75, 0.5) * exp(-dot(ld, ld) * 0.8) * 0.5;
    col += vec3(1.0, 0.7, 0.45) * exp(-sq(ld.x * 0.6)) * exp(-depth * 120.0) * 0.05 * (1.0 - shore);
  }
  return col;
}

// ---------- Orbit ----------
vec2 equirect(vec3 n) {
  return vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(n.y, -1.0, 1.0)) / PI);
}
vec3 sampleMap(sampler2D t, vec2 uv) {
  // Seam-free derivatives.
  vec2 uv2 = vec2(fract(uv.x + 0.5), uv.y);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec2 dx2 = dFdx(uv2), dy2 = dFdy(uv2);
  if (dot(dx2, dx2) + dot(dy2, dy2) < dot(dx, dx) + dot(dy, dy)) { dx = dx2; dy = dy2; }
  return textureGrad(t, uv, dx, dy).rgb;
}

vec3 atmoColor(float mu) {
  // mu: cosine between the local up and the sun.
  vec3 day = vec3(0.16, 0.42, 1.0);
  vec3 dusk = vec3(1.0, 0.42, 0.16);
  return mix(dusk, day, smoothstep(-0.05, 0.15, mu));
}

vec3 orbit(vec2 p) {
  vec3 rd = normalize(vec3(p, -FOCAL));
  vec3 C = uEarth.xyz;
  float R = uEarth.w;
  float tc = dot(C, rd);
  if (tc <= 0.0) return deepSpace(p);
  vec3 closest = rd * tc - C;
  float d = length(closest);
  float H = R * 0.006 * uAtmo;
  float alt = d - R;
  vec3 up = closest / d;
  float mu = dot(up, uSun);
  float lightAmt = smoothstep(-0.28, 0.25, mu);
  float fwd = pow(sat(dot(rd, uSunDisc)), 40.0);

  vec3 col = vec3(0.0);
  float px = (1.0 / uRes.y) / FOCAL * tc;
  float cover = 1.0 - smoothstep(-px, px, alt);

  if (cover < 1.0) {
    float a = max(alt, 0.0);
    vec3 ac = atmoColor(mu);
    float g1 = exp(-a / H);
    float g2 = exp(-a / (H * 0.35));
    float g3 = exp(-a / (H * 4.0));
    col = deepSpace(p) * (1.0 - sat(g1 * lightAmt * 2.0 + g3 * lightAmt));
    col += ac * g1 * lightAmt * 0.9;
    col += mix(ac, vec3(0.8, 0.9, 1.0), 0.5) * g2 * lightAmt * 0.9;
    col += vec3(0.05, 0.14, 0.4) * g3 * lightAmt * 0.35;
    col += vec3(0.01, 0.025, 0.06) * g1 * 0.6;
    col += vec3(1.0, 0.55, 0.25) * fwd * g1 * 1.5;
    // Faint airglow.
    col += vec3(0.02, 0.05, 0.03) * exp(-sq((a - H * 2.2) / (H * 0.4))) * (1.0 - lightAmt) * 0.25;
  }
  if (cover > 0.0) {
    float th = tc - sqrt(max(R * R - d * d, 0.0));
    vec3 n = normalize(rd * th - C);
    vec3 s = uSpin * n;
    vec2 uv = equirect(s);
    float ndl = dot(n, uSun);
    vec3 albedo = pow(sampleMap(uDay, uv), vec3(2.2));
    vec3 maps = sampleMap(uMaps, uv);
    float cloud = smoothstep(0.08, 0.95, maps.r);
    vec3 sunT = uSpin * uSun;
    float shadow = smoothstep(0.1, 0.9, sampleMap(uMaps, equirect(normalize(s + sunT * 0.004))).r);
    float ocean = maps.b;

    albedo = mix(albedo, albedo * vec3(0.7, 0.85, 1.0), ocean);
    albedo = mix(vec3(dot(albedo, vec3(0.3, 0.6, 0.1))), albedo, 0.8);
    albedo = mix(vec3(0.01, 0.02, 0.04), albedo, uTexReady);
    cloud *= uTexReady;

    float diff = sat(ndl);
    float dayAmt = smoothstep(-0.08, 0.35, ndl);
    vec3 sunCol = mix(vec3(1.0, 0.45, 0.2), vec3(1.0, 0.96, 0.92), smoothstep(0.0, 0.35, ndl));
    vec3 surf = albedo * sunCol * (diff * 2.6 + 0.02 * dayAmt) * (1.0 - shadow * 0.6);
    // Sun glint on water.
    vec3 hv = normalize(uSun - rd);
    float spec = pow(sat(dot(n, hv)), 180.0) * 1.5 + pow(sat(dot(n, hv)), 24.0) * 0.06;
    surf += sunCol * spec * ocean * dayAmt;
    vec3 cl = vec3(0.9) * sunCol * (sat(ndl + 0.06) * 1.7);
    surf = mix(surf, cl, cloud * 0.92);

    // Night side.
    float night = 1.0 - smoothstep(-0.15, 0.05, ndl);
    float city = maps.g * uTexReady;
    surf += vec3(1.0, 0.62, 0.3) * city * city * 0.7 * night * (1.0 - cloud * 0.75);
    surf += (albedo * 0.05 + cloud * 0.006) * vec3(0.5, 0.7, 1.2) * night;

    // In-scattering through the atmosphere.
    float view = sat(dot(n, -rd));
    float path = 1.0 - view;
    float haze = pow(path, 3.0);
    vec3 ac = atmoColor(ndl);
    float la = smoothstep(-0.2, 0.3, ndl);
    surf = surf * mix(vec3(1.0), vec3(0.6, 0.72, 0.95), haze) + ac * (0.015 + haze * 0.55) * la * (0.4 + diff);
    surf += mix(ac, vec3(0.7, 0.85, 1.0), 0.4) * pow(path, 9.0) * lightAmt * 0.9;
    surf += vec3(1.0, 0.55, 0.25) * fwd * pow(path, 8.0) * 1.2;
    surf += vec3(0.004, 0.01, 0.025) * pow(path, 4.0);
    col = mix(col, surf, cover);
  }
  // The sun itself near the limb.
  float sd = sat(dot(rd, uSunDisc));
  float sc = dot(C, uSunDisc);
  float vis = sc < 0.0 ? 0.0 : smoothstep(-H * 0.3, H * 1.0, length(uSunDisc * sc - C) - R);
  col += vis * (vec3(1.0, 0.9, 0.8) * smoothstep(0.99997, 0.999995, sd) * 12.0 + vec3(1.0, 0.75, 0.55) * pow(sd, 2500.0) * 1.2 + vec3(1.0, 0.6, 0.4) * pow(sd, 200.0) * 0.08);
  return col;
}

void main() {
  vec2 p = screenPos();
  vec3 col = vec3(0.0);
  if (uSpace > 0.001) col = orbit(p) * uSpace;
  if (uLow > 0.001) {
    float h = p.y - uGround;
    float aa = 1.0 / uRes.y;
    vec3 lowc = h > -aa ? skyLow(p, max(h, 0.0), true) : vec3(0.0);
    if (h < aa) lowc = mix(lowc, water(p, max(-h, 0.0)), 1.0 - smoothstep(-aa, aa, h));
    col = mix(col, lowc, uLow);
  }
  outColor = vec4(enc(col), 1.0);
}`;
