export const SPRITE_VS = `
in vec2 aPos;
in vec2 aUv;
in vec4 aColor;
in vec2 aMode;
uniform float uAspect;
out vec2 vUv;
out vec4 vColor;
out vec2 vMode;
void main() {
  vUv = aUv;
  vColor = aColor;
  vMode = aMode;
  gl_Position = vec4(aPos.x * 2.0 / uAspect, aPos.y * 2.0, 0.0, 1.0);
}`;

/** Premultiplied output: alpha 0 adds light, alpha 1 covers. */
export const SPRITE_FS = `
in vec2 vUv;
in vec4 vColor;
in vec2 vMode;
uniform sampler2D uTex;
uniform float uTime;
out vec4 outColor;
void main() {
  float mode = vMode.x;
  vec2 uv = vUv;
  if (mode > 2.5 && mode < 3.5) {
    // Soft round glow.
    float r = length(uv * 2.0 - 1.0);
    float g = exp(-r * r * 5.0) * (1.0 - smoothstep(0.6, 1.0, r));
    outColor = vec4(vColor.rgb * g, 0.0);
    return;
  }
  if (mode > 3.5 && mode < 4.5) {
    // Exhaust cone.
    float w = mix(0.08, 1.0, uv.y);
    float g = exp(-pow(abs(uv.x * 2.0 - 1.0) / w, 2.0) * 3.0) * pow(1.0 - uv.y, 2.0) * smoothstep(0.0, 0.08, uv.y);
    outColor = vec4(vColor.rgb * g, 0.0);
    return;
  }
  if (mode > 1.5 && mode < 2.5) {
    // Turbulence in the flame.
    float t = uv.y;
    uv.x += sin(t * 18.0 - uTime * 22.0) * 0.012 * t + sin(t * 41.0 - uTime * 31.0) * 0.01 * t;
  } else if (mode > 4.5) {
    // Slow churn in the smoke.
    float a = vMode.y;
    uv += vec2(sin(uv.y * 9.0 + uTime * 0.5 + uv.x * 5.0), cos(uv.x * 14.0 + uTime * 0.4)) * vec2(0.0025, 0.006) * a;
  }
  vec4 t = texture(uTex, uv);
  outColor = t * vColor;
}`;
