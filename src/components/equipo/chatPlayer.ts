/**
 * Reproduce la conversación de un `PhoneChat`: revela cada mensaje con «escribiendo…» antes de las
 * respuestas del asistente. Devuelve una función para cancelar (al cambiar de escena).
 */
export function playChat(root: HTMLElement, speed = 1): () => void {
  document.documentElement.classList.add('js');
  const items = [...root.querySelectorAll<HTMLElement>('.ph-msg, .ph-lead')];
  const status = root.querySelector<HTMLElement>('[data-chat-status]');
  const timers: number[] = [];
  items.forEach((el) => el.classList.remove('is-shown'));
  root.classList.remove('is-typing');
  let t = 500 / speed;
  for (const el of items) {
    const bot = el.dataset.from === 'bot';
    const words = (el.textContent ?? '').split(/\s+/).length;
    if (bot) {
      timers.push(
        window.setTimeout(() => {
          root.classList.add('is-typing');
          if (status) status.textContent = 'escribiendo…';
        }, t),
      );
      t += Math.min(2200, 700 + words * 45) / speed;
    }
    timers.push(
      window.setTimeout(() => {
        root.classList.remove('is-typing');
        if (status) status.textContent = 'en línea';
        el.classList.add('is-shown');
      }, t),
    );
    t += (bot ? 1400 : Math.min(2400, 900 + words * 60)) / speed;
  }
  return () => timers.forEach((id) => clearTimeout(id));
}
