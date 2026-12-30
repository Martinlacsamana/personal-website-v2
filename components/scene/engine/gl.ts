export type UniformValue = number | readonly number[];

export type Program = {
  use: () => void;
  set: (name: string, value: UniformValue) => void;
  setInt: (name: string, value: number) => void;
  texture: (name: string, unit: number, tex: WebGLTexture, target?: number) => void;
};

export type Target = { tex: WebGLTexture; tex2?: WebGLTexture; fbo: WebGLFramebuffer; width: number; height: number };

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return shader;
}

const VERTEX = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export function createProgram(gl: WebGL2RenderingContext, fragment: string): Program {
  const prog = gl.createProgram()!;
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  let checked = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const loc = (name: string) => {
    let l = locations.get(name);
    if (l === undefined) {
      l = gl.getUniformLocation(prog, name);
      locations.set(name, l);
    }
    return l;
  };
  return {
    use() {
      if (!checked) {
        checked = true;
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog) || "Shader link failed");
        }
      }
      gl.useProgram(prog);
    },
    set(name, v) {
      const l = loc(name);
      if (!l) return;
      if (typeof v === "number") gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
      else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
      else if (v.length === 9) gl.uniformMatrix3fv(l, false, v as number[]);
    },
    setInt(name, v) {
      const l = loc(name);
      if (l) gl.uniform1i(l, v);
    },
    texture(name, unit, tex, target = gl.TEXTURE_2D) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, tex);
      const l = loc(name);
      if (l) gl.uniform1i(l, unit);
    },
  };
}

export function createTexture(gl: WebGL2RenderingContext, wrap: number = gl.CLAMP_TO_EDGE, target: number = gl.TEXTURE_2D) {
  const tex = gl.createTexture()!;
  gl.bindTexture(target, tex);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
  if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrap);
  return tex;
}

export function createTarget(gl: WebGL2RenderingContext, width: number, height: number, hdr: boolean, dual = false): Target {
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  const attach = (i: number) => {
    const tex = createTexture(gl);
    gl.texStorage2D(gl.TEXTURE_2D, 1, hdr ? gl.RGBA16F : gl.RGBA8, width, height);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
    return tex;
  };
  const tex = attach(0);
  if (!dual) return { tex, fbo, width, height };
  const tex2 = attach(1);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  return { tex, tex2, fbo, width, height };
}

export function deleteTarget(gl: WebGL2RenderingContext, t: Target) {
  gl.deleteTexture(t.tex);
  if (t.tex2) gl.deleteTexture(t.tex2);
  gl.deleteFramebuffer(t.fbo);
}

export function drawTo(gl: WebGL2RenderingContext, t: Target | null, width = 0, height = 0) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
  gl.viewport(0, 0, t ? t.width : width, t ? t.height : height);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
