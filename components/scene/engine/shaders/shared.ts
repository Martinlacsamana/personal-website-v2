/** How many wide glows the backdrop pass can carry. */
export const MAX_GLOWS = 5;

/** Uniforms and helpers shared by the sky and star passes. */
export const SHARED = `
uniform vec2 uRes;
uniform vec4 uHorizon;  // x, y of the top of the limb, radius, unused
uniform vec4 uSun;      // arc position, height above limb, daylight reach, disc visibility
uniform vec4 uShade;    // x where the shade ends, strength, top of a softer band, share of shade lifted there
uniform vec4 uWindow;   // y0, y1 of the clear band, strength outside, unused
uniform vec2 uLowShade; // top y, strength

float sq(float x) { return x * x; }
float sat(float x) { return clamp(x, 0.0, 1.0); }

// Height above the limb and arc length along it, stable for any radius.
vec2 horizon(vec2 p) {
  vec2 r = p - uHorizon.xy;
  float R = uHorizon.z;
  float k = dot(r, r) + 2.0 * R * r.y;
  float len = sqrt(max(R * R + k, 1e-6));
  return vec2(k / (R + len), atan(r.x, r.y + R) * R);
}

vec2 sunPos() {
  float a = uSun.x / uHorizon.z;
  return uHorizon.xy + vec2(sin(a), cos(a)) * (uHorizon.z + uSun.y) - vec2(0.0, uHorizon.z);
}

// How much the scene is held back behind text.
float shade(vec2 p) {
  float side = uShade.y * (1.0 - smoothstep(uShade.x - 0.12, uShade.x + 0.3, p.x));
  float band = smoothstep(uWindow.x - 0.03, uWindow.x + 0.16, p.y) * (1.0 - smoothstep(uWindow.y - 0.16, uWindow.y + 0.03, p.y));
  float lift = uShade.w * (1.0 - smoothstep(uShade.z - 0.16, uShade.z + 0.03, p.y));
  float outside = uWindow.z * (1.0 - band) * (1.0 - lift);
  float low = uLowShade.y * (1.0 - smoothstep(uLowShade.x - 0.08, uLowShade.x, p.y));
  return max(max(side, outside), low);
}
`;
