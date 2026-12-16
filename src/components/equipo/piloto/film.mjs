import { productos } from './productos.mjs';

const dark = '#08181b',
  paper = '#fff9e8',
  mint = '#53f6cd',
  red = '#ff7357',
  lime = '#d8ff68';
const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
export function createFilm(canvas, script) {
  const c = canvas.getContext('2d', { alpha: false });
  const scale = canvas.width / 1080;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  let studio;
  try {
    studio = productos(Math.min(canvas.width, 960));
  } catch {
    /* El desglose de importes también funciona sin WebGL. */
  }
  function box(x, y, w, h, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function txt(s, y, size, col = paper, x = 540, align = 'center', max = 900) {
    c.font = '700 ' + size + 'px "Space Grotesk", sans-serif';
    c.fillStyle = col;
    c.textAlign = align;
    c.fillText(s, x, y, max);
  }
  function pill(s, y, col = mint, w = 460) {
    box(540 - w / 2, y - 56, w, 80, 40, col);
    txt(s, y, 40, dark, 540, 'center', w - 60);
  }
  function items(mode, u, y, w) {
    const z = w * (0.88 + 0.12 * ease(u * 3) + 0.018 * Math.sin(u * 2));
    c.save();
    c.translate(540, y + 70 * (1 - ease(u * 3)));
    c.rotate(0.04 * Math.sin(u));
    if (studio) c.drawImage(studio.paint(mode, u), -z / 2, -z * 0.4, z, z * 0.8);
    else {
      const list = { pintura: ['2 × S/ 64'], brocha: ['1 × S/ 12'], rodillos: ['2 × S/ 18'] }[
        mode
      ] || ['2 galones', '2 rodillos', '1 brocha'];
      list.forEach((s, i) => {
        const top = (i - (list.length - 1) / 2) * 116;
        box(-260, top - 66, 520, 100, 20, paper);
        txt(s, top, 58, dark, 0);
      });
    }
    c.restore();
  }
  function ticket(u, changed, correct) {
    c.save();
    c.translate(0, (1 - ease(4 * u)) * 48);
    box(94, 390, 892, 877, 32, paper);
    for (let i = 0; i < 25; i++) {
      c.beginPath();
      c.arc(120 + i * 35, 1268, 12, 0, Math.PI * 2);
      c.fillStyle = paper;
      c.fill();
    }
    txt('PEDIDO    /    018', 485, 42, dark, 157, 'left');
    txt('S/', 485, 42, dark, 920, 'right');
    box(152, 524, 776, 4, 0, dark);
    const n = changed && u >= 1.45 ? 1 : 2;
    const highlight = changed && u >= 3.3;
    const progress = correct ? u - 0.45 : changed ? 10 : u - 0.2;
    ['Pintura', 'Rodillos', 'Brocha'].forEach((s, i) => {
      c.save();
      c.globalAlpha = ease((progress - i * (correct ? 0.95 : 0.4)) * 4);
      const y = 635 + i * 143;
      if (i === 1) box(123, y - 82, 834, 117, 18, highlight ? red : correct ? mint : '#d9eadd');
      txt(s, y, 57, dark, 155, 'left');
      if (i === 1 && changed) {
        box(478, y - 64, 78, 78, 39, u >= 0.8 && u < 1.45 ? red : dark);
        txt('−', y - 4, 55, paper, 517);
        if (u > 0.78 && u < 1.7) {
          c.strokeStyle = red;
          c.lineWidth = 6;
          c.beginPath();
          c.arc(517, y - 25, 40 + 44 * ease((u - 0.78) * 1.4), 0, Math.PI * 2);
          c.stroke();
        }
      }
      txt([2, correct ? 1 : n, 1][i] + ' × ' + [64, 18, 12][i], y, 47, dark, 660);
      txt([128, correct ? 18 : 36, 12][i], y, 64, dark, 920, 'right');
      c.restore();
    });
    for (let x = 153; x < 920; x += 31) box(x, 995, 16, 4, 0, dark);
    c.globalAlpha = ease((progress - (correct ? 3 : 1.6)) * 4);
    txt('TOTAL', 1146, 49, dark, 155, 'left');
    txt(correct ? 'S/ 158' : 'S/ 176', 1154, 111, dark, 920, 'right');
    c.restore();
  }
  return {
    dispose: () => studio?.dispose(),
    frame(t) {
      const i = script.reduce((a, [at], k) => (t >= at ? k : a), 0);
      const [at, line] = script[i],
        u = t - at;
      const warning = [1, 10, 11].includes(i);
      const grad = c.createRadialGradient(530 + 85 * Math.sin(t), 770, 0, 540, 810, 1050);
      grad.addColorStop(0, warning ? '#763a32' : '#175552');
      grad.addColorStop(1, '#051014');
      c.fillStyle = grad;
      c.fillRect(0, 0, 1080, 1920);
      c.fillStyle = '#ffffff21';
      for (let x = 32; x < 1080; x += 64)
        for (let y = (t * 9) % 64; y < 1920; y += 64) c.fillRect(x, y, 3, 3);
      txt('X A P I E N S Y S', 167, 32, mint, 88, 'left');
      txt('CASO   /   01', 167, 32, paper, 990, 'right');
      box(90, 204, 900, 6, 3, '#ffffff32');
      box(90, 204, (900 * t) / 60, 6, 3, mint);
      c.save();
      c.translate(0, 42 * (1 - ease(u * 5)));
      if (i <= 1) {
        pill(i ? 'COBRO DE MÁS' : '¿LO COBRAS?', 358, i ? red : lime);
        txt('S/ 176', 704, 300 + 16 * ease(u * 4), paper);
        if (i) {
          c.save();
          c.translate(110, 673);
          c.rotate(-0.17);
          box(0, 0, 885 * ease(u * 3), 27, 13, red);
          c.restore();
        }
        items('', t, 1044, 825);
      } else if (i <= 5) {
        const k = i - 2;
        txt(['Ferretería', 'Pintura', 'Rodillos', 'Brocha'][k], 421, 137);
        items(['', 'pintura', 'rodillos', 'brocha'][k], u, 830, 935);
        pill(
          [
            '03   /   PRODUCTOS',
            '2 × S/ 64     =     S/ 128',
            '2 × S/ 18     =     S/ 36',
            '1 × S/ 12     =     S/ 12',
          ][k],
          1320,
          lime,
          648,
        );
      } else if ([6, 9, 10, 11, 13].includes(i)) {
        txt(
          {
            6: 'Todo cuadra',
            9: 'Cambia a uno',
            10: '¿Qué falló?',
            11: 'Subtotal fijo',
            13: 'Nuevo pedido',
          }[i],
          333,
          85,
          warning ? red : paper,
        );
        ticket(i === 6 || i === 13 ? u : t - 29.1, i >= 9 && i <= 11, i === 13);
        if (i === 11) pill('1 × 18    ≠    36', 1370, red);
      } else if (i <= 8) {
        txt('Un momento…', 440, 102);
        box(112, 590, 856, 480, 60, paper);
        box(112, 970, 91, 134, [0, 0, 88, 0], paper);
        txt('CLIENTE', 697, 42, '#11766a', 180, 'left');
        if (i === 7) {
          for (let j = 0; j < 3; j++)
            box(192 + j * 76, 851 + 17 * Math.sin(t * 7 - j), 45, 45, 23, dark);
        } else {
          txt('De los rodillos,', 842, 90, dark, 177, 'left', 720);
          box(165, 880, 679 * ease(u * 1.55), 124, 16, mint);
          txt('déjame uno.', 973, 97, dark, 177, 'left', 695);
        }
        txt('S/ 176', 1332, 143, '#b2cdc8');
      } else if (i === 12) {
        pill('RECALCULAR', 384);
        txt('1 rodillo', 656, 170);
        txt('×  S/ 18', 879, 163, mint);
        box(150, 957, 780, 6, 0, paper);
        c.globalAlpha = ease((u - 1.5) * 2);
        txt('S/ 18', 1220, 243, lime);
      } else if (i <= 15) {
        pill(i === 14 ? 'TOTAL CORRECTO' : 'REVISA EL TOTAL', 418, lime, 565);
        txt('S/ 176', 698, 143, '#c2d6d1');
        c.save();
        c.translate(312, 690);
        c.rotate(-0.2);
        box(0, 0, 470, 14, 7, red);
        c.restore();
        txt('S/ 158', 1038, 294, mint);
        pill('S/ 18 MENOS', 1236, paper);
      } else {
        txt('¿Y sin la brocha?', 425, 105);
        items('brocha', u, 780, 793);
        txt('158 − 12 = ?', 1283, 143, lime);
        for (let j = 0; j < 4; j++)
          box(298 + 125 * j, 1350, 106, 11, 5, t < 56 + j ? mint : '#405757');
      }
      c.restore();
      const words = line.split(' ');
      const mid =
        { 1: 4, 2: 3, 3: 4, 6: 4, 7: 4, 9: 6, 11: 4, 12: 5, 13: 4, 15: 3, 16: 6 }[i] ??
        words.length;
      const lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')].filter(Boolean);
      lines.forEach((s, j) => txt(s, 1515 + j * 78, 64, j ? mint : paper, 520, 'center', 855));
    },
  };
}
