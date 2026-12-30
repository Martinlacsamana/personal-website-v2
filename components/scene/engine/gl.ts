export type Program = {
  use: () => void;
  set: (name: string, ...v: number[]) => void;
  ready: () => void;
  attrib: (name: string) => number;
};

export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string, samplers: string[] = []): Program {
  const prog = gl.createProgram()!;
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, src]) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    return s;
  });
  gl.linkProgram(prog);
  const cache = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    let l = cache.get(n);
    if (l === undefined) cache.set(n, (l = gl.getUniformLocation(prog, n)));
    return l;
  };
  return {
    ready() {
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(prog) || "Shader link failed");
      }
      gl.useProgram(prog);
      samplers.forEach((n, i) => gl.uniform1i(loc(n), i));
    },
    use: () => gl.useProgram(prog),
    attrib: (name) => gl.getAttribLocation(prog, name),
    set(name, ...v) {
      const l = loc(name);
      if (!l) return;
      if (v.length === 1) gl.uniform1f(l, v[0]);
      else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
      else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    },
  };
}

export function createTexture(gl: WebGL2RenderingContext, image?: TexImageSource, repeat = false) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (image) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  return tex;
}
