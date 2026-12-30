import { COMMON } from "./common";
import { VEHICLE_HEADER, VEHICLE } from "./vehicle";

/** Lays the tower, vehicle, smoke and exhaust over the sky. */
export const SCENE = `${COMMON}
${VEHICLE_HEADER}
${VEHICLE}
uniform sampler2D uSky;
uniform sampler2D uSmoke;
uniform sampler2D uSmokeFront;
uniform sampler2D uTower;
uniform sampler3D uVol;
uniform vec2 uSmokeTexel;
uniform float uSmokeOn;
uniform vec4 uPad;
uniform vec4 uTowerRect;

// Body A is the stack or ship; body B is the separated booster.
uniform vec4 uBodyA;    // origin xyz, scale
uniform mat3 uRotA;
uniform vec4 uInfoA;    // part, opacity, nozzle offset, on-screen length
uniform vec4 uBodyB;
uniform mat3 uRotB;
uniform vec4 uInfoB;
uniform float uPersp;

uniform vec3 uKey;
uniform vec3 uKeyCol;
uniform vec3 uFillCol;
uniform vec3 uRim;
uniform vec3 uRimCol;
uniform float uThrust;
uniform float uBloomPlume;  // high-altitude expansion
uniform vec4 uPuff;         // left, right, vent, beacon
uniform float uDust;
uniform vec2 uParallax;

vec3 plume(vec2 q) {
  float y = q.y;
  if (y < -0.05 || uThrust <= 0.001) return vec3(0.0);
  float yy = max(y, 0.0);
  float on = smoothstep(-0.005, 0.012, y);
  vec3 col = vec3(0.0);
  if (uVacuum < 0.999) {
    float turb = vn(vec2(q.x * 50.0, yy * 8.0 - uTime * 12.0)) * 0.6 + vn(vec2(q.x * 120.0, yy * 20.0 - uTime * 20.0)) * 0.4;
    float w = RAD * 0.78 + yy * 0.07;
    float x = q.x + (turb - 0.5) * w * 0.6 * smoothstep(0.08, 0.6, yy);
    float rr = x / w;
    float body = exp(-rr * rr * 1.8) * exp(-yy * 3.2);
    float cw = RAD * 0.5 + yy * 0.02;
    float core = exp(-sq(q.x / cw)) * exp(-yy * 6.5);
    float diamonds = 1.0 + 0.35 * pow(0.5 + 0.5 * cos(yy * 120.0), 4.0) * exp(-yy * 10.0);
    vec3 hot = mix(vec3(1.0, 0.24, 0.04), vec3(1.0, 0.52, 0.18), sat(body * 1.6));
    col += (hot * body * (0.65 + 0.7 * turb) * 8.0 + vec3(1.0, 0.82, 0.62) * core * diamonds * 20.0) * (1.0 - uVacuum);
  }
  if (uVacuum > 0.001) {
    // In thin air the exhaust fans out into a sunlit bell.
    float b = uBloomPlume;
    float w = RAD + mix(0.3, 0.9, b) * pow(yy, 0.7) ;
    float rv = q.x / w;
    float len = mix(2.6, 1.3, b);
    float n = texture(uVol, vec3(rv * 0.35, yy * 0.25 - uTime * 0.05, 0.4)).b;
    float fill = exp(-rv * rv * 2.2);
    float shell = exp(-sq((abs(rv) - 0.75) * 2.5)) * 0.35 * b;
    float fall = exp(-yy * len) * smoothstep(0.0, mix(0.05, 0.25, b), yy);
    vec3 tint = mix(vec3(0.45, 0.62, 1.0), vec3(1.0, 0.6, 0.4), smoothstep(0.4, 1.8, yy) * b * 0.6);
    col += tint * (fill + shell) * (0.6 + 0.8 * n) * fall * mix(0.14, 0.16, b) * uVacuum;
    col += vec3(0.85, 0.88, 1.0) * exp(-sq(q.x / (RAD * 0.7 + yy * 0.12))) * exp(-yy * 16.0) * 6.0 * uVacuum;
  }
  return col * on * uThrust;
}

vec4 smokeAt(sampler2D s) {
  vec4 acc = vec4(0.0);
  vec2 o = uSmokeTexel * 0.75;
  vec4 a = texture(s, vUv + vec2(-o.x, -o.y)), b = texture(s, vUv + vec2(o.x, -o.y));
  vec4 c = texture(s, vUv + vec2(-o.x, o.y)), d = texture(s, vUv + vec2(o.x, o.y));
  acc.rgb = (dec(a.rgb) + dec(b.rgb) + dec(c.rgb) + dec(d.rgb)) * 0.25;
  acc.a = (a.a + b.a + c.a + d.a) * 0.25;
  return acc;
}

// Local 2D frame of a body on screen: x across, y along the axis, in body lengths.
vec2 bodyFrame(vec2 p, vec4 body, mat3 rot, float offset) {
  vec3 axis = rot[1];
  vec2 dir = normalize(axis.xy + vec2(0.0, 1e-5));
  vec3 nz = body.xyz + axis * offset * body.w;
  vec2 s = uPersp > 0.0 ? nz.xy * uPersp / -nz.z : nz.xy;
  float k = uPersp > 0.0 ? body.w * uPersp / -nz.z : body.w;
  vec2 rel = p - s;
  return vec2(dot(rel, vec2(dir.y, -dir.x)), dot(rel, dir)) / k;
}

vec3 puff(vec2 q, float side, float at, float amt) {
  if (amt <= 0.001) return vec3(0.0);
  vec2 v = vec2(q.x * side - RAD, q.y - at);
  if (v.x < 0.0 || v.x > 0.3) return vec3(0.0);
  float w = 0.003 + v.x * 0.3;
  float n = texture(uVol, vec3(v * 4.0 - vec2(uTime * 0.4, 0.0), side * 0.3)).b;
  return vec3(0.7, 0.78, 0.9) * exp(-sq(v.y / w)) * exp(-v.x * 16.0) * (0.4 + n) * amt * 0.6;
}

vec3 dust(vec2 p) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float sc = 5.0 + fi * 4.0;
    vec2 g = (p + uParallax * (0.06 - fi * 0.018) + vec2(uTime * (0.012 - fi * 0.003), uTime * 0.004)) * sc + fi * 7.3;
    vec2 id = floor(g);
    vec3 h = hash32(id);
    if (h.x > 0.35) continue;
    vec2 d = fract(g) - 0.2 - h.yz * 0.6;
    float r = mix(0.05, 0.018, fi / 2.0) * (0.6 + h.y);
    float m = 1.0 - smoothstep(r * 0.3, r, length(d));
    c += vec3(0.6, 0.7, 0.85) * m * (0.03 + 0.05 * h.z) * (0.6 + fi * 0.5);
  }
  return c;
}

void main() {
  vec2 p = screenPos();
  vec3 col = dec(texture(uSky, vUv).rgb);
  float px = 1.0 / uRes.y;
  vec2 qa = bodyFrame(p, uBodyA, uRotA, uInfoA.z);

  if (uPad.w > 0.0) {
    vec2 g = (p - uPad.xy) / uPad.z;
    col += FIRE * exp(-length((g - vec2(0.0, 0.06)) * vec2(0.6, 1.4)) * 6.0) * 0.08 * uPad.w * uThrust;
    col += FIRE * exp(-length(qa - vec2(0.0, -0.25)) * 1.3) * 0.04 * uPad.w * uThrust;
  }

  vec4 back = vec4(0.0), front = vec4(0.0);
  if (uSmokeOn > 0.5) {
    back = smokeAt(uSmoke);
    front = smokeAt(uSmokeFront);
    // Faint reflection of the cloud in the water.
    float depth = uPad.y - p.y;
    if (depth > 0.0) {
      float wob = vn(vec2(p.x * 30.0, depth * 400.0 - uTime)) - 0.5;
      vec2 ruv = vec2(vUv.x + wob * 0.02, uPad.y + depth * 1.6 + 0.5);
      vec4 r = texture(uSmoke, ruv);
      col = mix(col, col * (1.0 - r.a) + dec(r.rgb), 0.3 * exp(-depth * 10.0));
    }
  }
  col = col * (1.0 - back.a) + back.rgb;

  if (uPad.w > 0.0) {
    vec2 tuv = (p - uTowerRect.xy) / uTowerRect.zw;
    if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0) {
      vec4 t = texture(uTower, vec2(tuv.x, 1.0 - tuv.y));
      float hgt = max(p.y - uPad.y, 0.0) / uPad.z;
      float near = exp(-length(qa - vec2(0.0, -0.3)) * 1.5);
      vec3 tc = vec3(0.006, 0.008, 0.014) * (0.5 + t.g * 1.5);
      tc += FIRE * (t.r * t.r * 0.8 + 0.015) * (near * 0.6 + exp(-hgt * 10.0) * 0.9) * uThrust;
      tc += vec3(0.3, 0.14, 0.08) * t.g * 0.05;
      col = mix(col, tc, t.a * uPad.w);
      col += mix(vec3(1.0, 0.8, 0.55), vec3(1.0, 0.2, 0.12), step(0.85, tuv.y)) * t.b * 4.0 * uPad.w;
    }
  }

  vec3 ro = uPersp > 0.0 ? vec3(0.0) : vec3(p, 10.0);
  vec3 rd = uPersp > 0.0 ? normalize(vec3(p, -uPersp)) : vec3(0.0, 0.0, -1.0);
  Light L = Light(uKey, uKeyCol, uFillCol, uRim, uRimCol, mix(FIRE * 1.6, vec3(0.5, 0.6, 1.0) * 0.4, uVacuum) * uThrust);

  if (uInfoB.y > 0.0) {
    Light lb = L;
    lb.under = vec3(0.0);
    vec4 v = traceVehicle(ro, rd, uBodyB.xyz, uRotB, uBodyB.w, int(uInfoB.x), lb, px, sat(uInfoB.w * 3.0));
    col = mix(col, v.rgb, v.a * uInfoB.y);
  }
  if (uInfoA.y > 0.0) {
    float lpx = uPersp > 0.0 ? px * -uBodyA.z / uPersp : px;
    vec4 v = traceVehicle(ro, rd, uBodyA.xyz, uRotA, uBodyA.w, int(uInfoA.x), L, lpx, sat(uInfoA.w * 3.0));
    col = mix(col, v.rgb, v.a * uInfoA.y);
    vec3 pl = plume(vec2(qa.x, -qa.y)) * uInfoA.y;
    if (uPad.w > 0.0) pl *= smoothstep(0.0, 0.04, (p.y - uPad.y) / uPad.z);
    col += pl;
    col += puff(qa, 1.0, 0.3, uPuff.x) + puff(qa, -1.0, 0.06, uPuff.y) + puff(qa, -1.0, 0.24, uPuff.z);
    if (uPuff.w > 0.0) {
      float d = length(qa - vec2(0.0, 0.2));
      col += vec3(1.0, 0.55, 0.3) * (exp(-d * 500.0) * 6.0 + exp(-d * 60.0) * 0.15) * uPuff.w;
    }
  }
  col = col * (1.0 - front.a) + front.rgb;
  if (uDust > 0.0) col += dust(p) * uDust;
  outColor = vec4(enc(col), 1.0);
}`;
