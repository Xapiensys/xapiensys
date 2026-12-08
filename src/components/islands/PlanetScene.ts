/**
 * Planeta del hero en WebGL nativo (sin Three.js): un solo triángulo a pantalla completa y
 * la esfera se resuelve por píxel en el fragment shader (normal analítica + textura
 * equirectangular). Pesa unos pocos KB y no tiene geometría que subir.
 *
 * - Se arrastra con el mouse o el dedo (inercia) y con las flechas del teclado.
 * - El cursor reacciona: el planeta se inclina levemente hacia el puntero.
 * - Posición y tamaño salen de CSS (`--planet-x`, `--planet-y`, `--planet-rw`, `--planet-rh`)
 *   para que el fallback CSS y el WebGL coincidan en cada breakpoint.
 */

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
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log ?? 'shader');
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('program');
  const vs = compile(gl, gl.VERTEX_SHADER, VS);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FS);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link');
  return program;
}

function loadTexture(gl: WebGLRenderingContext, src: string): Promise<WebGLTexture> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const texture = gl.createTexture();
      if (!texture) return reject(new Error('texture'));
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      resolve(texture);
    };
    image.onerror = () => reject(new Error('texture'));
    image.src = src;
  });
}

/** Vector unitario de una coordenada geográfica, con la misma convención que el shader. */
function geoVector(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

export interface PlanetLayout {
  /** Centro y radio en px CSS, relativos a la esquina superior izquierda del escenario. */
  cx: number;
  cy: number;
  r: number;
}

/** Lee la geometría del planeta desde las variables CSS del escenario. */
export function readPlanetLayout(stage: HTMLElement): PlanetLayout {
  const css = getComputedStyle(stage);
  const num = (name: string, fallback: number) => {
    const value = Number.parseFloat(css.getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  return {
    cx: num('--planet-x', 0.8) * w,
    // --planet-yw (fracción del ancho) manda cuando existe: en móvil la altura depende del texto.
    cy: Number.isFinite(num('--planet-yw', Number.NaN))
      ? num('--planet-yw', 0) * w
      : num('--planet-y', 1) * h,
    r: Math.min(num('--planet-rw', 0.52) * w, num('--planet-rh', 0.93) * h),
  };
}

const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"]';

export function mountPlanet(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): (() => void) | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  let program: WebGLProgram;
  try {
    program = createProgram(gl);
  } catch {
    return null;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const uCenter = u('uCenter');
  const uRadius = u('uRadius');
  const uYaw = u('uYaw');
  const uPitch = u('uPitch');
  const uTime = u('uTime');
  gl.uniform1i(u('uEarth'), 0);
  gl.uniform3f(u('uLight'), 0.4, 0.8, -0.6);
  gl.uniform3fv(u('uLima'), geoVector(-12.05, -77.04));
  gl.clearColor(0, 0, 0, 0);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MAX_PITCH = 0.6;
  // Encuadre inicial: Sudamérica asoma por el casquete visible, con Lima a la vista.
  let yaw = 1.62;
  let pitch = -0.48;
  let velocity = 0;
  let hoverPitch = 0;
  let hoverYaw = 0;
  let targetHoverPitch = 0;
  let targetHoverYaw = 0;
  let layout = readPlanetLayout(stage);
  let dpr = 1;
  let visible = true;
  let ready = false;
  let frame = 0;
  let last = performance.now();
  const t0 = last;

  const resize = () => {
    layout = readPlanetLayout(stage);
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(stage.clientWidth * dpr));
    const h = Math.max(1, Math.round(stage.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uCenter, layout.cx * dpr, (stage.clientHeight - layout.cy) * dpr);
    gl.uniform1f(uRadius, layout.r * dpr);
    request();
  };

  const draw = (now: number) => {
    frame = 0;
    if (!ready || signal.aborted) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dragging) {
      yaw += velocity * dt;
      velocity *= Math.pow(0.04, dt);
      if (!reduced) yaw += 0.018 * dt;
    }
    hoverPitch += (targetHoverPitch - hoverPitch) * Math.min(1, dt * 3);
    hoverYaw += (targetHoverYaw - hoverYaw) * Math.min(1, dt * 3);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uYaw, yaw + hoverYaw);
    gl.uniform1f(uPitch, Math.max(-MAX_PITCH - 0.4, Math.min(MAX_PITCH, pitch + hoverPitch)));
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (visible && !reduced) request();
    else if (visible && (dragging || Math.abs(velocity) > 0.001)) request();
  };

  function request() {
    if (!frame && visible && ready) frame = requestAnimationFrame(draw);
  }

  // --- Interacción -------------------------------------------------------------------------
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let lastMoveAt = 0;

  const local = (event: PointerEvent) => {
    const rect = stage.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const overPlanet = (event: PointerEvent) => {
    const { x, y } = local(event);
    return Math.hypot(x - layout.cx, y - layout.cy) <= layout.r * 1.01;
  };

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as Element | null)?.closest(INTERACTIVE)) return;
    if (!overPlanet(event)) return;
    dragging = true;
    velocity = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMoveAt = performance.now();
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
    request();
  };
  const onMove = (event: PointerEvent) => {
    if (dragging) {
      const now = performance.now();
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      const k = 1.6 / Math.max(240, layout.r);
      yaw -= dx * k;
      pitch = Math.max(-MAX_PITCH - 0.4, Math.min(MAX_PITCH, pitch - dy * k * 0.7));
      const elapsed = Math.max(1, now - lastMoveAt) / 1000;
      velocity = (-dx * k) / elapsed;
      lastX = event.clientX;
      lastY = event.clientY;
      lastMoveAt = now;
      request();
      return;
    }
    if (event.pointerType !== 'mouse') return;
    stage.classList.toggle(
      'is-over-planet',
      overPlanet(event) && !(event.target as Element | null)?.closest(INTERACTIVE),
    );
    // Parallax sutil: el planeta "mira" hacia el cursor.
    const rect = stage.getBoundingClientRect();
    targetHoverYaw = ((event.clientX - rect.left) / rect.width - 0.5) * -0.14;
    targetHoverPitch = ((event.clientY - rect.top) / rect.height - 0.5) * 0.08;
    request();
  };
  const onUp = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (performance.now() - lastMoveAt > 80) velocity = 0;
    velocity = Math.max(-3, Math.min(3, velocity));
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    stage.classList.remove('is-dragging');
    request();
  };
  const onLeaveStage = () => {
    targetHoverPitch = 0;
    targetHoverYaw = 0;
    stage.classList.remove('is-over-planet');
  };
  const onKey = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.3 : 0.12;
    if (event.key === 'ArrowLeft') yaw += step;
    else if (event.key === 'ArrowRight') yaw -= step;
    else if (event.key === 'ArrowUp') pitch = Math.min(MAX_PITCH, pitch + step * 0.6);
    else if (event.key === 'ArrowDown') pitch = Math.max(-MAX_PITCH - 0.4, pitch - step * 0.6);
    else return;
    event.preventDefault();
    request();
  };

  stage.addEventListener('pointerdown', onDown, { signal });
  stage.addEventListener('pointermove', onMove, { signal });
  stage.addEventListener('pointerup', onUp, { signal });
  stage.addEventListener('pointercancel', onUp, { signal });
  stage.addEventListener('pointerleave', onLeaveStage, { signal });
  canvas.addEventListener('keydown', onKey, { signal });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  const io = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible) {
      last = performance.now();
      request();
    }
  });
  io.observe(stage);

  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      ready = false;
      stage.classList.remove('planet-ready');
    },
    { signal },
  );

  resize();
  void loadTexture(gl, '/earth/earth-map.jpg')
    .then((texture) => {
      if (signal.aborted) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      ready = true;
      last = performance.now();
      stage.classList.add('planet-ready');
      request();
    })
    .catch(() => {});

  const destroy = () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    io.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  signal.addEventListener('abort', destroy, { once: true });
  return destroy;
}
