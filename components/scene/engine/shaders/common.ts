export const COMMON = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
layout(location = 0) out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uEncode;

const float PI = 3.14159265;
const vec3 FIRE = vec3(1.0, 0.47, 0.17);

// Without float render targets, values are packed into 8 bits.
vec3 enc(vec3 c) { return uEncode > 0.5 ? sqrt(clamp(c / 8.0, 0.0, 1.0)) : c; }
vec3 dec(vec3 c) { return uEncode > 0.5 ? c * c * 8.0 : c; }

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 hash32(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float sq(float x) { return x * x; }
float sat(float x) { return clamp(x, 0.0, 1.0); }

vec2 screenPos() { return (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0); }
`;
