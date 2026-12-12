/**
 * Dibujo del planeta del hero en WebGL nativo (sin Three.js): un solo triángulo a pantalla
 * completa y la esfera se resuelve por píxel en el fragment shader (normal analítica + textura
 * equirectangular). Pesa unos pocos KB y no tiene geometría que subir.
 *
 * No toca el DOM: corre en un worker (planet.worker.ts) con OffscreenCanvas o, si el navegador
 * no puede, en el hilo principal. PlanetScene.ts le envía tamaño, visibilidad y gestos.
 */

/** Órdenes que PlanetScene envía al dibujo. */
export type PlanetCommand =
  /** Tamaño del canvas y geometría del planeta, en px del canvas (y medida desde abajo). */
  | { type: 'size'; width: number; height: number; cx: number; cy: number; r: number }
  | { type: 'visible'; value: boolean }
  | { type: 'hover'; yaw: number; pitch: number }
  | { type: 'grab' }
  /** Giro por arrastre, en radianes. */
  | { type: 'drag'; yaw: number; pitch: number }
  /** Suelta el planeta con una velocidad (inercia), en radianes por segundo. */
  | { type: 'release'; velocity: number }
  | { type: 'turn'; yaw: number; pitch: number }
  | { type: 'destroy' };

/** `ready`: ya se ve el planeta · `lost`: se perdió el contexto o no se pudo montar. */
export type PlanetStatus = 'ready' | 'lost';

const VS = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FS = `
precision highp float;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uYaw;
uniform float uPitch;
uniform float uTime;
uniform vec3 uLight;
uniform vec3 uLima;
uniform sampler2D uEarth;
const float PI = 3.14159265359;

void main() {
  vec2 p = (gl_FragCoord.xy - uCenter) / uRadius;
  float d = length(p);
  vec3 L = normalize(uLight);
  float facing = dot(p / max(d, 1e-4), normalize(L.xy));
  float aa = 1.6 / uRadius;
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // Atmósfera exterior: halo fino del lado iluminado.
  if (d > 1.0 - aa) {
    float h = max(d - 1.0, 0.0);
    float lit = smoothstep(-0.55, 0.85, facing);
    float glow = (exp(-h * 70.0) * 0.85 + exp(-h * 14.0) * 0.22) * lit;
    col = vec3(0.42, 0.66, 1.0) * glow;
    alpha = glow;
  }

  if (d < 1.0) {
    vec3 n = vec3(p, sqrt(1.0 - d * d));
    float cp = cos(uPitch);
    float sp = sin(uPitch);
    vec3 a = vec3(n.x, n.y * cp + n.z * sp, -n.y * sp + n.z * cp);
    float cy = cos(uYaw);
    float sy = sin(uYaw);
    vec3 w = vec3(a.x * cy - a.z * sy, a.y, a.x * sy + a.z * cy);
    vec2 uv = vec2(atan(w.x, w.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(w.y, -1.0, 1.0)) / PI);
    vec3 tex = texture2D(uEarth, uv).rgb;

    // Gradación cinematográfica: casi monocromo, frío, como la luna de la referencia.
    float lum = dot(tex, vec3(0.299, 0.587, 0.114));
    vec3 base = mix(vec3(lum), tex, 0.12) * vec3(0.86, 0.91, 1.0);
    base = pow(base, vec3(0.9)) * 1.12;

    float ndl = dot(n, L);
    float day = smoothstep(-0.12, 0.6, ndl);
    vec3 surf = base * (0.018 + day * 1.08) + vec3(0.012, 0.015, 0.02);

    // Luces de ciudad muy tenues en el lado nocturno (más brillo donde hay tierra).
    float land = smoothstep(0.08, 0.22, tex.g - tex.b * 0.55 + tex.r * 0.25);
    surf += vec3(0.9, 0.72, 0.5) * land * (1.0 - day) * 0.022;

    // Borde atmosférico interior (fresnel) del lado iluminado.
    float fres = pow(1.0 - n.z, 2.6);
    surf += vec3(0.38, 0.62, 1.0) * fres * smoothstep(-0.35, 0.55, ndl) * 0.6;

    // Lima: punto y pulso cian (la única nota de color de la escena).
    float ld = acos(clamp(dot(normalize(w), uLima), -1.0, 1.0));
    float phase = fract(uTime * 0.4);
    float ring = 0.006 + 0.022 * phase;
    float pulse = (1.0 - smoothstep(0.0, 0.0022, abs(ld - ring))) * (1.0 - phase);
    float dot0 = 1.0 - smoothstep(0.0028, 0.005, ld);
    float halo = exp(-ld * 160.0) * 0.4;
    surf += vec3(0.0, 0.87, 0.92) * (pulse * 0.55 + halo) + vec3(0.85, 1.0, 1.0) * dot0;

    float edge = smoothstep(1.0, 1.0 - aa, d);
    col = mix(col, surf, edge);
    alpha = mix(alpha, 1.0, edge);
  }

  gl_FragColor = vec4(col, alpha);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/**
 * Compila y enlaza sin bloquear. Leer COMPILE_STATUS o LINK_STATUS antes de tiempo obliga al
 * navegador a esperar a la GPU (~180 ms en una laptop); con KHR_parallel_shader_compile se
 * pregunta si ya terminó. Sin la extensión, la lectura final espera como siempre.
 */
async function createProgram(
  gl: WebGLRenderingContext,
  signal: AbortSignal,
): Promise<WebGLProgram> {
  const program = gl.createProgram();
  if (!program) throw new Error('program');
  const vs = compile(gl, gl.VERTEX_SHADER, VS);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  if (parallel) {
    while (
      !signal.aborted &&
      !gl.isContextLost() &&
      !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
    ) {
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
  }
  if (!signal.aborted && !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(program) || 'link');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

/** Descarga la textura ya decodificada: con un <img>, texImage2D la decodifica en el hilo principal. */
async function loadBitmap(src: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error('texture');
  return createImageBitmap(await response.blob());
}

function uploadTexture(gl: WebGLRenderingContext, bitmap: ImageBitmap): void {
  const texture = gl.createTexture();
  if (!texture) throw new Error('texture');
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  bitmap.close();
}

/** Vector unitario de una coordenada geográfica, con la misma convención que el shader. */
function geoVector(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

const MAX_PITCH = 0.6;
/**
 * Pausa entre cuadros cuando el planeta solo gira despacio (~30 fps): el giro es de 1° por
 * segundo y a 120 Hz se ve igual, pero gasta cuatro veces más batería.
 */
const AMBIENT_WAIT = 24;

const clampPitch = (value: number): number =>
  Math.max(-MAX_PITCH - 0.4, Math.min(MAX_PITCH, value));

/** Prepara el dibujo y devuelve el receptor de órdenes. */
export function createPlanetRenderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  onStatus: (status: PlanetStatus) => void,
): (command: PlanetCommand) => void {
  const abort = new AbortController();
  const { signal } = abort;

  // Encuadre inicial: Sudamérica asoma por el casquete visible, con Lima a la vista.
  let yaw = 1.62;
  let pitch = -0.48;
  let velocity = 0;
  let hoverPitch = 0;
  let hoverYaw = 0;
  let targetHoverPitch = 0;
  let targetHoverYaw = 0;
  let dragging = false;
  let visible = true;
  let size: Extract<PlanetCommand, { type: 'size' }> | null = null;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = performance.now();
  const t0 = last;

  let gl: WebGLRenderingContext | null = null;
  /** Existe cuando los shaders y la textura están listos. */
  let uniforms: Record<
    'uCenter' | 'uRadius' | 'uYaw' | 'uPitch' | 'uTime',
    WebGLUniformLocation | null
  > | null = null;

  const request = () => {
    clearTimeout(timer);
    if (!frame && visible && uniforms) frame = requestAnimationFrame(draw);
  };

  function draw(now: number): void {
    frame = 0;
    if (!gl || !uniforms) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (!dragging) {
      yaw += velocity * dt;
      velocity *= Math.pow(0.04, dt);
      yaw += 0.018 * dt;
    }
    hoverPitch += (targetHoverPitch - hoverPitch) * Math.min(1, dt * 3);
    hoverYaw += (targetHoverYaw - hoverYaw) * Math.min(1, dt * 3);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniforms.uYaw, yaw + hoverYaw);
    gl.uniform1f(uniforms.uPitch, clampPitch(pitch + hoverPitch));
    gl.uniform1f(uniforms.uTime, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Movimiento que se nota (arrastre, inercia, inclinación): cada cuadro. Reposo: ~30 fps.
    const moving =
      dragging ||
      Math.abs(velocity) > 0.001 ||
      Math.abs(targetHoverPitch - hoverPitch) + Math.abs(targetHoverYaw - hoverYaw) > 0.0005;
    if (moving) request();
    else if (visible) timer = setTimeout(request, AMBIENT_WAIT);
  }

  const applySize = () => {
    if (!gl || !uniforms || !size) return;
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
    }
    gl.viewport(0, 0, size.width, size.height);
    gl.uniform2f(uniforms.uCenter, size.cx, size.cy);
    gl.uniform1f(uniforms.uRadius, size.r);
    // En este mismo turno: cambiar el tamaño borra el canvas y dejaría un cuadro vacío.
    cancelAnimationFrame(frame);
    draw(performance.now());
  };

  const release = () => {
    uniforms = null;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  };

  const mount = async () => {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    }) as WebGLRenderingContext | null;
    if (!gl) throw new Error('webgl');
    const [program, bitmap] = await Promise.all([
      createProgram(gl, signal),
      loadBitmap('/earth/earth-map.jpg', signal),
    ]);
    if (signal.aborted) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl!.getUniformLocation(program, name);
    gl.uniform1i(u('uEarth'), 0);
    gl.uniform3f(u('uLight'), 0.4, 0.8, -0.6);
    gl.uniform3fv(u('uLima'), geoVector(-12.05, -77.04));
    gl.clearColor(0, 0, 0, 0);
    uploadTexture(gl, bitmap);
    uniforms = {
      uCenter: u('uCenter'),
      uRadius: u('uRadius'),
      uYaw: u('uYaw'),
      uPitch: u('uPitch'),
      uTime: u('uTime'),
    };
    last = performance.now();
    applySize();
    onStatus('ready');
  };

  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      uniforms = null;
      if (!signal.aborted) onStatus('lost');
    },
    { signal },
  );
  mount().catch(() => {
    release();
    if (!signal.aborted) onStatus('lost');
  });

  return (command) => {
    switch (command.type) {
      case 'size':
        size = command;
        applySize();
        return;
      case 'visible':
        visible = command.value;
        if (!visible) clearTimeout(timer);
        else last = performance.now();
        break;
      case 'hover':
        targetHoverYaw = command.yaw;
        targetHoverPitch = command.pitch;
        break;
      case 'grab':
        dragging = true;
        velocity = 0;
        break;
      case 'release':
        dragging = false;
        velocity = command.velocity;
        break;
      case 'drag':
      case 'turn':
        yaw += command.yaw;
        pitch = clampPitch(pitch + command.pitch);
        break;
      case 'destroy':
        abort.abort();
        release();
        return;
    }
    request();
  };
}
