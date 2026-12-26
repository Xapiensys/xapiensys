import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mentions, readBrand, parseItems } from '../src/lib/equipo/marca.ts';
import { mapsPhotos, readCapture } from '../src/lib/equipo/capture.ts';
import { classifyRubro } from '../src/lib/equipo/prospects.ts';
import { pitchLink } from '../src/lib/equipo/pitchLink.ts';
import { clean, sameBusiness } from '../apps/pitch/src/data.js';
import { isPreviewBot } from '../src/lib/server/pitchAccess.ts';
import { imageInfo, isPublicIp } from '../src/lib/server/remote.ts';
import { contrast, onAccent, openHours, showPhone } from '../src/lib/pitch/demoView.ts';

test('La lista pegada separa nombre y precio, y no inventa lo que falta', () => {
  assert.deepEqual(
    parseItems(
      'Ceviche clásico 35\n• Arroz con mariscos ..... S/ 38.50\nChicha morada - S/12\n\nConsulta por WhatsApp',
    ),
    [
      { name: 'Ceviche clásico', price: 35 },
      { name: 'Arroz con mariscos', price: 38.5 },
      { name: 'Chicha morada', price: 12 },
      { name: 'Consulta por WhatsApp' },
    ],
  );
});

test('Un dominio vencido que tomó otro no pasa por la web del negocio', () => {
  const page = (title, body) =>
    readBrand(`<title>${title}</title><body>${body}</body>`, 'https://puertovelero.net/');
  assert.equal(mentions(page('SIRMENANG', 'Play to earn'), 'Puerto Velero'), false);
  assert.equal(mentions(page('Puerto Velero', 'Pescados'), 'Cevichería Puerto Velero'), true);
  assert.equal(mentions(page('PuertoVelero.net', ''), 'Puerto Velero'), true);
  assert.equal(mentions(page('Inicio', 'Clínica San José'), 'Clínica San Jose'), true);
  // Un nombre hecho solo de palabras comunes no alcanza para dudar.
  assert.equal(mentions(page('Inicio', 'Bienvenidos'), 'Restaurante Lima'), true);
});

test('La captura de Maps conserva teléfono, horario compacto y solo fotos de Google', () => {
  const photo = 'https://lh3.googleusercontent.com/grass-cs/AL4_8Wg5';
  const { records, skipped } = readCapture(
    JSON.stringify({
      items: [
        {
          name: 'Puerto Velero',
          category: 'Marisquería',
          phone: '998278783',
          reviews: 1009,
          hours: 'lunes 9 a.m.–6 p.m. | martes 9 a.m.–6 p.m.',
          photos: [photo, 'https://otro.com/x.jpg'],
        },
        { name: '' },
      ],
    }),
  );
  assert.equal(records.length, 1);
  assert.equal(skipped, 1);
  assert.equal(records[0].reviews, 1009);
  assert.deepEqual(records[0].photos, [photo]);
  assert.ok(records[0].hours.length >= 1);
  assert.deepEqual(mapsPhotos('no es una foto'), []);
  assert.equal(classifyRubro('Marisquería'), 'gastronomia');
});

test('La página del negocio entrega teléfono, redes, color y fotos absolutas', () => {
  const r = readBrand(
    `<html><head><title>El Muelle</title><meta name="theme-color" content="#0a6e8a">
     <meta property="og:image" content="/img/portada.jpg"></head>
     <body><img class="logo" src="logo.png" alt="logo"><img src="/img/plato.jpg" width="900" height="600">
     <a href="tel:+51987654321">Llámanos</a><a href="https://www.instagram.com/elmuelle">IG</a>
     <script>var x='<img src="/no.jpg">'</script></body></html>`,
    'https://elmuelle.pe/inicio',
  );
  assert.equal(r.color, '#0a6e8a');
  assert.match(r.phones[0].replace(/\D/g, ''), /987654321$/);
  assert.ok(r.socials.some((s) => s.includes('instagram.com/elmuelle')));
  assert.ok(r.images.includes('https://elmuelle.pe/img/portada.jpg'));
  assert.ok(r.images.includes('https://elmuelle.pe/img/plato.jpg'));
  assert.ok(r.logos.some((u) => u.endsWith('/logo.png')));
  assert.ok(![...r.images, ...r.logos].some((u) => u.includes('no.jpg')));
});

test('El servidor no lee direcciones internas', () => {
  for (const ip of [
    '127.0.0.1',
    '10.0.0.4',
    '172.16.3.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
  ])
    assert.equal(isPublicIp(ip), false, ip);
  for (const ip of ['8.8.8.8', '190.12.80.1', '2607:f8b0:4008:80d::200e'])
    assert.equal(isPublicIp(ip), true, ip);
});

test('Solo se guardan imágenes reconocidas por su contenido', () => {
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
  png.writeUInt32BE(13, 8);
  png.write('IHDR', 12, 'latin1');
  png.writeUInt32BE(640, 16);
  png.writeUInt32BE(480, 20);
  assert.deepEqual(
    { ...imageInfo(png), ext: undefined },
    { mime: 'image/png', w: 640, h: 480, ext: undefined },
  );
  assert.equal(imageInfo(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), null);
  assert.equal(imageInfo(Buffer.from('<html>')), null);
});

test('«Abierto ahora» entiende los horarios habituales y calla si no está seguro', () => {
  const week = openHours(['Lun–Vie 9 a. m.–7 p. m.', 'Sáb 9 a. m.–1 p. m.']);
  assert.ok(week);
  assert.equal(week[0], null);
  assert.deepEqual(week[1], [9, 19]);
  assert.deepEqual(week[6], [9, 13]);
  assert.equal(openHours(['Atendemos previa cita']), null);
  assert.equal(openHours(undefined), null);
});

test('Cualquier color de marca deja legible el texto del botón', () => {
  for (const c of ['#ffcc00', '#0a6e8a', '#e63022', '#777777', '#ffffff', '#000000'])
    assert.ok(contrast(c, onAccent(c)) >= 4.5, c);
});

test('El teléfono se muestra como lo dicta un peruano', () => {
  assert.equal(showPhone('+51987654321'), '987 654 321');
  assert.equal(showPhone('(01) 445-1234'), '(01) 445-1234');
});

test('La web de un negocio no viaja en el pitch de otro', () => {
  assert.ok(sameBusiness('Cevicheria El Muelle', 'Cevichería El Muelle'));
  assert.ok(sameBusiness('El Muelle', 'Cevichería El Muelle'));
  assert.ok(!sameBusiness('Clínica Norte', 'Cevichería El Muelle'));
});

test('La vista previa de WhatsApp no cuenta como visita del dueño', () => {
  const from = (ua) => isPreviewBot(new Request('https://x.pe', { headers: { 'user-agent': ua } }));
  assert.ok(from('WhatsApp/2.24.6.77 A'));
  assert.ok(from('facebookexternalhit/1.1'));
  assert.ok(
    !from('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'),
  );
});

test('El pitch lleva las fotos y el producto real de la demo, nunca los de ejemplo', () => {
  const business = { name: 'El Muelle', rubro: 'gastronomia', district: 'Chorrillos' };
  const demo = {
    origin: 'https://xapiensys.com',
    token: 'abcdefghijklmnopqrstuv',
    data: {
      photos: [{ src: '/p/foto/a.webp' }, { src: 'https://otro.com/x.jpg' }],
      items: [{ name: 'Chilcano' }, { name: 'Ceviche', price: 35 }],
      itemsExample: false,
      business: { phone: 'privado' },
    },
  };
  const read = (link) => Object.fromEntries(new URL(link, demo.origin).searchParams);
  const q = read(pitchLink(business, demo));
  assert.equal(q.foto1, 'https://xapiensys.com/p/foto/a.webp');
  assert.equal(q.foto2, undefined);
  assert.equal(q.servicio, 'Ceviche');
  assert.equal(q.precio, '35');
  assert.equal(q.demo, '/p/abcdefghijklmnopqrstuv');
  assert.ok(!JSON.stringify(q).includes('privado'));
  assert.equal(clean(q).demo, q.demo);
  assert.equal(clean({ ...q, demo: 'https://malo.com' }).demo, '');
  const sample = read(
    pitchLink(business, {
      ...demo,
      data: { ...demo.data, itemsExample: true },
    }),
  );
  assert.equal(sample.servicio, undefined);
});
