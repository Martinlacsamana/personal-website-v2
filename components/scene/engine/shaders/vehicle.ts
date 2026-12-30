export const VEHICLE_HEADER = `uniform float uVacuum;`;

/** Signed-distance model of a generic two-stage launch vehicle. Local y runs from 0 (engines) to 1 (nose). */
export const VEHICLE = `
const float RAD = 0.038;
const float SPLIT = 0.58;
const float NOSE = 0.85;

uniform sampler2D uNoise;

float vn(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return textureLod(uNoise, (i + f + 0.5) / 256.0, 0.0).r;
}

float bodyR(float y) {
  float t = sat((y - NOSE) / (1.0 - NOSE));
  // Tangent ogive with a slightly rounded tip.
  return RAD * pow(max(1.0 - t * t, 0.0), 0.62) * (1.0 - 0.12 * t);
}

float sdBox(vec3 p, vec3 b) {
  vec3 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0);
}

// A thin plate in the x/y plane with a swept leading edge.
float sdFlap(vec3 p, float y0, float y1, float root, float span, float sweep, float th) {
  vec3 q = vec3(abs(p.x) - root, p.y, p.z);
  float top = y1 - sweep * sat(q.x / span);
  vec3 d = vec3(max(-q.x - 0.01, q.x - span), max(y0 - q.y, q.y - top), abs(q.z) - th);
  return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - 0.0008;
}

// part: 0 full stack, 1 ship, 2 booster. Returns distance; mat 0 hull, 1 flap, 2 engine.
vec2 mapVehicle(vec3 p, int part) {
  float y0 = part == 1 ? SPLIT : 0.0;
  float y1 = part == 2 ? SPLIT : 1.0;
  float r = length(p.xz);
  float rad = bodyR(p.y);
  float hull = max((r - rad) * (p.y > NOSE ? 0.85 : 1.0), max(y0 - p.y, p.y - y1));
  vec2 res = vec2(hull, 0.0);
  if (part != 2) {
    // Flaps hinge slightly toward the leeward side.
    vec3 f = p - vec3(0.0, 0.0, -0.012);
    float fl = sdFlap(f, SPLIT + 0.004, SPLIT + 0.125, RAD - 0.006, 0.034, 0.05, 0.0022);
    fl = min(fl, sdFlap(f, 0.875, 0.95, 0.022, 0.03, 0.045, 0.0018));
    if (fl < res.x) res = vec2(fl, 1.0);
  }
  if (part != 1) {
    // Grid fins.
    vec3 g = vec3(abs(p.x), p.y - 0.535, abs(p.z));
    g.xz = mat2(0.7071, -0.7071, 0.7071, 0.7071) * g.xz;
    float fin = sdBox(g - vec3(RAD + 0.014, 0.0, 0.0), vec3(0.016, 0.004, 0.012));
    float chine = sdBox(vec3(abs(p.x) - RAD, p.y - 0.13, p.z), vec3(0.005, 0.09, 0.006));
    float m = min(fin, chine);
    if (m < res.x) res = vec2(m, 1.0);
  }
  if (part == 1) {
    // Engine bells below the skirt.
    vec3 e = p - vec3(0.0, SPLIT, 0.0);
    float a = atan(e.z, e.x);
    float sector = PI * 2.0 / 3.0;
    a = mod(a + sector * 0.5, sector) - sector * 0.5;
    vec2 c = vec2(cos(a), sin(a)) * r - vec2(0.019, 0.0);
    float br = mix(0.012, 0.006, sat((e.y + 0.022) / 0.022));
    float bell = max(length(c) - br, max(-e.y - 0.022, e.y - 0.002)) * 0.9;
    if (bell < res.x) res = vec2(bell, 2.0);
  }
  return res;
}

vec3 vehicleNormal(vec3 p, int part, float e) {
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * mapVehicle(p + k.xyy * e, part).x + k.yyx * mapVehicle(p + k.yyx * e, part).x
    + k.yxy * mapVehicle(p + k.yxy * e, part).x + k.xxx * mapVehicle(p + k.xxx * e, part).x);
}

struct Light { vec3 key; vec3 keyCol; vec3 fill; vec3 rim; vec3 rimCol; vec3 under; };

vec3 shadeVehicle(vec3 p, vec3 n, vec3 rd, float mat, int part, Light L, float detail) {
  float ang = atan(p.x, p.z);
  float y = p.y;
  float base = part == 1 ? SPLIT : 0.0;

  // Surface: stainless rings, frost, soot, and a tiled heat shield on +z.
  float shield = 0.0;
  if (y > SPLIT) {
    float edge = 0.15 - 0.9 * smoothstep(0.93, 0.99, y);
    shield = smoothstep(edge - 0.03, edge + 0.03, cos(ang));
  }
  float ringF = y * 70.0;
  float ring = floor(ringF);
  float seg = floor((ang + PI) * 2.5 + ring * 0.37);
  float v = hash12(vec2(ring, seg));
  float seam = 1.0 - smoothstep(0.0, 0.08, 0.5 - abs(fract(ringF) - 0.5));
  float grain = vn(vec2(ang * 8.0, y * 400.0));
  vec3 albedo = vec3(0.56, 0.57, 0.6) * mix(1.0, 0.82 + 0.3 * v + 0.1 * (grain - 0.5), detail);
  albedo *= 1.0 - seam * 0.35 * detail;
  float rough = 0.25;
  float metal = 1.0;

  if (y < SPLIT) {
    float frost = smoothstep(0.08, 0.14, y) * (1.0 - smoothstep(0.26, 0.3, y)) + smoothstep(0.34, 0.37, y) * (1.0 - smoothstep(0.47, 0.5, y));
    frost *= smoothstep(0.3, 0.7, vn(vec2(ang * 6.0, y * 60.0)) + 0.25) * (1.0 - uVacuum);
    albedo = mix(albedo, vec3(0.8, 0.82, 0.86), frost * 0.6);
    metal = 1.0 - frost * 0.6;
    // Interstage vents.
    float hs = step(SPLIT - 0.024, y);
    float slot = mix(0.5, step(0.45, fract(ang * 5.0)), detail);
    albedo *= mix(1.0, 0.08 + 0.3 * slot, hs);
    // Raceway.
    float race = 1.0 - smoothstep(0.05, 0.09, abs(ang + 2.2));
    albedo *= 1.0 - 0.5 * race * step(0.04, y);
    albedo *= mix(0.25, 1.0, smoothstep(0.0, 0.1 + 0.05 * grain, y));
  }
  vec2 tc = vec2(ang * 40.0, y * 900.0);
  tc.x += mod(floor(tc.y), 2.0) * 0.5;
  float tile = mix(1.0, 0.75 + 0.5 * hash12(floor(tc)), detail);
  albedo = mix(albedo, vec3(0.028, 0.029, 0.033) * tile, shield);
  metal = mix(metal, 0.0, shield);
  rough = mix(rough, 0.6, shield);
  if (mat > 0.5) {
    albedo = y > SPLIT ? vec3(0.035, 0.036, 0.04) : vec3(0.12, 0.12, 0.13);
    metal = y > SPLIT ? 0.0 : 0.6;
    rough = 0.5;
  }
  if (mat > 1.5) { albedo = vec3(0.1, 0.09, 0.085); metal = 0.8; rough = 0.35; }

  vec3 V = -rd;
  float ndl = sat(dot(n, L.key));
  float ndv = sat(dot(n, V));
  vec3 R = reflect(rd, n);
  float fres = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  float shin = mix(120.0, 10.0, rough);
  float spec = pow(sat(dot(R, L.key)), shin) * (1.0 - rough) * 4.0;
  float broad = pow(sat(dot(R, L.key)), 6.0);

  vec3 diffuse = albedo * (L.keyCol * ndl + L.fill * (0.6 + 0.4 * n.y));
  // Metals mostly reflect a soft studio of sky and ground.
  float envBand = smoothstep(-0.6, 0.8, R.y) ;
  vec3 env = L.fill * (0.4 + 1.6 * envBand) + L.keyCol * broad * 0.9;
  vec3 metallic = albedo * (env + L.keyCol * ndl * 0.25) + L.keyCol * spec;
  vec3 col = mix(diffuse + L.keyCol * spec * 0.15 + L.fill * fres, metallic, metal);

  float rim = pow(1.0 - ndv, 2.5) * sat(dot(n, L.rim) + 0.3);
  col += L.rimCol * rim * (0.5 + metal);

  float h = max(y - base, 0.0);
  col += L.under * exp(-h * 14.0) * (0.25 + 0.75 * (1.0 - ndv)) * (0.4 + albedo);
  return col;
}

// Marches one body. rot maps local to view space; origin is the view-space position of local (0,0,0).
vec4 traceVehicle(vec3 ro, vec3 rd, vec3 origin, mat3 rot, float scale, int part, Light L, float px, float detail) {
  mat3 inv = transpose(rot);
  vec3 o = inv * (ro - origin) / scale;
  vec3 d = inv * rd;
  // Bounding cylinder.
  float y0 = part == 1 ? SPLIT - 0.03 : -0.01;
  float y1 = part == 2 ? SPLIT + 0.01 : 1.01;
  float br = 0.085;
  float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - br * br;
  float tN = 0.0, tF = 1e5;
  if (a > 1e-6) {
    float disc = b * b - a * c;
    if (disc < 0.0) return vec4(0.0);
    float s = sqrt(disc);
    tN = max(tN, (-b - s) / a);
    tF = (-b + s) / a;
  } else if (c > 0.0) return vec4(0.0);
  if (abs(d.y) > 1e-6) {
    float ta = (y0 - o.y) / d.y, tb = (y1 - o.y) / d.y;
    tN = max(tN, min(ta, tb));
    tF = min(tF, max(ta, tb));
  } else if (o.y < y0 || o.y > y1) return vec4(0.0);
  if (tN > tF) return vec4(0.0);

  float eps = px / scale;
  float t = tN;
  float best = 1e5, bestT = t, bestM = 0.0;
  bool hit = false;
  for (int i = 0; i < 72; i++) {
    vec2 m = mapVehicle(o + d * t, part);
    if (m.x < best) { best = m.x; bestT = t; bestM = m.y; }
    if (m.x < eps * 0.25) { hit = true; break; }
    t += max(m.x, eps * 0.5);
    if (t > tF) break;
  }
  float cov = hit ? 1.0 : 1.0 - smoothstep(0.0, eps * 1.5, best);
  if (cov <= 0.0) return vec4(0.0);
  vec3 p = o + d * bestT;
  vec3 n = vehicleNormal(p, part, max(eps * 0.5, 0.0006));
  Light l = L;
  l.key = inv * L.key;
  l.rim = inv * L.rim;
  return vec4(shadeVehicle(p, n, d, bestM, part, l, detail), cov);
}
`;
