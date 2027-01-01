/*
 * Módulo funcional de las demos (pedido, cotización y reserva). JS plano y autónomo a propósito:
 * el mismo archivo corre en /p/[token], en el pitch y dentro de la web exportada del cliente.
 * No guarda ni envía datos: arma un mensaje y lo abre en el WhatsApp del negocio.
 */
(() => {
  const soles = (n) =>
    'S/ ' +
    n.toLocaleString('es-PE', {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    });
  const hourLabel = (h) => {
    const hh = Math.floor(h) % 24;
    const mm = Math.round((h % 1) * 60);
    return `${hh % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${hh < 12 ? 'a. m.' : 'p. m.'}`;
  };
  const readHours = (el) => {
    try {
      const h = JSON.parse(el.dataset.hours || 'null');
      return Array.isArray(h) && h.length === 7 ? h : null;
    } catch {
      return null;
    }
  };
  const value = (form, name) => String(new FormData(form).get(name) || '').trim();

  // «Abierto ahora · cierra 8 p. m.»: sale del horario del negocio y la hora de Lima.
  for (const el of document.querySelectorAll('[data-open-now]')) {
    const hours = readHours(el);
    if (!hours) continue;
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Lima' }));
    const h = now.getHours() + now.getMinutes() / 60;
    const today = hours[now.getDay()];
    if (today && h >= today[0] && h < today[1])
      el.textContent =
        today[1] - today[0] === 24
          ? 'Abierto las 24 horas'
          : `Abierto ahora · cierra ${hourLabel(today[1])}`;
    else if (today && h < today[0]) el.textContent = `Hoy abre ${hourLabel(today[0])}`;
    else el.textContent = 'Cerrado ahora · deja tu pedido escrito';
  }

  for (const form of document.querySelectorAll('[data-mod]')) {
    const kind = form.dataset.kind;
    const business = form.dataset.business;
    const preview = form.querySelector('[data-preview]');
    const error = form.querySelector('[data-error]');
    const items = [...form.querySelectorAll('[data-item]')];
    const cart = () =>
      items
        .map((el) => ({
          el,
          name: el.dataset.name,
          price: el.dataset.price ? Number(el.dataset.price) : null,
          qty: Number(el.dataset.n || 0),
        }))
        .filter((l) => l.qty > 0);
    const totals = (lines) => ({
      units: lines.reduce((s, l) => s + l.qty, 0),
      sum: lines.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0),
      open: lines.some((l) => l.price === null),
    });

    const paint = () => {
      const lines = cart();
      const { units, sum, open } = totals(lines);
      const list = form.querySelector('[data-lines]');
      list.replaceChildren(
        ...lines.map((l) => {
          const li = document.createElement('li');
          const a = document.createElement('span');
          a.textContent = `${l.qty} × ${l.name}`;
          const b = document.createElement('b');
          b.textContent = l.price === null ? 'Por confirmar' : soles(l.price * l.qty);
          li.append(a, b);
          return li;
        }),
      );
      form.querySelector('[data-empty]').hidden = units > 0;
      const total = open ? (sum ? `${soles(sum)} + por confirmar` : 'Por confirmar') : soles(sum);
      form.querySelector('[data-total]').textContent = units ? total : soles(0);
      const bar = form.querySelector('[data-bar]');
      if (bar) {
        bar.hidden = units === 0;
        bar.querySelector('[data-bar-text]').textContent =
          `${units} ${units === 1 ? 'producto' : 'productos'} · ${total}`;
      }
      preview.hidden = true;
    };
    const setQty = (el, n) => {
      const qty = Math.max(0, Math.min(999, n));
      el.dataset.n = String(qty);
      el.classList.toggle('is-on', qty > 0);
      el.querySelector('[data-qty]').textContent = String(qty);
      el.querySelector('[data-minus]').disabled = qty === 0;
      paint();
    };
    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-plus],[data-minus]');
      if (!b) return;
      const el = b.closest('[data-item]');
      setQty(el, Number(el.dataset.n || 0) + (b.hasAttribute('data-plus') ? 1 : -1));
    });

    // ----- Reserva: próximos días según el horario -----
    const daysBox = form.querySelector('[data-days]');
    const slotsBox = form.querySelector('[data-slots]');
    const chip = (name, val, label, checked) => {
      const l = document.createElement('label');
      l.className = 'm-chip';
      const i = document.createElement('input');
      i.type = 'radio';
      i.name = name;
      i.value = val;
      i.checked = checked;
      const s = document.createElement('span');
      s.textContent = label;
      l.append(i, s);
      return l;
    };
    if (daysBox && slotsBox) {
      const hours = readHours(form);
      const now = new Date();
      const days = [];
      for (let k = 0; k < 14 && days.length < 6; k += 1) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
        const open = hours ? hours[d.getDay()] : d.getDay() ? undefined : null;
        if (open === null) continue;
        if (k === 0 && now.getHours() + 1 >= (open ? open[1] : 18)) continue;
        const label =
          k === 0
            ? 'Hoy'
            : k === 1
              ? 'Mañana'
              : d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' });
        days.push({
          open,
          k,
          label,
          full: d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }),
        });
      }
      const slots = (day) => {
        const list = [];
        if (day.open) {
          const min = day.k === 0 ? now.getHours() + 1 : 0;
          for (let h = Math.ceil(day.open[0]); h < day.open[1]; h += 1)
            if (h >= min && h >= 6 && h <= 22) list.push(hourLabel(h));
        } else list.push('Por la mañana', 'Por la tarde');
        slotsBox.replaceChildren(...list.map((t, i) => chip('hora', t, t, i === 0)));
      };
      daysBox.replaceChildren(...days.map((d, i) => chip('dia', d.full, d.label, i === 0)));
      if (days[0]) slots(days[0]);
      daysBox.addEventListener('change', () => {
        const i = [...daysBox.querySelectorAll('input')].findIndex((x) => x.checked);
        if (days[i]) slots(days[i]);
      });
      form.addEventListener('change', () => (preview.hidden = true));
    } else paint();

    const message = () => {
      const name = value(form, 'nombre');
      const note = value(form, 'nota');
      const out = [];
      if (kind === 'reserva') {
        out.push(
          `Hola, ${business}. Quiero reservar:`,
          `• ${value(form, 'servicio')}`,
          `• ${value(form, 'dia')}, ${value(form, 'hora')}`,
        );
      } else {
        const lines = cart();
        const { sum, open } = totals(lines);
        out.push(
          kind === 'pedido'
            ? `Hola, ${business}. Quiero hacer este pedido:`
            : `Hola, ${business}. Quiero cotizar:`,
          ...lines.map(
            (l) =>
              `• ${l.qty} × ${l.name}${l.price === null ? '' : ' — ' + soles(l.price * l.qty)}`,
          ),
        );
        if (sum)
          out.push(
            open ? `Subtotal: ${soles(sum)} + productos por confirmar` : `Total: ${soles(sum)}`,
          );
        const way = value(form, 'entrega');
        if (way) out.push(way);
      }
      if (name) out.push(`Mi nombre: ${name}`);
      if (note) out.push(note);
      return out.join('\n');
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const missing = kind === 'reserva' ? !value(form, 'dia') : cart().length === 0;
      error.hidden = !missing;
      if (missing) {
        error.textContent =
          kind === 'reserva'
            ? 'Elige un día para continuar.'
            : 'Agrega al menos un producto con el botón +.';
        return;
      }
      const text = message();
      const href = `${form.dataset.wa}?text=${encodeURIComponent(text)}`;
      if (!form.hasAttribute('data-demo')) {
        window.open(href, '_blank', 'noopener');
        return;
      }
      // En la demo se enseña primero el mensaje: es lo que el dueño recibiría en su celular.
      preview.querySelector('[data-bubble]').textContent = text;
      preview.querySelector('a').href = href;
      preview.hidden = false;
      preview.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  // «Reservar» o «Agregar» junto a un servicio: lo deja elegido en el módulo.
  for (const a of document.querySelectorAll('[data-pick]'))
    a.addEventListener('click', () => {
      const radio = [...document.querySelectorAll('[data-mod] input[name="servicio"]')].find(
        (i) => i.value === a.dataset.pick,
      );
      if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
})();
