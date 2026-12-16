import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const pi = Math.PI;
export function productos(width = 960) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setSize(width, Math.round(width * 0.8), false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1.25, 0.1, 45);
  camera.position.set(0, 0, 9);
  function group(parent = scene) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  function light(color, power, x, y, z) {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  scene.add(new T.HemisphereLight(0xf3fbff, 0x465775, 1.65));
  light(0xffefd8, 2.05, -4, 7, 4);
  light(0x56ffea, 4, 2, 4, -4);
  light(0x86b4ff, 1.25, 4, -2, 3);
  function mat(color, metalness = 0, roughness = 0.45) {
    return new T.MeshStandardMaterial({ color, metalness, roughness });
  }
  const chrome = mat('#c7d8e4', 0.63, 0.19),
    black = mat('#202737', 0.32),
    lime = mat('#bbfc50'),
    red = mat('#ff6033'),
    tan = mat('#ebb878');
  function add(g, geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  }
  function rod(g, r, h, m, x, y, z = 0) {
    return add(g, new T.CylinderGeometry(r, r, h, 48), m, x, y, z);
  }
  function box(g, w, h, d, r, m, x, y, z = 0) {
    return add(g, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
  }
  function tube(g, path, r, m) {
    const curve = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
    return add(g, new T.TubeGeometry(curve, 48, r, 8, false), m);
  }
  function texture(w, h, paint) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'));
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const label = texture(1536, 640, (c) => {
    c.fillStyle = '#f9f4e5';
    c.fillRect(0, 0, 1536, 640);
    c.fillStyle = '#143436';
    c.fillRect(0, 395, 1536, 245);
    c.fillStyle = '#2ae5b1';
    c.beginPath();
    c.moveTo(0, 240);
    for (let x = 0; x <= 1536; x += 3) c.lineTo(x, 366 + 83 * Math.sin(x / 122));
    c.lineTo(1536, 475);
    c.lineTo(0, 475);
    c.fill();
    c.fillStyle = '#10232e';
    c.textAlign = 'center';
    c.font = '900 124px Arial';
    c.fillText('TINTA', 768, 253);
    c.font = 'bold 27px Arial';
    c.fillText('X   /   PINTURAS', 768, 103);
    c.fillStyle = '#fff';
    c.font = 'bold 32px Arial';
    c.fillText('LÁTEX    •    1 GAL', 768, 559);
    for (let i = 0; i < 36; i++) c.fillRect(1125 + 6 * i, 511, 1 + (i % 4), 78);
  });
  const wrap = new T.MeshStandardMaterial({ map: label, roughness: 0.37 });
  function tin() {
    const g = group();
    add(g, new T.CylinderGeometry(0.99, 0.99, 2.18, 80, 1, true), wrap);
    for (const y of [-1.09, 1.09]) {
      rod(g, 1.025, 0.09, chrome, 0, y);
      add(g, new T.TorusGeometry(0.99, 0.04, 8, 64), chrome, 0, y).rotation.x = pi / 2;
    }
    rod(g, 0.94, 0.02, black, 0, 1.14);
    rod(g, 0.89, 0.018, chrome, 0, 1.16);
    rod(g, 0.78, 0.01, mat('#37d9b1'), 0, 1.18);
    for (const sign of [-1, 1]) rod(g, 0.115, 0.17, chrome, sign * 1, 0.69).rotation.z = pi / 2;
    tube(
      g,
      [
        [-1.09, 0.69, 0],
        [-1, 0.25, -0.54],
        [0, -0.35, -1.18],
        [1, 0.25, -0.54],
        [1.09, 0.69, 0],
      ],
      0.024,
      chrome,
    );
    return g;
  }
  const fleece = texture(768, 320, (c) => {
    let seed = 47;
    c.fillStyle = '#efebcc';
    c.fillRect(0, 0, 768, 320);
    for (let i = 0; i < 46000; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const x = seed % 768,
        y = (seed >>> 12) % 320;
      c.fillStyle = (x + y / 3) % 128 < 22 ? '#19ae95' : seed & 64 ? '#fffdf588' : '#c6ad8044';
      c.fillRect(x, y, 2, 3);
    }
  });
  const cloth = new T.MeshStandardMaterial({
    map: fleece,
    bumpMap: fleece,
    bumpScale: 0.066,
    roughness: 0.95,
  });
  function roller() {
    const g = group();
    rod(g, 0.38, 2.35, cloth, 0, 1.28).rotation.z = pi / 2;
    for (const x of [-1.17, 1.17]) {
      rod(g, 0.33, 0.07, black, x, 1.28).rotation.z = pi / 2;
      rod(g, 0.16, 0.095, lime, x, 1.28).rotation.z = pi / 2;
    }
    tube(
      g,
      [
        [1.17, 1.28, 0],
        [1.4, 1.28, 0],
        [1.49, 1.18, 0],
        [1.49, 0.63, 0],
        [1.37, 0.49, 0],
        [0.15, 0.16, 0],
        [0, 0, 0],
        [0, -0.59, 0],
      ],
      0.047,
      chrome,
    );
    rod(g, 0.175, 1.38, black, 0, -1.09);
    rod(g, 0.2, 0.19, lime, 0, -0.49);
    for (let i = 0; i < 6; i++) rod(g, 0.186, 0.045, lime, 0, -0.85 - i * 0.14);
    rod(g, 0.19, 0.12, lime, 0, -1.8);
    return g;
  }
  function brush() {
    const g = group();
    add(
      g,
      new T.LatheGeometry(
        [
          [0.01, -2.08],
          [0.22, -2.03],
          [0.25, -1.93],
          [0.19, -0.82],
          [0.33, -0.55],
          [0.33, -0.38],
        ].map((p) => new T.Vector2(...p)),
        48,
      ),
      tan,
    );
    box(g, 1.58, 0.46, 0.45, 0.16, tan, 0, -0.32);
    box(g, 1.65, 0.7, 0.47, 0.055, chrome, 0, 0.11);
    for (const x of [-0.64, 0, 0.64])
      rod(g, 0.053, 0.052, black, x, 0.14, 0.236).rotation.x = pi / 2;
    const bristle = texture(512, 384, (c) => {
      for (let x = 0; x < 512; x++) {
        c.fillStyle = 'hsl(38,58%,' + (68 + 14 * Math.sin(x * 73)) + '%)';
        c.fillRect(x, 0, 1, 384);
        c.fillStyle = 'hsl(13,94%,' + (54 + 4 * Math.sin(19 * x)) + '%)';
        c.fillRect(x, 0, 1, 112 + 9 * Math.sin(x / 17) + 15 * Math.sin(x / 33));
      }
    });
    box(g, 1.54, 1.46, 0.41, 0.025, new T.MeshStandardMaterial({ map: bristle }), 0, 1.17);
    box(g, 1.59, 0.18, 0.44, 0.06, red, 0, 1.83);
    return g;
  }
  const pieces = [tin(), tin(), roller(), roller(), brush()];
  const set = (i, x, y, z, scale, tilt, spin, roll) => {
    const p = pieces[i];
    p.visible = true;
    p.position.set(x, y, z);
    p.scale.setScalar(scale);
    p.rotation.set(tilt, spin, roll, 'ZXY');
  };
  return {
    paint(mode, t) {
      pieces.forEach((o) => (o.visible = false));
      const a = Math.sin(t * 2);
      if (mode === 'pintura') {
        set(0, -1.14, -0.14, 0.33, 1.24, 0.26 + 0.1 * a, -0.52 + t * 0.2, -0.12);
        set(1, 1.13, 0.4, -0.6, 1.14, 0.49, 0.32 - t * 0.1, 0.17);
      } else if (mode === 'rodillos') {
        set(2, -1.11, -0.12, 0.28, 1.04, 0.1, 0.52 * Math.cos(t), 0.28);
        set(3, 1.04, 0.22, -0.55, 0.95, 0.16, -0.65 + 0.16 * t, -0.26);
      } else if (mode === 'brocha') {
        set(4, 0, 0, 0, 1.2, 0.05, Math.sin(t * 2) * 0.65, -0.55 + t * 0.35);
      } else {
        set(0, -1.32, -0.1, 0.35, 1.15, 0.24 + 0.08 * a, -0.24 + 0.22 * a, -0.1);
        set(1, -0.42, 0.8, -1.48, 1.12, 0.38, 0.15 - 0.12 * a, 0.08);
        set(2, 0.74, 0.28, 0.05, 0.9, 0.28, -0.19 + 0.19 * a, -0.27);
        set(3, 1.53, 0.3, -1.25, 0.79, 0.13, 0.36, -0.59);
        set(4, 1.82, -0.55, 0.65, 0.76, 0.32, 0.1 - 0.32 * a, -0.53);
      }
      for (let i = 0; i < pieces.length; i++) pieces[i].position.y += 0.095 * Math.sin(t * 2.2 + i);
      renderer.render(scene, camera);
      return renderer.domElement;
    },
    dispose() {
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
