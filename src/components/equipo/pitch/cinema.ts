/**
 * PITCH · fondo cinematográfico persistente (WebGL2, sin librerías). Con fotos del negocio: cada
 * foto entra con un dolly lento y parallax de profundidad (2,5D: el suelo y el centro van más cerca
 * que los bordes), barrido de luz en el color de la marca, aberración leve, viñeta y grano.
 * Fundido cruzado entre fotos. Sin fotos: relieve topográfico generativo en el color de la marca.
 * Cada escena pide un «ánimo» (brillo, desenfoque, saturación, zoom) y el fondo lo alcanza suave.
 */

export type Mood = 'hero' | 'stage' | 'deep';
export interface Cinema {
  setMood(m: Mood): void;
  destroy(): void;
}

const moods: Record<Mood, [number, number, number, number]> = {
  // brillo, desenfoque (bias de mipmap), saturación, zoom extra
  hero: [1, 0, 1.05, 0],
  stage: [0.34, 3.2, 0.7, 0.06],
  deep: [0.2, 4.5, 0.5, 0.1],
};

const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB;
uniform float uMix, uTime, uDollyA, uDollyB, uAspect, uArA, uArB, uHas;
uniform vec2 uPtr, uRes;
uniform vec3 uAccent;
uniform vec4 uMood;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

vec2 cover(vec2 uv, float ar){
  if (uAspect > ar) uv.y = (uv.y - 0.5) * (ar / uAspect) + 0.5;
  else uv.x = (uv.x - 0.5) * (uAspect / ar) + 0.5;
  return uv;
}

vec3 shot(sampler2D t, float ar, float dolly, float seed){
  vec2 cam = vec2(sin(uTime * 0.11 + seed), cos(uTime * 0.09 + seed) * 0.6) * 0.55 + uPtr * 0.9;
  float zoom = 1.04 + 0.12 * dolly + uMood.w;
  vec2 uv = (vUv - 0.5) / zoom + 0.5;
  uv += vec2(0.012, -0.008) * (dolly - 0.5);
  float near = 1.0 - vUv.y;
  float depth = 0.55 * smoothstep(0.1, 1.0, near) + 0.45 * (1.0 - smoothstep(0.0, 0.75, length(vUv - vec2(0.5, 0.45))));
  uv += cam * (depth - 0.45) * 0.034;
  uv = cover(uv, ar);
  vec2 ca = (vUv - 0.5) * 0.0024;
  float b = uMood.y;
  return vec3(texture(t, uv + ca, b).r, texture(t, uv, b).g, texture(t, uv - ca, b).b);
}

vec3 relief(){
  vec2 uv = vUv * vec2(uAspect, 1.0);
  vec2 q = uv * 1.6 + vec2(uTime * 0.018, -uTime * 0.012) + uPtr * 0.08;
  float h = fbm(q + fbm(q * 0.7 + uTime * 0.01));
  float lines = fract(h * 9.0);
  float w = fwidth(h * 9.0) * 1.2;
  float c = smoothstep(w, 0.0, abs(lines - 0.5) - 0.5 + w);
  float fade = smoothstep(0.0, 0.9, h) * (0.35 + 0.65 * smoothstep(1.4, 0.2, length(vUv - vec2(0.72, 0.6)) * 1.6));
  vec3 base = mix(vec3(0.012, 0.014, 0.02), vec3(0.03, 0.035, 0.05), vUv.y);
  base += uAccent * 0.09 * smoothstep(0.9, 0.0, length(vUv - vec2(0.8, 0.7)));
  return base + uAccent * c * 0.55 * fade + vec3(c * 0.06 * fade);
}

void main(){
  vec3 col;
  if (uHas > 0.5) {
    col = mix(shot(uA, uArA, uDollyA, 0.0), shot(uB, uArB, uDollyB, 2.1), smoothstep(0.0, 1.0, uMix));
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(l), col, uMood.z);
    col = mix(col, col * (0.85 + 0.3 * uAccent), 0.18);
  } else {
    col = relief();
  }
  float band = mod(uTime * 0.06, 2.6) - 0.8;
  float d = abs(vUv.x * 0.85 + vUv.y * 0.45 - band);
  float glow = exp(-d * d * 70.0) * 0.16 * uMood.x;
  col += uAccent * glow + glow * 0.35;
  col *= uMood.x;
  vec2 v = (vUv - 0.5) * vec2(uAspect, 1.0);
  col *= smoothstep(1.25, 0.3, length(v) * 0.95);
  col += (hash(vUv * uRes + fract(uTime) * 61.0) - 0.5) * 0.045;
  o = vec4(max(col, 0.0), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? '');
  return s;
}

function parseColor(css: string): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return [0, 0.87, 0.92];
  const n = parseInt(m[1]!, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function startCinema(
  canvas: HTMLCanvasElement,
  opts: { photos: string[]; accent: string; still?: boolean },
): Cinema | null {
  const ctx = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!ctx) return null;
  const gl: WebGL2RenderingContext = ctx;
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(prog) ?? '');
  } catch {
    return null;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = {
    A: u('uA'),
    B: u('uB'),
    mix: u('uMix'),
    time: u('uTime'),
    dA: u('uDollyA'),
    dB: u('uDollyB'),
    aspect: u('uAspect'),
    arA: u('uArA'),
    arB: u('uArB'),
    has: u('uHas'),
    ptr: u('uPtr'),
    res: u('uRes'),
    accent: u('uAccent'),
    mood: u('uMood'),
  };
  gl.uniform1i(U.A, 0);
  gl.uniform1i(U.B, 1);
  gl.uniform3fv(U.accent, parseColor(opts.accent));

  // Texturas: se cargan en orden; la primera que llega ya se muestra.
  const tex: { t: WebGLTexture; ar: number }[] = [];
  const blank = gl.createTexture()!;
  for (const unit of [0, 1]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, blank);
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([8, 9, 12, 255]),
  );
  let alive = true;
  opts.photos.slice(0, 8).forEach((src, i) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (!alive) return;
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      tex[i] = { t, ar: img.naturalWidth / img.naturalHeight };
      if (opts.still) frame(performance.now());
    };
    img.src = src;
  });

  const ready = () => tex.filter(Boolean);
  const HOLD = 7000;
  const FADE = 1800;
  let mood = [...moods.hero];
  let target = [...moods.hero];
  const ptr = [0, 0];
  const ptrT = [0, 0];
  const onMove = (e: PointerEvent) => {
    ptrT[0] = (e.clientX / innerWidth) * 2 - 1;
    ptrT[1] = -((e.clientY / innerHeight) * 2 - 1);
  };
  addEventListener('pointermove', onMove);

  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };
  const ro = new ResizeObserver(() => {
    resize();
    if (opts.still) frame(performance.now());
  });
  ro.observe(canvas);
  resize();

  const t0 = performance.now();
  let raf = 0;
  function frame(now: number) {
    const ms = now - t0;
    const k = opts.still ? 1 : 0.045;
    for (let i = 0; i < 4; i++) mood[i]! += (target[i]! - mood[i]!) * k;
    ptr[0]! += (ptrT[0]! - ptr[0]!) * 0.04;
    ptr[1]! += (ptrT[1]! - ptr[1]!) * 0.04;
    const list = ready();
    gl.uniform1f(U.has, list.length ? 1 : 0);
    if (list.length) {
      const cyc = HOLD;
      const idx = Math.floor(ms / cyc);
      const local = ms - idx * cyc;
      const a = list[idx % list.length]!;
      const b = list[(idx + 1) % list.length]!;
      const fade = list.length > 1 ? Math.max(0, (local - (cyc - FADE)) / FADE) : 0;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.t);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, b.t);
      gl.uniform1f(U.arA, a.ar);
      gl.uniform1f(U.arB, b.ar);
      gl.uniform1f(U.dA, local / cyc);
      gl.uniform1f(U.dB, Math.max(0, (local - (cyc - FADE)) / cyc));
      gl.uniform1f(U.mix, fade);
    }
    gl.uniform1f(U.time, opts.still ? 12 : ms / 1000);
    gl.uniform1f(U.aspect, canvas.width / canvas.height);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform2f(U.ptr, ptr[0]!, ptr[1]!);
    gl.uniform4f(U.mood, mood[0]!, mood[1]!, mood[2]!, mood[3]!);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!opts.still && alive && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const onVis = () => {
    if (!document.hidden && !opts.still) raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', onVis);
  raf = requestAnimationFrame(frame);

  return {
    setMood(m) {
      target = [...moods[m]];
      if (opts.still) {
        mood = [...target];
        frame(performance.now());
      }
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    },
  };
}
