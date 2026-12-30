export const MODEL_VS = `
in vec3 aPos;
in vec3 aNormal;
in vec2 aUV;
uniform mat3 uRot;
uniform mat3 uShadowRot;
uniform vec4 uPlace;  // offset xyz and scale that restore model units
uniform vec4 uBody;
uniform vec4 uFrame;
uniform vec4 uShadowBox; // center xyz and half extent in light space
uniform float uDist;
out vec3 vLocal;
out vec3 vP;
out vec3 vNormal;
out vec2 vUV;
out vec3 vShadow;
void main() {
  vec3 m = uPlace.xyz + aPos * uPlace.w;
  vec3 p = uRot * ((m - vec3(0.0, uBody.w, 0.0)) * uBody.z);
  vLocal = m;
  vP = p;
  vNormal = uRot * aNormal;
  vUV = aUV;
  vShadow = (uShadowRot * (m + aNormal * 0.002) - uShadowBox.xyz) / uShadowBox.w * 0.5 + 0.5;
  float w = 1.0 - p.z / uDist;
  vec2 s = uBody.xy + p.xy / w;
  vec2 c = (s - uFrame.xy) / uFrame.zw * 2.0 - 1.0;
  gl_Position = vec4(c * w, -p.z / uDist * w, w);
}`;

export const SHADOW_VS = `
in vec3 aPos;
uniform mat3 uShadowRot;
uniform vec4 uPlace;
uniform vec4 uShadowBox;
void main() {
  gl_Position = vec4((uShadowRot * (uPlace.xyz + aPos * uPlace.w) - uShadowBox.xyz) / uShadowBox.w, 1.0);
}`;
export const SHADOW_FS = `void main() {}`;

/** Physically based shading for the authored vehicle, reflecting the same sky and Earth as the backdrop. */
export const MODEL_FS = `
in vec3 vLocal;
in vec3 vP;
in vec3 vNormal;
in vec2 vUV;
in vec3 vShadow;
out vec4 outColor;
uniform sampler2D uNoise, uBase, uOrm, uNormal, uDusk, uDay, uNight;
uniform highp sampler2DShadow uShadow;
uniform vec3 uKey, uKeyCol, uRim, uRimCol, uSky, uGround, uBand, uUnder;
uniform vec3 uAxis, uSide, uFace; // the hull's long axis, one side across it, and the side facing the viewer
uniform vec2 uSunAt; // the sun relative to the body
uniform float uSunReach;
uniform float uDawn; // 0..1 how strongly the hull is backlit by sunrise
uniform float uLit; // which way across the key light falls, -1..1
uniform vec4 uState;  // frost, base height, opacity, exposure
uniform vec3 uMat;    // normal scale, camera distance, shadow texel
uniform vec4 uWorld;  // dusk amount, earth amount, horizon dip, deep space
uniform vec3 uSun;    // arc offset from the vehicle, reach, gain
uniform vec4 uLight;  // daylight depth, warmth, surface exposure, atmosphere
uniform vec3 uGlobe;  // pan, zoom, night gain

const float PI = 3.14159265;
float sat(float x) { return clamp(x, 0.0, 1.0); }
float sq(float x) { return x * x; }
float lum(vec3 c) { return dot(c, vec3(0.3, 0.6, 0.1)); }
float ease(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3.0 - 2.0 * t); }
// The ship's hull radius and the half-angle its tiles cover, as authored in scripts/vehicle.
float hullRadius(float y) {
  float t = sat((y - 0.85) / 0.15);
  return 0.038 * pow(max(1.0 - t * t, 0.0), 0.62) * (1.0 - 0.12 * t);
}
float shieldEdge(float y) {
  return 1.52 + 0.2 * ease(0.75, 0.735, y) + 0.22 * ease(0.855, 0.875, y) + 1.9 * pow(ease(0.955, 0.992, y), 1.5);
}
vec3 lin(vec3 c) { return c * c * (0.8 + 0.2 * c); }

// The launch sky, wrapped around the vehicle.
vec3 dusk(vec3 r, float rough) {
  float u = 0.5 + 0.45 * r.x;
  float h = r.y;
  const float H = 481.0 / 720.0;
  float v = h > 0.0 ? H * (1.0 - sat(h * 1.3)) : H + (1.0 - H) * sat(-h * 2.0);
  v = clamp(v, 0.02, 0.98);
  // The plate has no mipmaps, so spread a few taps instead.
  float s = 0.02 + rough * 0.12;
  vec3 c = textureLod(uDusk, vec2(u, v), 0.0).rgb + textureLod(uDusk, vec2(u + s, v), 0.0).rgb + textureLod(uDusk, vec2(u - s, v), 0.0).rgb
    + textureLod(uDusk, vec2(u, clamp(v + s * 0.6, 0.02, 0.98)), 0.0).rgb + textureLod(uDusk, vec2(u, clamp(v - s * 0.6, 0.02, 0.98)), 0.0).rgb;
  c = lin(c * 0.2);
  return c * mix(0.7, 1.6, smoothstep(-0.05, 0.05, h));
}

// Earth below and its atmosphere, following the backdrop's daylight.
vec3 orbit(vec3 r, float rough) {
  float h = r.y + uWorld.z;
  float s = r.x * 0.9;
  float d = abs(s - uSun.x);
  float lit = exp(-sq(d / (uSun.y * 1.4))) * uSun.z;
  float core = exp(-sq(d / (uSun.y * 0.6))) * uLight.y * uSun.z;
  float soft = 0.006 + rough * rough * 0.4;
  float H = 0.018 * uLight.w + rough * rough * 0.2;
  vec3 air = mix(vec3(0.25, 0.5, 1.0), vec3(1.0, 0.5, 0.22), sat(core * 1.1));
  vec3 above = lin(air * (0.08 + 0.9 * lit)) * exp(-max(h, 0.0) / H) * 2.2;
  float depth = max(-h, 0.0) * 0.8;
  vec2 uv = vec2(0.5 + (s * uGlobe.y + uGlobe.x) / 3.2, clamp(depth * uGlobe.y / 0.6 + r.z * 0.15, 0.02, 0.98));
  float lod = 1.5 + rough * 9.0;
  vec3 day = textureLod(uDay, uv, lod).rgb;
  float l = exp(-(sq(d / uSun.y) + sq(depth / uLight.x))) * uSun.z;
  vec3 tint = mix(vec3(1.0, 0.6, 0.4), vec3(1.0), smoothstep(0.1, 0.7, l) * (1.0 - uLight.y * 0.55));
  vec3 below = day * tint * l * uLight.z + textureLod(uNight, uv, lod).rgb * uGlobe.z * (1.0 - smoothstep(0.05, 0.4, l));
  below = mix(below, mix(vec3(0.02, 0.04, 0.1), vec3(0.3, 0.48, 0.85), lit * sat(0.2 + l)), exp(-depth / 0.06) * 0.7);
  // A crisp line where the atmosphere meets the limb.
  vec3 line = lin(mix(air, vec3(0.8, 0.9, 1.0), 0.4)) * exp(-abs(h) / (0.008 + rough * rough * 0.2)) * (0.15 + 1.6 * lit);
  return mix(lin(below) * 2.4, above, smoothstep(-soft, soft, h)) + line;
}

// A long strip of light running beside the hull, seen at radians around it from the viewer.
float strip(float around, float at, float width, float rough) {
  float d = abs(around - at);
  float w = width + rough * rough * 0.9;
  return (1.0 - smoothstep(w * mix(0.55, 0.3, uWorld.w), w, d)) * width / w;
}

vec3 env(vec3 r, float rough) {
  float soft = 0.01 + rough * rough * 0.6;
  // Base fill authored for each phase of flight.
  vec3 c = mix(uGround, uSky * mix(1.2, 0.35, sat(r.y)), smoothstep(-soft, soft, r.y + uWorld.z));
  c += uBand * exp(-abs(r.y + uWorld.z) / (0.02 + rough * rough * 0.4)) * mix(1.4, 0.6, uWorld.y) * (1.0 - uWorld.w);
  if (uWorld.y > 0.0) c += orbit(r, rough) * uWorld.y;
  if (uWorld.x > 0.0) c = mix(c, dusk(r, rough) * 0.8 + c * 0.3, uWorld.x);
  if (uWorld.w > 0.0) {
    // Deep space: a soft echo of the galaxy's warm band, tilted like the backdrop.
    float g = dot(r, normalize(vec3(-0.45, 0.85, 0.25))) + 0.1;
    c += vec3(0.30, 0.24, 0.21) * exp(-sq(g / (0.1 + rough * 0.4))) * uWorld.w;
    // A broad glow gathered around the sun, and a faint cool fill from the opposite side.
    float toSun = sat(dot(r, uKey));
    c += uKeyCol * (pow(toSun, 8.0) * 0.1 + toSun * toSun * 0.012) * uWorld.w;
    c += vec3(0.03, 0.036, 0.05) * pow(sat(dot(r, normalize(vec3(0.4, -0.7, 0.6)))), 2.0) * uWorld.w;
  }
  // Hard-edged sources either side of the hull draw clean highlights down the steel at any attitude.
  float sx = dot(r, uSide);
  float around = atan(abs(sx), dot(r, uFace));
  float lit = 0.5 + 0.5 * uLit * sign(sx);
  float along = dot(r, uAxis);
  // The sources have ends, so highlights swell and fade down the length of the hull.
  float reach = 1.0 - smoothstep(0.5, 0.95, abs(along));
  float swell = (0.75 + 0.35 * cos((vLocal.y - 0.85) * 14.0 + along * 3.0))
    // A key from behind leaves only a thin edge of light on the steel.
    * mix(0.5, 1.0, smoothstep(-0.1, 0.35, uKey.z));
  vec3 key = mix(uKeyCol, vec3(lum(uKeyCol)), 0.35);
  // Up close in deep space the strips sit where the sun's own reflection falls and soften at their edges.
  float keyAt = mix(0.95, clamp(atan(abs(dot(uKey, uSide)), dot(uKey, uFace)), 0.6, 1.5), uWorld.w * 0.6);
  vec3 near = key * swell * (strip(around, keyAt, 0.13, rough) * 0.6 + strip(around, keyAt + 0.65, 0.05, rough) * mix(0.7, 0.55, uWorld.w) + strip(around, 1.0, 0.7, 0.6) * mix(0.06, 0.07, uWorld.w));
  vec3 far = uRimCol * strip(around, 2.0, 0.18, rough) * mix(0.5, 1.0, uWorld.w) + uBand * strip(around, 1.2, 0.25, rough) * 0.25;
  c += mix(far, near, lit) * reach;
  // Backlight wraps along the edge nearest the sun.
  c += uRimCol * reach * strip(around, 2.3, 0.3, rough) * lit * (1.0 - smoothstep(-0.1, 0.35, uKey.z)) * 0.5;
  return c;
}

vec3 perturb(vec3 n, vec3 t) {
  vec3 dp1 = dFdx(vP), dp2 = dFdy(vP);
  vec2 du1 = dFdx(vUV), du2 = dFdy(vUV);
  vec3 a = cross(dp2, n), b = cross(n, dp1);
  vec3 T = a * du1.x + b * du2.x, B = a * du1.y + b * du2.y;
  float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-30));
  return normalize(mat3(T * inv, -B * inv, n) * t);
}

float shadow() {
  float o = uMat.z * 0.8, s = 0.0;
  vec3 p = vShadow - vec3(0.0, 0.0, 0.003);
  s += texture(uShadow, p + vec3(o, o * 0.4, 0.0));
  s += texture(uShadow, p + vec3(-o * 0.4, o, 0.0));
  s += texture(uShadow, p + vec3(-o, -o * 0.4, 0.0));
  s += texture(uShadow, p + vec3(o * 0.4, -o, 0.0));
  return s * 0.25;
}

vec3 direct(vec3 n, vec3 v, vec3 l, vec3 diff, vec3 f0, float rough) {
  float nl = sat(dot(n, l));
  if (nl <= 0.0) return vec3(0.0);
  vec3 h = normalize(v + l);
  float nv = max(dot(n, v), 1e-3), nh = sat(dot(n, h));
  float a = rough * rough, a2 = a * a;
  float D = a2 / (PI * sq(nh * nh * (a2 - 1.0) + 1.0));
  float V = 0.5 / (nl * (nv * (1.0 - a) + a) + nv * (nl * (1.0 - a) + a) + 1e-4);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - sat(dot(h, v)), 5.0);
  // A soft ceiling keeps highlights from clipping to white.
  float sp = D * V * PI;
  return (diff + sp / (1.0 + sp / 10.0) * F) * nl;
}

void main() {
  vec3 base = texture(uBase, vUV).rgb;
  vec3 orm = texture(uOrm, vUV).rgb;
  vec3 tn = texture(uNormal, vUV).xyz * 2.0 - 1.0;
  tn.xy *= uMat.x;
  float ao = orm.r, rough = clamp(orm.g, 0.12, 1.0), metal = orm.b;
  vec3 g = normalize(vNormal);
  vec3 v = normalize(vec3(0.0, 0.0, uMat.y) - vP);
  float y = vLocal.y;
  float px = length(fwidth(vLocal));

  // Redraw the stepped edge of the baked tiles as one clean, antialiased line.
  float wear = 0.0;
  if (uState.y > 0.0 && y > 0.6) {
    float r = hullRadius(y), ang = abs(atan(vLocal.x, vLocal.z));
    float onHull = 1.0 - smoothstep(0.0008, 0.0016, abs(length(vLocal.xz) - r));
    float d = (ang - shieldEdge(y)) * r;
    float band = onHull * (1.0 - smoothstep(0.0035, 0.0055, abs(d)));
    if (band > 0.0) {
      float w = max(px * 0.75, 0.0002);
      float tiled = 1.0 - smoothstep(-w, w, d);
      // Keep the baked detail where it already agrees with the clean edge.
      float wrong = band * sat(abs(tiled - (1.0 - metal)) * 1.5);
      vec3 steel = mix(vec3(0.5, 0.45, 0.41), vec3(0.6), smoothstep(0.0, 0.005, d));
      base = mix(base, mix(steel, vec3(0.038, 0.037, 0.036), tiled), wrong);
      rough = mix(rough, mix(0.33, 0.62, tiled), wrong);
      metal = mix(metal, 1.0 - tiled, wrong);
      ao = mix(ao, 1.0, wrong);
      tn = normalize(mix(tn, vec3(0.0, 0.0, 1.0), band * (1.0 - smoothstep(0.0015, 0.004, abs(d)))));
    }
  }
  // Each welded ring of steel weathers a little differently.
  {
    float turn = atan(vLocal.x, vLocal.z) / (2.0 * PI);
    float ring = fract(sin(floor(y / 0.015) * 12.9898) * 43758.5453) - 0.5;
    wear = textureLod(uNoise, vec2(turn * 4.0, y * 3.0), 0.0).b - 0.5;
    float k = metal * (1.0 - smoothstep(0.002, 0.006, px));
    rough = clamp(rough + (ring * 0.06 + wear * 0.1) * k, 0.12, 1.0);
    wear = (ring * 0.5 + wear * 1.5) * k;
  }
  vec3 n = perturb(g, tn);

  // Frost over the booster's tanks before and just after launch.
  if (uState.x > 0.0 && y < 0.55) {
    float tank = smoothstep(0.1, 0.13, y) * (1.0 - smoothstep(0.27, 0.3, y)) + smoothstep(0.35, 0.37, y) * (1.0 - smoothstep(0.48, 0.5, y));
    float turn = atan(vLocal.x, vLocal.z) / (2.0 * PI);
    float f = tank * uState.x * metal * smoothstep(0.3, 0.65, textureLod(uNoise, vec2(turn * 5.0, y * 1.5), 0.0).r * 0.6 + textureLod(uNoise, vec2(turn * 2.0, y * 4.0), 0.0).g * 0.6);
    base = mix(base, vec3(0.75, 0.78, 0.82), f * 0.5);
    metal -= f * 0.5;
    rough += f * 0.3;
  }
  // Brushed streaks and uneven weathering across the steel, faded out where they would shimmer.
  float close = 1.0 - smoothstep(0.0004, 0.0016, fwidth(y));
  if (close > 0.0 && metal > 0.3) {
    float turn = atan(vLocal.x, vLocal.z) / (2.0 * PI);
    float streak = textureLod(uNoise, vec2(turn * 1.5, y * 40.0), 0.0).r - 0.5;
    float mottle = textureLod(uNoise, vec2(turn * 3.0, y * 6.0), 0.0).g - 0.5;
    float k = close * metal;
    rough = clamp(rough + (streak * 0.07 + mottle * 0.1) * k, 0.12, 1.0);
    base *= 1.0 + (streak * 0.06 + mottle * 0.1) * k;
  }
  // Widen highlights where normals change quickly, against sparkle.
  vec3 dn = fwidth(g);
  rough = clamp(max(rough, sqrt(sat(dot(dn, dn) * 0.8))), 0.12, 1.0);

  vec3 diff = base * (1.0 - metal);
  vec3 f0 = mix(vec3(0.04), base, metal);
  float nv = sat(dot(n, v));
  float sh = shadow();

  vec3 col = direct(n, v, uKey, diff, f0, rough) * uKeyCol * sh * mix(1.0, ao, 0.6);
  col += direct(n, v, uRim, diff, f0, max(rough, 0.35)) * uRimCol * mix(0.5, 0.25, uWorld.w) * ao;

  vec3 r = reflect(-v, n);
  // Keep perturbed reflections above the surface.
  r = normalize(r + g * max(0.0, 0.05 - dot(r, g)));
  vec3 Fe = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
  float spec = sat(ao * ao + (1.0 - ao) * (1.0 - rough) * 0.3);
  // The shaded side of the hull mirrors less of the lit surroundings.
  float facing = smoothstep(-0.6, 0.3, dot(g, uKey));
  col += env(r, rough) * Fe * spec * mix(0.45, 1.0, sh) * mix(mix(0.45, 0.55, uWorld.w), 1.0, facing);
  vec3 amb = mix(uGround, uSky, n.y * 0.5 + 0.5) + uBand * 0.06 + uKeyCol * 0.012;
  col += diff * amb * ao;
  // Brushed steel scatters a little light broadly.
  col += base * metal * uKeyCol * sat(dot(n, uKey)) * 0.02 * sh;

  col += uRimCol * pow(1.0 - sat(dot(g, v)), 4.0) * sat(dot(g, uRim) + 0.1) * mix(0.6, 0.5, uWorld.w) * ao;
  float h = max(y - uState.y, 0.0);
  col += uUnder * exp(-h * 24.0) * (0.15 + 0.85 * (1.0 - nv)) * (0.4 + base) * ao;

  col = max(col, 0.0);
  if (uDawn > 0.0) {
    // Backlit by sunrise: the top sinks into the cool dark of the sky, the underside takes the sun's
    // warmth, strongest nearest the disc, and the edges dissolve into the surrounding glow.
    vec2 toSun = uSunAt - vP.xy;
    float nearSun = exp(-length(toSun) / (uSunReach + 1e-3));
    vec2 dir = normalize(toSun + vec2(0.0, -0.02));
    float under = smoothstep(-0.1, 0.9, dot(normalize(g.xy + 1e-4), dir) * (1.0 - g.z * 0.6));
    float edge = pow(1.0 - sat(dot(g, v)), 2.5);
    float l = lum(col);
    // Cool skylight from above and a little bounce off the lit Earth keep the form readable.
    float fill = 0.5 + 0.5 * dot(n, normalize(vec3(-0.3, 0.6, 0.75)));
    // Steel mirrors a soft band of sky; tiles stay matte.
    float sheen = metal * exp(-sq((dot(r, uSide) * sign(uSide.y + 1e-3) - 0.55) / (0.12 + rough * 0.4)));
    vec3 shade = vec3(0.6, 0.66, 0.9) * (l * 0.3 + ((0.008 + 0.022 * fill * fill) * (0.35 + lum(base)) + sheen * 0.05) * ao * (1.0 + wear * 0.6));
    shade += vec3(0.5, 0.3, 0.2) * 0.05 * sat(0.3 - n.y) * ao;
    vec3 sunlit = vec3(1.6, 0.75, 0.32) * (l * 1.6 + 0.25 * (0.3 + lum(base)) * ao * (1.0 + wear * 0.5)) * (0.45 + 1.1 * nearSun);
    vec3 graded = mix(shade, sunlit, under * (0.35 + 0.65 * under));
    graded += vec3(1.4, 0.75, 0.4) * edge * under * (0.6 + 1.6 * nearSun);
    graded += vec3(0.10, 0.14, 0.28) * edge * (1.0 - under) * 0.8;
    col = mix(col, graded, uDawn);
  }
  // Roll off on the brightest channel so warm light stays warm.
  float peak = max(max(col.r, col.g), max(col.b, 1e-4));
  vec3 kept = col * (clamp((peak * (2.51 * peak + 0.03)) / (peak * (2.43 * peak + 0.59) + 0.14), 0.0, 1.0) / peak);
  col = mix(clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0), kept, 0.35);
  outColor = vec4(pow(col, vec3(1.0 / 2.2)) * uState.w, 1.0) * uState.z;
}`;
