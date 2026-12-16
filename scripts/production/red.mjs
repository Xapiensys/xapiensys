// Render de recurso local. Requiere three 0.180, Chromium y puppeteer-core.
import puppeteer from 'puppeteer-core';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-swiftshader',
    ...(process.env.CI_SANDBOX === '1' ? ['--no-sandbox'] : []),
  ],
});
try {
  const page = await browser.newPage();
  await mkdir('nodos', { recursive: true });
  const source = await readFile(
    new URL('../build/three.module.js', import.meta.resolve('three')),
    'utf8',
  );
  const core = await readFile(new URL('three.core.js', import.meta.resolve('three')), 'utf8');
  const url = await page.evaluate(
    (text) => URL.createObjectURL(new Blob([text], { type: 'text/javascript' })),
    core,
  );
  await page.evaluate(
    async (code) => {
      const T = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      const scene = new T.Scene();
      scene.background = new T.Color(0x04111e);
      scene.fog = new T.FogExp2(0x04111e, 0.064);
      const camera = new T.PerspectiveCamera(38, 16 / 9, 0.1, 120);
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(1280, 720);
      const group = new T.Group();
      scene.add(group);
      const ball = new T.SphereGeometry(0.14, 16, 12);
      const light = new T.DirectionalLight(0xe0ffff, 3);
      light.position.set(-2, 5, 4);
      scene.add(light, new T.AmbientLight(0x7dbdf0, 1.4));
      const points = [],
        edges = [],
        paths = [];
      for (let layer = 0; layer < 5; layer++) {
        const nodes = [];
        for (let j = 0; j < 7; j++) {
          const theta = (j / 7 + 0.08 * layer) * Math.PI * 2;
          const p = new T.Vector3(2.3 * (layer - 2), 2.2 * Math.cos(theta), 2.2 * Math.sin(theta));
          const sphere = new T.Mesh(
            ball,
            new T.MeshStandardMaterial({ color: 0x46ffdb, roughness: 0.24, emissive: 0x066f75 }),
          );
          sphere.position.copy(p);
          group.add(sphere);
          nodes.push(sphere);
          if (layer)
            for (const k of [j, (j + 1) % 7, (j + 4) % 7]) {
              const q = points[layer - 1][k].position;
              edges.push(q, p);
              const marker = new T.Mesh(
                ball,
                new T.MeshBasicMaterial({ color: k === j ? 0xff9765 : 0x85fff1 }),
              );
              marker.scale.setScalar(k === j ? 0.49 : 0.24);
              paths.push({ q, p, marker, layer });
              group.add(marker);
            }
        }
        points.push(nodes);
      }
      group.add(
        new T.LineSegments(
          new T.BufferGeometry().setFromPoints(edges),
          new T.LineBasicMaterial({ color: 0x4497a6, transparent: true, opacity: 0.53 }),
        ),
      );
      const cloud = Array.from(
        { length: 900 },
        (_, i) =>
          new T.Vector3(
            14 * Math.sin(35.2 * i),
            9 * Math.sin(7.89 * i),
            -10 + 15 * Math.cos(2.35 * i),
          ),
      );
      scene.add(
        new T.Points(
          new T.BufferGeometry().setFromPoints(cloud),
          new T.PointsMaterial({ size: 0.026, color: 0x64c2f3 }),
        ),
      );
      window.draw = (t) => {
        camera.position.set(9 - 12 * t, 3.4 - 2.9 * t, 11 + 4 * t);
        camera.lookAt(0, 0, 0);
        group.rotation.x = t * 1.42;
        group.rotation.z = 0.12;
        for (const { p, q, marker, layer } of paths)
          marker.position.lerpVectors(q, p, (4 * t + 0.26 * layer) % 1);
        for (const [layer, nodes] of points.entries())
          for (const n of nodes) n.scale.setScalar(1 + 0.37 * Math.sin(t * 24 - layer * 2));
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/jpeg', 0.965).split(',')[1];
      };
    },
    source.replaceAll('./three.core.js', url),
  );
  for (let i = 0; i < 90; i++) {
    const data = await page.evaluate((t) => window.draw(t), i / 89);
    await writeFile('nodos/' + String(i).padStart(3, '0') + '.jpg', Buffer.from(data, 'base64'));
  }
} finally {
  await browser.close();
}
