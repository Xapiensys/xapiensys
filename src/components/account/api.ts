/** Llamadas del navegador a las rutas de la cuenta. Nunca lanzan: devuelven `code` si algo falla. */
export interface ApiResult {
  ok: boolean;
  /** Código de error de Better Auth o propio (ver `authError` en lib/account.ts). */
  code?: string;
  data: Record<string, unknown>;
}

export async function post(
  path: string,
  body: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Promise<ApiResult> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
    const data = ((await res.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    if (res.ok) return { ok: true, data };
    const code = data.code ?? data.error;
    return { ok: false, code: typeof code === 'string' ? code : 'error', data };
  } catch {
    return { ok: false, code: 'NETWORK', data: {} };
  }
}

/** Muestra u oculta la contraseña del campo vecino (botones `data-reveal-pass`). */
export function bootReveal(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>('[data-reveal-pass]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement?.querySelector('input');
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Ocultar' : 'Mostrar';
      btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
  });
}

/** Deja el botón deshabilitado mientras corre `fn` (evita envíos dobles). */
export async function busy(
  btn: HTMLButtonElement | null | undefined,
  fn: () => Promise<unknown>,
): Promise<void> {
  if (btn?.disabled) return;
  if (btn) btn.disabled = true;
  try {
    await fn();
  } finally {
    if (btn) btn.disabled = false;
  }
}
