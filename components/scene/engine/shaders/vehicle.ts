export const VEHICLE_VS = `
in vec3 aPos;
in vec3 aNormal;
in float aMat;
uniform mat3 uRot;
uniform vec4 uBody;  // pivot x, y on screen, length, pivot height in the model
uniform vec4 uFrame; // x, y, width, height of the target in screen units
uniform float uDist;
out vec3 vLocal;
out vec3 vLocalN;
out vec3 vNormal;
out vec3 vView;
out vec3 vAxis;
out float vMat;
void main() {
  vec3 p = uRot * ((aPos - vec3(0.0, uBody.w, 0.0)) * uBody.z);
  vLocal = aPos;
  vLocalN = aNormal;
  vNormal = uRot * aNormal;
  vAxis = uRot[1];
  vView = vec3(0.0, 0.0, uDist) - p;
  vMat = aMat;
  float w = 1.0 - p.z / uDist;
  vec2 s = uBody.xy + p.xy / w;
  vec2 c = (s - uFrame.xy) / uFrame.zw * 2.0 - 1.0;
  gl_Position = vec4(c * w, -p.z / uDist * w, w);
}`;

/** Brushed stainless steel and hexagonal heat-shield tile, lit by the same sun and sky as the backdrop. */
export const VEHICLE_FS = `
in vec3 vLocal;
in vec3 vLocalN;
in vec3 vNormal;
in vec3 vView;
in vec3 vAxis;
in float vMat;
out vec4 outColor;
uniform sampler2D uNoise;
uniform vec3 uKey, uKeyCol, uRim, uRimCol, uSky, uGround, uBand, uUnder;
uniform vec4 uState; // frost, base height, opacity, exposure

const float SPLIT = 0.58;
const float TAU = 6.2831853;
float sat(float x) { return clamp(x, 0.0, 1.0); }
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// What the steel mirrors: ground or planet below, a bright horizon, sky above, and the lights.
vec3 env(vec3 r, float rough) {
  float soft = 0.02 + rough * 0.45;
  vec3 c = mix(uGround, uSky * mix(1.4, 0.5, sat(r.y)), smoothstep(-soft, soft, r.y));
  c += uBand * exp(-abs(r.y - 0.02) / (0.04 + rough * 0.35));
  // Structured surroundings give the steel something to mirror.
  c += uSky * 3.0 * smoothstep(0.6 - soft, 0.95, dot(r, normalize(vec3(0.75, 0.3, -0.55))));
  float az = atan(r.x, r.z);
  float strips = smoothstep(0.55 - soft, 0.75, sin(az * 3.0 + r.y * 1.5) * 0.5 + 0.5) * (1.0 - smoothstep(0.3, 0.8, abs(r.y)));
  c += uSky * 1.8 * strips;
  float k = sat(dot(r, uKey));
  c += uKeyCol * (pow(k, mix(600.0, 14.0, rough)) * mix(16.0, 1.4, rough) + pow(k, 6.0) * 0.3);
  c += uRimCol * pow(sat(dot(r, uRim)), mix(40.0, 6.0, rough)) * 1.4;
  return c;
}

// Hexagonal tiling: x is distance to the tile edge, yz the tile id.
vec3 hex(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  vec4 o = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
  vec2 q = abs(o.xy);
  return vec3(0.5 - max(dot(q, s * 0.5), q.x), o.zw);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  if (vMat > 0.5 && dot(n, v) < 0.0) n = -n;
  float y = vLocal.y;
  float ang = atan(vLocal.x, vLocal.z);
  float turn = ang / TAU;
  float px = max(length(fwidth(vLocal)), 1e-5);
  float detail = 1.0 - smoothstep(0.0015, 0.005, px);
  float fine = 1.0 - smoothstep(0.0004, 0.0014, px);

  vec3 albedo = vec3(0.6, 0.6, 0.62);
  float metal = 1.0, rough = 0.2, brushed = 0.0;

  if (vMat < 0.5) {
    float ringF = y * 66.0;
    float ring = floor(ringF), inRing = fract(ringF);
    float segF = turn * 6.0 + ring * 0.37;
    float panel = hash(vec2(ring, mod(floor(segF), 6.0)));
    float edge = 0.5 - abs(inRing - 0.5);
    float seam = (1.0 - smoothstep(0.0, 0.02 + px * 40.0, edge)) * detail;
    seam = max(seam, 0.5 * (1.0 - smoothstep(0.0, 0.01 + px * 20.0, 0.5 - abs(fract(segF) - 0.5))) * fine);
    float streak = texture(uNoise, vec2(turn * 6.0, y * 1.2)).r;
    float blotch = texture(uNoise, vec2(turn * 2.0, y * 4.0) + 0.4).g;
    float brush = texture(uNoise, vec2(turn * 1.0, y * 60.0)).b;
    rough = 0.12 + 0.08 * panel * detail + 0.16 * blotch + 0.12 * (brush - 0.5) * fine;
    albedo *= 0.95 + 0.07 * panel * detail - 0.16 * seam;
    albedo *= 0.92 + 0.14 * streak;
    brushed = 1.0;
    // Each welded ring bulges slightly and sits a hair off true, which breaks up the reflections.
    n = normalize(n + vAxis * ((panel - 0.5) * 0.02 + (inRing - 0.5) * 0.02 + (brush - 0.5) * 0.05 * fine + (blotch - 0.5) * 0.08) * detail);

    float soot = (1.0 - smoothstep(0.0, 0.12, y - uState.y + (streak - 0.5) * 0.12)) * 0.85;
    if (y < SPLIT) {
      float tank = smoothstep(0.1, 0.13, y) * (1.0 - smoothstep(0.27, 0.3, y)) + smoothstep(0.35, 0.37, y) * (1.0 - smoothstep(0.48, 0.5, y));
      float frost = tank * uState.x * smoothstep(0.3, 0.6, blotch * 0.6 + streak * 0.6);
      albedo = mix(albedo, vec3(0.8, 0.83, 0.88), frost * 0.6);
      metal -= frost * 0.6;
      rough += frost * 0.4;
      float vents = step(SPLIT - 0.026, y);
      float slot = mix(0.5, step(0.5, fract(turn * 24.0)), detail);
      albedo *= mix(1.0, 0.06 + 0.25 * slot, vents);
      metal -= vents * 0.5;
    } else {
      // Re-entry scorching along the steel beside the shield.
      float scorch = smoothstep(-0.7, 0.3, cos(ang)) * (0.3 + 0.6 * smoothstep(0.3, 0.8, streak)) ;
      soot = max(soot, scorch);
      vec3 t = hex(vec2(ang * 0.038, y) * 420.0);
      float line = 0.15 - 1.6 * smoothstep(0.94, 0.995, y);
      float shield = smoothstep(line - 0.015, line + 0.015, cos(ang));
      float tile = mix(1.0, (0.65 + 0.8 * hash(t.yz)) * mix(0.4, 1.0, smoothstep(0.0, 0.07, t.x)), fine);
      albedo = mix(albedo, vec3(0.022, 0.022, 0.025) * tile, shield);
      metal = mix(metal, 0.0, shield);
      rough = mix(rough, 0.45 + 0.2 * hash(t.zy) * fine, shield);
      brushed -= shield;
      soot *= 1.0 - shield;
    }
    soot = sat(soot);
    albedo = mix(albedo, albedo * vec3(0.36, 0.28, 0.22), soot);
    rough += soot * 0.3;
    metal -= soot * 0.35;
  } else if (vMat < 1.5) {
    // Flaps: tiled on the windward face, steel behind.
    vec3 t = hex(vLocal.xy * 420.0);
    float tile = mix(1.0, (0.65 + 0.8 * hash(t.yz)) * mix(0.4, 1.0, smoothstep(0.0, 0.07, t.x)), fine);
    float back = step(vLocalN.z, -0.5);
    float rib = mix(1.0, 0.7 + 0.3 * step(0.15, fract(y * 160.0)), fine);
    albedo = mix(vec3(0.016, 0.016, 0.018) * tile, vec3(0.022, 0.022, 0.025) * rib, back);
    metal = 0.0;
    rough = mix(0.6, 0.45, back);
  } else if (vMat < 2.5) {
    albedo = vec3(0.2, 0.2, 0.22);
    rough = 0.35;
  } else if (vMat < 3.5) {
    // Heat-tinted bells with cooling ribs.
    float rib = mix(0.5, 0.5 + 0.5 * sin(y * 2600.0), fine);
    albedo = mix(vec3(0.16, 0.14, 0.16), vec3(0.34, 0.24, 0.17), smoothstep(SPLIT - 0.015, SPLIT + 0.01, y)) * (0.8 + 0.4 * rib);
    rough = 0.32;
  } else {
    albedo = vec3(0.025);
    metal = 0.0;
    rough = 0.8;
  }
  rough = sat(rough);
  metal = sat(metal);

  float ndv = sat(dot(n, v));
  float ndl = sat(dot(n, uKey));
  vec3 r = reflect(-v, n);
  float fres = pow(1.0 - ndv, 5.0);
  vec3 ambient = mix(uGround, uSky, n.y * 0.5 + 0.5);
  vec3 mirror = env(r, rough);
  // Circumferential brushing stretches highlights along the hull.
  if (brushed > 0.0) mirror = mix(mirror, (mirror + env(normalize(r + vAxis * 0.1), rough)) * 0.5, brushed);
  vec3 diffuse = albedo * (uKeyCol * ndl + ambient * 1.5) + mirror * (0.03 + 0.25 * fres) * (1.0 - rough * 0.7);
  vec3 steel = mix(albedo, vec3(1.0), fres * 0.6) * mirror + albedo * uKeyCol * ndl * 0.06;
  vec3 col = mix(diffuse, steel, metal);
  col += uRimCol * pow(1.0 - ndv, 2.5) * sat(dot(n, uRim) + 0.25);
  float h = max(y - uState.y, 0.0);
  col += uUnder * exp(-h * 16.0) * (0.3 + 0.7 * (1.0 - ndv)) * (0.5 + albedo);

  col = max(col, 0.0);
  col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  outColor = vec4(pow(col, vec3(1.0 / 2.2)) * uState.w, 1.0) * uState.z;
}`;
