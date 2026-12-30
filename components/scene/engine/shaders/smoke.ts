import { COMMON } from "./common";

/** Raymarched launch cloud and exhaust column, lit from inside by the engines. */
export const SMOKE = `${COMMON}
layout(location = 1) out vec4 outFront;
uniform sampler3D uVol;
uniform vec4 uPad;      // x, y, scale, visibility
uniform vec4 uRocket;   // nozzle x, y, angle, length
uniform float uThrust;
uniform float uGrow;
uniform float uTrail;
uniform vec2 uAxis;
uniform int uSteps;

float smin(float a, float b, float k) {
  float h = sat(0.5 + 0.5 * (b - a) / k);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float blob(vec3 p, vec3 c, vec3 r) {
  vec3 q = (p - c) / r;
  return (length(q) - 1.0) * min(r.x, min(r.y, r.z));
}

// Units: screen heights divided by the pad scale, origin at the pad.
float groundShape(vec3 p) {
  float g = mix(0.75, 1.0, uGrow);
  vec3 q = p / vec3(g * 1.05, mix(0.6, 0.78, uGrow), 1.0);
  // Most of the exhaust rolls out of the trench toward -x.
  float d = blob(q, vec3(0.0, 0.05, 0.0), vec3(0.09, 0.085, 0.08));
  d = smin(d, blob(q, vec3(-0.12, 0.06, 0.01), vec3(0.11, 0.085, 0.075)), 0.05);
  d = smin(d, blob(q, vec3(-0.25, 0.05, 0.0), vec3(0.11, 0.07, 0.065)), 0.05);
  d = smin(d, blob(q, vec3(-0.36, 0.03, 0.01), vec3(0.09, 0.045, 0.055)), 0.05);
  d = smin(d, blob(q, vec3(-0.17, 0.12, -0.02), vec3(0.07, 0.06, 0.06)), 0.05);
  d = smin(d, blob(q, vec3(0.11, 0.04, -0.01), vec3(0.09, 0.06, 0.065)), 0.05);
  d = smin(d, blob(q, vec3(0.2, 0.022, 0.01), vec3(0.08, 0.035, 0.05)), 0.05);
  d = smin(d, blob(q, vec3(-0.03, 0.12, -0.02), vec3(0.055, 0.07, 0.055)), 0.05);
  d = smin(d, blob(q, vec3(-0.08, 0.012, 0.0), vec3(0.36, 0.03, 0.07)), 0.04);
  return d;
}

// Hermite curve that rises vertically from the pad and meets the vehicle along its axis.
float trailX(float y, vec2 top) {
  float span = max(top.y, 0.01);
  float k = sat(y / span);
  float slope = uAxis.x / max(uAxis.y, 0.3) * span;
  return top.x * k * k * (3.0 - 2.0 * k) + slope * k * k * (k - 1.0);
}

float trailShape(vec3 p, vec2 top) {
  float span = max(top.y, 0.01);
  float below = max(top.y - p.y, 0.0);
  float k = sat(p.y / span);
  float cx = trailX(p.y, top);
  float r = 0.007 + 0.022 * sqrt(below) + 0.012 * (1.0 - k) * (1.0 - k);
  float d = length(vec2(p.x - cx, p.z)) - r;
  d = max(d, p.y - top.y + 0.03);
  return d;
}

float shapeDen(vec3 q, float d, float amp, float edge, bool fine) {
  if (d > amp * 0.6) return 0.0;
  vec3 n = texture(uVol, q).rgb;
  float base = sat((-d + (n.r - 0.55) * amp + (n.b - 0.5) * amp * 0.5) / edge);
  if (fine && base > 0.0) {
    vec3 m = texture(uVol, q * 2.6 + 0.2).rgb;
    base = sat(base * 1.25 - (1.0 - m.g) * 0.5 * (1.0 - base * 0.5) - (1.0 - m.r) * 0.25);
  }
  return base;
}

float density(vec3 p, vec2 top, bool fine) {
  float t = uTime;
  float dg = groundShape(p);
  float g = 0.0;
  if (dg < 0.05) g = shapeDen(p * 3.0 + vec3(t * 0.004, -t * 0.008, t * 0.003), dg, 0.075, 0.018, fine);
  float dt = trailShape(p, top);
  float tr = 0.0;
  if (dt < 0.02) tr = shapeDen(p * vec3(5.0, 4.0, 5.0) + vec3(0.0, -t * 0.01, 0.3), dt, 0.03, 0.014, fine) * uTrail * smoothstep(0.05, 0.2, top.y - p.y);
  return max(g, tr * 0.8) * smoothstep(-0.012, 0.025, p.y);
}

void main() {
  vec2 sp = screenPos();
  float S = uPad.z;
  vec2 p = (sp - uPad.xy) / S;
  vec2 top = (uRocket.xy - uPad.xy) / S;
  if (p.y < -0.015 || p.y > max(top.y, 0.25) || abs(p.x - top.x * 0.5) > 0.6 + abs(top.x)) {
    outColor = vec4(0.0);
    outFront = vec4(0.0);
    return;
  }
  float zMax = 0.11;
  float dz = 2.0 * zMax / float(uSteps);
  float z = zMax - dz * ign(gl_FragCoord.xy);
  vec3 acc = vec3(0.0), accF = vec3(0.0);
  float T = 1.0, TF = 1.0;
  vec3 L1 = vec3(0.0, 0.05, 0.03);
  for (int i = 0; i < 64; i++) {
    if (i >= uSteps || T < 0.02) break;
    vec3 pos = vec3(p, z);
    z -= dz;
    float den = density(pos, top, true);
    if (den < 0.01) continue;
    // Nearest point on the flame.
    float fy = clamp(pos.y, 0.06, max(top.y, 0.07));
    vec3 Lf = vec3(trailX(fy, top), fy, 0.0);
    float flameI = exp(-(top.y - fy) * 9.0) * 0.8 + 1.2 * exp(-max(fy - 0.06, 0.0) * 14.0);
    vec3 toL = Lf - pos;
    float ld = length(toL) + 1e-4;
    vec3 ldir = toL / ld;
    float occ = density(pos + ldir * min(ld, 0.01), top, true) * 0.7
      + density(pos + ldir * min(ld, 0.03), top, false)
      + density(pos + ldir * min(ld, 0.07), top, false);
    float trans = exp(-occ * 1.5);
    float fall = 1.0 / (1.0 + sq(ld / 0.05));
    vec3 fire = mix(vec3(1.0, 0.36, 0.1), vec3(1.0, 0.62, 0.32), trans * fall) * flameI * fall * (0.08 + trans) * 3.6 * uThrust;
    fire += vec3(1.0, 0.32, 0.1) * exp(-length(pos - L1) * 8.0) * 0.12 * uThrust;

    // Sky fill from above and warm rim from the afterglow.
    float up = density(pos + vec3(0.0, 0.012, 0.0), top, true) * 0.5 + density(pos + vec3(0.0, 0.04, 0.0), top, false);
    float side = density(pos + vec3(0.02, 0.008, -0.005), top, true) * 0.6 + density(pos + vec3(0.05, 0.02, -0.01), top, false);
    vec3 amb = vec3(0.016, 0.022, 0.042) * (0.25 + 1.4 * exp(-up * 2.0));
    amb += vec3(0.22, 0.10, 0.07) * exp(-side * 2.2) * (0.25 + smoothstep(0.1, 0.6, pos.y));
    float a = 1.0 - exp(-den * dz * 180.0);
    // The near, lower part of the cloud passes in front of the tower.
    if (pos.z > 0.035 && pos.y < 0.2) {
      float af = a * 0.85 * (1.0 - smoothstep(0.08, 0.2, pos.y));
      accF += TF * af * (amb + fire);
      TF *= 1.0 - af;
    } else {
      acc += T * a * (amb + fire);
      T *= 1.0 - a;
    }
  }
  outColor = vec4(enc(acc * uPad.w), (1.0 - T) * uPad.w);
  outFront = vec4(enc(accF * uPad.w), (1.0 - TF) * uPad.w);
}`;
