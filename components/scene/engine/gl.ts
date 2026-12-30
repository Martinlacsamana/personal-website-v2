export type Program = {
  use: () => void;
  set: (name: string, ...v: number[]) => void;
  /** Sets a vec4 array from packed values. */
  vec4s: (name: string, v: Float32Array) => void;
  /** Sets a mat3 from a row-major array. */
  mat3: (name: string, m: number[]) => void;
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
    vec4s(name, v) {
      const l = loc(name);
      if (l) gl.uniform4fv(l, v);
    },
    mat3(name, m) {
      const l = loc(name);
      if (l) gl.uniformMatrix3fv(l, true, m);
    },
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

export function createTexture(gl: WebGL2RenderingContext, image?: TexImageSource, repeat = false, mips = true) {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (image) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  return tex;
}

/** Tileable fractal noise in three channels, plus white noise in alpha. */
export function createNoise(gl: WebGL2RenderingContext, rand: () => number) {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  for (let ch = 0; ch < 3; ch++) {
    const acc = new Float32Array(N * N);
    let total = 0;
    for (let cells = 4, amp = 1; cells <= 64; cells *= 2, amp *= 0.55) {
      const grid = Float32Array.from({ length: cells * cells }, rand);
      const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = (x / N) * cells, fy = (y / N) * cells;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        let u = fx - ix, v = fy - iy;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * u;
        const bot = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * u;
        acc[y * N + x] += (top + (bot - top) * v) * amp;
      }
      total += amp;
    }
    for (let i = 0; i < N * N; i++) data[i * 4 + ch] = Math.max(0, Math.min(255, ((acc[i] / total - 0.5) * 2.2 + 0.5) * 255));
  }
  for (let i = 0; i < N * N; i++) data[i * 4 + 3] = rand() * 256;
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}
