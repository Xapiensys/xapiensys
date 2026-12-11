/** Lógica de /cuenta: perfil, métodos de ingreso, sesiones y eliminación de la cuenta. */
import { authError, E164 } from '@/lib/account';
import { normalizePhone } from '@/lib/phone';
import { mountTurnstile } from '@/lib/turnstileClient';
import { bootReveal, busy, post, type ApiResult } from './api';

type Kind = 'error' | 'ok' | 'info';

export function bootAccount(): void {
  if (location.search) history.replaceState(null, '', location.pathname);
  bootReveal(document);

  const write = (el: Element | null | undefined, text: string, kind: Kind) => {
    if (!(el instanceof HTMLElement)) return;
    el.textContent = text;
    el.dataset.kind = kind;
  };
  const value = (form: HTMLFormElement, name: string) =>
    (form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? '';
  const checked = (form: HTMLFormElement, name: string) =>
    Boolean((form.elements.namedItem(name) as HTMLInputElement | null)?.checked);

  /* ---- Turnstile del cambio de teléfono (token de un solo uso) ---- */
  let captcha: string | undefined;
  let unmount: (() => void) | null = null;
  const refreshCaptcha = () => {
    unmount?.();
    captcha = undefined;
    const box = document.querySelector<HTMLElement>('[data-captcha]');
    if (box) unmount = mountTurnstile(box, (t) => (captcha = t));
  };

  /* ---- Formularios: devuelven un texto de error, o `null` si todo fue bien ---- */
  let codeSentTo = '';
  const submit: Record<string, (form: HTMLFormElement) => Promise<string | null>> = {
    async bienvenida(form) {
      const name = value(form, 'name').trim();
      if (name.length < 2) return authError('INVALID_NAME');
      if (!checked(form, 'consent')) return authError('CONSENT_REQUIRED');
      const r = await post('/api/cuenta/perfil', { name, consent: true });
      if (r.ok) location.reload();
      return r.ok ? null : authError(r.code);
    },

    async perfil(form) {
      const name = value(form, 'name').trim();
      if (name.length < 2) return authError('INVALID_NAME');
      const r = await post('/api/cuenta/perfil', {
        name,
        company: value(form, 'company'),
        contactPhone: value(form, 'contactPhone').trim(),
      });
      if (r.code === 'datos') return authError('INVALID_PHONE_NUMBER');
      if (!r.ok) return authError(r.code);
      write(form.querySelector('[data-status]'), 'Cambios guardados.', 'ok');
      return null;
    },

    async telefono(form) {
      const phoneNumber = normalizePhone(value(form, 'phone'), 'PE');
      if (!E164.test(phoneNumber)) return authError('INVALID_PHONE_NUMBER');
      if (codeSentTo !== phoneNumber) {
        const r = await post(
          '/api/auth/phone-number/send-otp',
          { phoneNumber },
          captcha ? { 'x-captcha-response': captcha } : {},
        );
        refreshCaptcha();
        if (!r.ok) return authError(r.code);
        codeSentTo = phoneNumber;
        form.querySelector<HTMLElement>('[data-code]')!.hidden = false;
        form.querySelector('[type="submit"]')!.textContent = 'Confirmar número';
        form.querySelector<HTMLInputElement>('[name="code"]')?.focus();
        write(
          form.querySelector('[data-status]'),
          `Enviamos un código por WhatsApp al ${phoneNumber}.`,
          'info',
        );
        return null;
      }
      const code = value(form, 'code').replace(/\D/g, '');
      if (code.length !== 6) return 'Escribe los 6 dígitos del código.';
      const r = await post('/api/auth/phone-number/verify', {
        phoneNumber,
        code,
        updatePhoneNumber: true,
      });
      if (!r.ok) {
        // Código vencido o agotado: el siguiente envío pide uno nuevo.
        if (r.code !== 'INVALID_OTP') codeSentTo = '';
        return authError(r.code);
      }
      location.reload();
      return null;
    },

    async clave(form) {
      const password = value(form, 'password');
      if (password.length < 8) return authError('PASSWORD_TOO_SHORT');
      const r: ApiResult =
        form.dataset.hasPassword === 'true'
          ? await post('/api/auth/change-password', {
              currentPassword: value(form, 'current'),
              newPassword: password,
              revokeOtherSessions: true,
            })
          : await post('/api/cuenta/clave', { password });
      if (!r.ok) return authError(r.code);
      if (form.dataset.hasPassword !== 'true') {
        location.reload();
        return null;
      }
      form.reset();
      write(form.querySelector('[data-status]'), 'Contraseña actualizada.', 'ok');
      return null;
    },

    async eliminar(form) {
      if (!checked(form, 'sure')) return 'Marca la casilla para confirmar.';
      const password = value(form, 'password');
      const r = await post('/api/auth/delete-user', password ? { password } : {});
      if (!r.ok) return authError(r.code);
      location.assign('/');
      return null;
    },
  };

  document.querySelectorAll<HTMLFormElement>('form[data-account]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const status = form.querySelector('[data-status]');
      void busy(form.querySelector<HTMLButtonElement>('[type="submit"]'), async () => {
        write(status, '', 'info');
        const problem = await submit[form.dataset.account ?? '']?.(form);
        if (problem) write(status, problem, 'error');
      });
    });
  });

  /* ---- Botones sueltos ---- */
  const access = document.querySelector('[data-access-status]');
  document.addEventListener('click', (event) => {
    const btn = (event.target as Element).closest('button');
    if (!btn) return;
    const { toggle, link, unlink, verifyEmail } = btn.dataset;

    if (toggle) {
      const panel = document.querySelector<HTMLElement>(`[data-panel="${toggle}"]`);
      if (!panel) return;
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) {
        if (toggle === 'telefono') refreshCaptcha();
        panel.querySelector<HTMLInputElement>('input')?.focus();
      }
    } else if (link) {
      void busy(btn, async () => {
        const r = await post('/api/auth/link-social', {
          provider: link,
          callbackURL: '/cuenta',
          errorCallbackURL: '/cuenta',
        });
        if (r.ok && typeof r.data.url === 'string') location.assign(r.data.url);
        else write(access, authError(r.code), 'error');
      });
    } else if (unlink) {
      void busy(btn, async () => {
        const r = await post('/api/auth/unlink-account', { providerId: unlink });
        if (r.ok) location.reload();
        else write(access, authError(r.code), 'error');
      });
    } else if (verifyEmail) {
      void busy(btn, async () => {
        const r = await post('/api/auth/send-verification-email', {
          email: verifyEmail,
          callbackURL: '/cuenta',
        });
        write(
          btn.parentElement?.querySelector('[data-status]'),
          r.ok ? 'Enlace enviado. Revisa tu correo.' : authError(r.code),
          r.ok ? 'ok' : 'error',
        );
      });
    } else if ('revoke' in btn.dataset) {
      void busy(btn, async () => {
        const r = await post('/api/auth/revoke-other-sessions');
        write(
          access,
          r.ok ? 'Listo: solo queda abierta esta sesión.' : authError(r.code),
          r.ok ? 'ok' : 'error',
        );
      });
    } else if ('signOut' in btn.dataset) {
      void busy(btn, async () => {
        const r = await post('/api/auth/sign-out');
        // /ingresar valida en el servidor y limpia la pista de la cabecera.
        if (r.ok) location.assign('/ingresar');
      });
    }
  });
}
