const VS = `
attribute vec2 aUv;
uniform mat4 uProjection;
uniform float uRotationY;
uniform float uRotationX;
varying vec2 vUv;
varying vec3 vNormal;
void main() {
  float longitude = (aUv.x - 0.5) * 6.28318530718;
  float latitude = (0.5 - aUv.y) * 3.14159265359;
  vec3 point = vec3(cos(latitude) * sin(longitude), sin(latitude), cos(latitude) * cos(longitude));
  float cy = cos(uRotationY);
  float sy = sin(uRotationY);
  vec3 aroundY = vec3(point.x * cy + point.z * sy, point.y, -point.x * sy + point.z * cy);
  float cx = cos(uRotationX);
  float sx = sin(uRotationX);
  vec3 surface = vec3(aroundY.x, aroundY.y * cx - aroundY.z * sx, aroundY.y * sx + aroundY.z * cx);
  vUv = aUv;
  vNormal = surface;
  gl_Position = uProjection * vec4(surface * 1.18 + vec3(0.0, 0.0, -3.25), 1.0);
}`;

const FS = `
precision mediump float;
uniform sampler2D uEarth;
uniform float uTime;
uniform vec3 uLight;
varying vec2 vUv;
varying vec3 vNormal;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += noise(p) * amp;
    p *= 2.03;
    amp *= 0.5;
  }
  return value;
}
void main() {
  vec3 normal = normalize(vNormal);
  float daylight = dot(normal, normalize(uLight));
  float day = smoothstep(-0.22, 0.16, daylight);
  vec3 land = texture2D(uEarth, vUv).rgb;
  float cloudField = fbm(vUv * vec2(33.0, 17.0) + vec2(uTime * 0.0018, 0.0));
  float clouds = smoothstep(0.62, 0.79, cloudField) * 0.34;
  vec3 color = land * (0.24 + day * 0.96);
  color = mix(color, vec3(0.84, 0.91, 0.97) * (0.42 + day * 0.65), clouds);
  float landMask = smoothstep(0.025, 0.16, land.g - land.b * 0.56);
  float cityPattern = smoothstep(0.84, 0.98, fbm(vUv * vec2(152.0, 78.0)));
  color += vec3(1.0, 0.69, 0.36) * cityPattern * landMask * (1.0 - day) * 0.42;
  vec2 lima = vec2(0.2860, 0.5669);
  float limaDistance = length((vUv - lima) * vec2(0.82, 1.0));
  float pulseRadius = 0.009 + 0.004 * sin(uTime * 2.3);
  float pulse = 1.0 - smoothstep(0.0018, 0.0035, abs(limaDistance - pulseRadius));
  float limaPoint = 1.0 - smoothstep(0.0022, 0.0037, limaDistance);
  color += vec3(0.05, 0.82, 0.92) * pulse * 0.9 + vec3(1.0) * limaPoint;
  float rim = pow(1.0 - max(normal.z, 0.0), 3.2);
  color += vec3(0.02, 0.2, 0.32) * rim * 1.8;
  gl_FragColor = vec4(color, 1.0);
}`;

type Mat4 = Float32Array;

const perspective = (fov: number, aspect: number, near: number, far: number): Mat4 => {
  const f = 1 / Math.tan((fov * Math.PI) / 360);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect,
    0,
    0,
    0,
    0,
    f,
    0,
    0,
    0,
    0,
    (far + near) * nf,
    -1,
    0,
    0,
    2 * far * near * nf,
    0,
  ]);
};

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL shader allocation failed');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? 'WebGL shader compile failed';
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('WebGL program allocation failed');
  const vertex = compile(gl, gl.VERTEX_SHADER, VS);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FS);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) ?? 'WebGL program link failed';
    gl.deleteProgram(program);
    throw new Error(message);
  }
  return program;
}

function sphereMesh(gl: WebGLRenderingContext, segments: number, rows: number): number {
  const vertices = new Float32Array((segments + 1) * (rows + 1) * 2);
  let cursor = 0;
  for (let y = 0; y <= rows; y += 1) {
    for (let x = 0; x <= segments; x += 1) {
      vertices[cursor++] = x / segments;
      vertices[cursor++] = y / rows;
    }
  }
  const indices = new Uint16Array(segments * rows * 6);
  cursor = 0;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < segments; x += 1) {
      const a = y * (segments + 1) + x;
      const b = a + segments + 1;
      indices[cursor++] = a;
      indices[cursor++] = b;
      indices[cursor++] = a + 1;
      indices[cursor++] = b;
      indices[cursor++] = b + 1;
      indices[cursor++] = a + 1;
    }
  }
  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  if (!vertexBuffer || !indexBuffer) throw new Error('WebGL buffer allocation failed');
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  return indices.length;
}

function loadEarthTexture(gl: WebGLRenderingContext): Promise<WebGLTexture> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const texture = gl.createTexture();
      if (!texture) return reject(new Error('WebGL texture allocation failed'));
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      resolve(texture);
    };
    image.onerror = () => reject(new Error('Earth texture could not be loaded'));
    image.src = '/earth/earth-map.jpg';
  });
}

export function mountEvolutionScene(section: HTMLElement, signal: AbortSignal): () => void {
  const stage = section.querySelector<HTMLElement>('[data-evolution-stage]');
  const earth = section.querySelector<HTMLElement>('[data-earth-orb]');
  const canvas = section.querySelector<HTMLCanvasElement>('[data-earth-canvas]');
  if (!stage || !earth || !canvas || signal.aborted) return () => {};

  const motionReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower =
    matchMedia('(max-width: 700px)').matches ||
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 2;
  let journey = 0;
  let renderFrame = () => {};
  const updateJourney = () => {
    const range = Math.max(1, section.offsetHeight - innerHeight);
    journey = Math.max(0, Math.min(1, (scrollY - section.offsetTop) / range));
    section.style.setProperty('--journey', String(journey));
    section.style.setProperty('--morph-opacity', String(Math.min(0.78, journey * 1.15)));
    section.style.setProperty('--copy-planet-opacity', String(Math.max(0, (journey - 0.3) / 0.34)));
    section.style.setProperty('--copy-hero-opacity', String(Math.max(0, 1 - journey / 0.56)));
    const mobile = innerWidth < 700;
    const startX = mobile ? 20 : 25;
    const startY = mobile ? -28 : 0;
    const startScale = mobile ? 0.68 : 0.9;
    const endScale = mobile ? 1.15 : 1.12;
    earth.style.transform = `translate3d(${startX * (1 - journey)}vw, ${startY * (1 - journey)}vh, 0) translate(-50%, -50%) scale(${startScale + journey * (endScale - startScale)})`;
    earth.style.filter = `brightness(${0.7 + journey * 0.3})`;
    section.style.setProperty(
      '--primate-opacity',
      String((innerWidth < 700 ? 0.7 : 1) * (1 - journey)),
    );
    section.style.setProperty('--primate-shift', `${journey * -9}vw`);
    section.style.setProperty('--primate-scale', String(1 - journey * 0.08));
    document.body.toggleAttribute('data-show-home-docks', journey >= 0.98);
    renderFrame();
  };
  addEventListener('scroll', updateJourney, { passive: true, signal });
  addEventListener('resize', updateJourney, { passive: true, signal });
  updateJourney();

  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: !lowPower,
    powerPreference: 'low-power',
    premultipliedAlpha: false,
  });
  if (!gl) return () => {};

  let program: WebGLProgram;
  let indexCount: number;
  try {
    program = createProgram(gl);
    indexCount = sphereMesh(gl, lowPower ? 80 : 128, lowPower ? 40 : 64);
  } catch {
    return () => {};
  }

  gl.useProgram(program);
  const uvLocation = gl.getAttribLocation(program, 'aUv');
  gl.enableVertexAttribArray(uvLocation);
  gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 8, 0);
  const earthLocation = gl.getUniformLocation(program, 'uEarth');
  const projectionLocation = gl.getUniformLocation(program, 'uProjection');
  const rotationYLocation = gl.getUniformLocation(program, 'uRotationY');
  const rotationXLocation = gl.getUniformLocation(program, 'uRotationX');
  const timeLocation = gl.getUniformLocation(program, 'uTime');
  const lightLocation = gl.getUniformLocation(program, 'uLight');
  gl.uniform1i(earthLocation, 0);
  gl.uniform3f(lightLocation, -0.55, 0.2, 0.81);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.clearColor(0, 0, 0, 0);

  let rotationY = (77 * Math.PI) / 180;
  let rotationX = 0;
  let startX = 0;
  let startY = 0;
  let dragging = false;
  let visible = false;
  let frame = 0;
  let startedAt = performance.now();
  let projection = perspective(42, 1, 0.1, 8);
  let destroyed = false;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.5);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    projection = perspective(42, rect.width / rect.height, 0.1, 8);
    gl.uniformMatrix4fv(projectionLocation, false, projection);
    draw(performance.now());
  };

  const draw = (now: number) => {
    if (destroyed || !visible || signal.aborted) return;
    const elapsed = (now - startedAt) / 1000;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(rotationYLocation, rotationY + journey * 0.3);
    gl.uniform1f(rotationXLocation, rotationX - journey * 0.08);
    gl.uniform1f(timeLocation, elapsed);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    frame = motionReduced ? 0 : requestAnimationFrame(draw);
  };
  renderFrame = () => {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !frame) frame = requestAnimationFrame(draw);
      else if (!visible && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    { threshold: 0.01 },
  );
  observer.observe(stage);

  const pointerDown = (event: PointerEvent) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    dragging = true;
    startX = event.clientX;
    startY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
  };
  const pointerMove = (event: PointerEvent) => {
    if (!dragging) return;
    rotationY += (event.clientX - startX) * 0.008;
    rotationX = Math.max(-0.52, Math.min(0.52, rotationX + (event.clientY - startY) * 0.004));
    startX = event.clientX;
    startY = event.clientY;
    if (!frame && visible) frame = requestAnimationFrame(draw);
  };
  const pointerUp = () => {
    dragging = false;
    canvas.classList.remove('is-dragging');
  };
  const keyDown = (event: KeyboardEvent) => {
    const amount = event.shiftKey ? 0.22 : 0.1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      rotationY += event.key === 'ArrowRight' ? amount : -amount;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      rotationX = Math.max(
        -0.52,
        Math.min(0.52, rotationX + (event.key === 'ArrowDown' ? amount : -amount)),
      );
    } else return;
    if (!frame && visible) frame = requestAnimationFrame(draw);
  };
  const contextLost = (event: Event) => {
    event.preventDefault();
    canvas.classList.remove('is-ready');
    earth.classList.remove('is-ready');
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const contextRestored = () => {
    window.location.reload();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  canvas.addEventListener('pointerdown', pointerDown, { signal });
  canvas.addEventListener('pointermove', pointerMove, { signal });
  canvas.addEventListener('pointerup', pointerUp, { signal });
  canvas.addEventListener('pointercancel', pointerUp, { signal });
  canvas.addEventListener('keydown', keyDown, { signal });
  canvas.addEventListener('webglcontextlost', contextLost, { signal });
  canvas.addEventListener('webglcontextrestored', contextRestored, { signal });
  resize();
  updateJourney();

  void loadEarthTexture(gl)
    .then((texture) => {
      if (destroyed || signal.aborted) {
        gl.deleteTexture(texture);
        return;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      canvas.classList.add('is-ready');
      earth.classList.add('is-ready');
      startedAt = performance.now();
      renderFrame();
    })
    .catch(() => {});

  const destroy = () => {
    destroyed = true;
    observer.disconnect();
    resizeObserver.disconnect();
    cancelAnimationFrame(frame);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  signal.addEventListener('abort', destroy, { once: true });
  return destroy;
}
