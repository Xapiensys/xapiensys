/** Lógica de /ingresar: cambia de vista y habla con /api/auth/* (Better Auth). */
import { authError, E164 } from '@/lib/account';
import { normalizePhone } from '@/lib/phone';
import { mountTurnstile, turnstileSiteKey } from '@/lib/turnstileClient';
import { bootReveal, busy, post } from './api';

type View = 'entrar' | 'crear' | 'recuperar' | 'nueva' | 'telefono' | 'codigo' | 'aviso';
interface Otp {
  phone: string;
  purpose: 'login' | 'signup' | 'reset';
  signup?: { name: string; password: string };
}

const HOME = '/cuenta';

export function bootLogin(): void {
  const root = document.querySelector<HTMLElement>('[data-login]');
  const status = root?.querySelector<HTMLElement>('[data-status]');
  if (!root || !status) return;

  const allowEmail = root.dataset.email === 'true';
  const allowPhone = root.dataset.phone === 'true';
  const resetToken = new URLSearchParams(location.search).get('clave');
  // El enlace de un solo uso no se queda en el historial ni en la barra de direcciones.
  if (location.search) history.replaceState(null, '', location.pathname);

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel);
  const say = (text: string, kind: 'error' | 'ok' | 'info' = 'info') => {
    status.textContent = text;
    status.dataset.kind = kind;
  };
  const failed = (code?: string) => {
    say(authError(code), 'error');
    status.scrollIntoView({ block: 'nearest' });
  };

  bootReveal(root);

  /* ---- Turnstile: solo en las vistas que envían un mensaje ---- */
  let current = (root.dataset.view ?? 'entrar') as View;
  const captchaViews: View[] = ['crear', 'recuperar', 'telefono', 'codigo'];
  const captchaBox = $('[data-captcha]');
  let captcha: string | undefined;
  let unmount: (() => void) | null = null;
  const refreshCaptcha = () => {
    unmount?.();
    unmount = null;
    captcha = undefined;
    if (!turnstileSiteKey || !captchaBox || !captchaViews.includes(current)) return;
    unmount = mountTurnstile(captchaBox, (t) => (captcha = t));
  };
  /** Cada token sirve una vez: tras usarlo se pide otro. */
  const guarded = async (path: string, body: Record<string, unknown>) => {
    const res = await post(path, body, captcha ? { 'x-captcha-response': captcha } : {});
    refreshCaptcha();
    return res;
  };

  /* ---- Vistas ---- */
  const show = (view: View) => {
    current = view;
    root.dataset.view = view;
    root.querySelectorAll<HTMLElement>('[data-show]').forEach((el) => {
      el.hidden = !(el.dataset.show ?? '').split(' ').includes(view);
    });
    root.querySelectorAll<HTMLElement>('.tabs [data-go]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.go === view));
    });
    say('');
    refreshCaptcha();
    if (view === 'aviso') $('[data-sent-title]')?.focus();
    else if (view !== 'entrar' && view !== 'crear') {
      $<HTMLInputElement>(`[data-form="${view}"] .af-input`)?.focus();
    }
  };

  const field = (form: HTMLFormElement, name: string) =>
    form.elements.namedItem(name) as HTMLInputElement | null;
  const value = (form: HTMLFormElement, name: string) => field(form, name)?.value ?? '';

  const invalid = (input: HTMLInputElement | null, text: string): null => {
    say(text, 'error');
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.addEventListener('input', () => input.removeAttribute('aria-invalid'), { once: true });
    }
    return null;
  };

  /** «Correo o teléfono»: con arroba es correo; si no, se normaliza a +51… */
  const identify = (form: HTMLFormElement): { email: string } | { phone: string } | null => {
    const input = field(form, 'id');
    const raw = (input?.value ?? '').trim();
    if (!raw) return invalid(input, 'Completa este dato para continuar.');
    const phoneOnly = input?.type === 'tel';
    if (!phoneOnly && allowEmail && (raw.includes('@') || !allowPhone)) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)
        ? { email: raw.toLowerCase() }
        : invalid(input, authError('INVALID_EMAIL'));
    }
    const phone = normalizePhone(raw, 'PE');
    return E164.test(phone) ? { phone } : invalid(input, authError('INVALID_PHONE_NUMBER'));
  };

  const newPasswordOf = (form: HTMLFormElement): string | null => {
    const password = value(form, 'password');
    return password.length >= 8
      ? password
      : invalid(field(form, 'password'), authError('PASSWORD_TOO_SHORT'));
  };

  const enter = () => {
    say('Listo, entrando…', 'ok');
    location.assign(HOME);
  };

  /* ---- Correo enviado ---- */
  const resendMail = $<HTMLButtonElement>('[data-resend-mail]');
  let mailTo = '';
  const sent = (title: string, text: string, verifyEmail = '') => {
    $('[data-sent-title]')!.textContent = title;
    $('[data-sent-text]')!.textContent = text;
    mailTo = verifyEmail;
    if (resendMail) resendMail.hidden = !verifyEmail;
    show('aviso');
  };
  const askVerify = (email: string) =>
    sent(
      'Confirma tu correo',
      `Te enviamos un enlace a ${email}. Ábrelo para activar tu cuenta y entrar. Si no lo ves, revisa tu carpeta de spam.`,
      email,
    );
  resendMail?.addEventListener('click', () => {
    void busy(resendMail, async () => {
      const r = await post('/api/auth/send-verification-email', {
        email: mailTo,
        callbackURL: HOME,
      });
      if (r.ok) say('Te enviamos el enlace otra vez.', 'ok');
      else failed(r.code);
    });
  });

  /* ---- Código por WhatsApp ---- */
  let otp: Otp | null = null;
  const sendCode = async (next: Otp, website = ''): Promise<boolean> => {
    const path =
      next.purpose === 'reset'
        ? '/api/auth/phone-number/request-password-reset'
        : '/api/auth/phone-number/send-otp';
    const r = await guarded(path, { phoneNumber: next.phone, website });
    if (!r.ok) {
      failed(r.code);
      return false;
    }
    otp = next;
    $<HTMLFormElement>('[data-form="codigo"]')?.reset();
    $('[data-target]')!.textContent = next.phone;
    $('[data-reset-only]')!.hidden = next.purpose !== 'reset';
    show('codigo');
    return true;
  };

  const submitCode = async (form: HTMLFormElement) => {
    if (!otp) return show('telefono');
    const { phone: phoneNumber, purpose, signup } = otp;
    const code = value(form, 'code').replace(/\D/g, '');
    if (code.length !== 6) return invalid(field(form, 'code'), 'Escribe los 6 dígitos del código.');

    if (purpose === 'reset') {
      const newPassword = newPasswordOf(form);
      if (!newPassword) return;
      const r = await post('/api/auth/phone-number/reset-password', {
        phoneNumber,
        otp: code,
        newPassword,
      });
      if (!r.ok) return failed(r.code);
      const login = await post('/api/auth/sign-in/phone-number', {
        phoneNumber,
        password: newPassword,
      });
      return login.ok ? enter() : show('entrar');
    }

    const r = await post('/api/auth/phone-number/verify', { phoneNumber, code });
    if (!r.ok) return failed(r.code);
    if (signup) {
      // Si el número ya tenía cuenta, conserva su contraseña (PASSWORD_ALREADY_SET).
      await post('/api/cuenta/clave', { password: signup.password });
      await post('/api/cuenta/perfil', { name: signup.name, consent: true });
    }
    return enter();
  };

  const codeInput = $<HTMLInputElement>('#otp');
  codeInput?.addEventListener('input', () => {
    codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 6);
    if (codeInput.value.length === 6 && otp?.purpose !== 'reset') codeInput.form?.requestSubmit();
  });
  const resend = $<HTMLButtonElement>('[data-resend]');
  resend?.addEventListener('click', () => {
    void busy(resend, async () => {
      if (otp && (await sendCode(otp))) say('Te enviamos otro código.', 'ok');
    });
  });

  /* ---- Envíos ---- */
  const submit: Record<string, (form: HTMLFormElement) => Promise<unknown>> = {
    async entrar(form) {
      const who = identify(form);
      if (!who) return;
      const password = value(form, 'password');
      if (!password) return invalid(field(form, 'password'), 'Escribe tu contraseña.');
      if ('phone' in who) {
        const r = await post('/api/auth/sign-in/phone-number', {
          phoneNumber: who.phone,
          password,
        });
        return r.ok ? enter() : failed(r.code);
      }
      const r = await post('/api/auth/sign-in/email', { ...who, password, callbackURL: HOME });
      if (r.ok) return enter();
      // El servidor ya reenvió el enlace de confirmación.
      return r.code === 'EMAIL_NOT_VERIFIED' ? askVerify(who.email) : failed(r.code);
    },

    async crear(form) {
      const name = value(form, 'name').trim();
      if (name.length < 2) return invalid(field(form, 'name'), authError('INVALID_NAME'));
      const who = identify(form);
      if (!who) return;
      const password = newPasswordOf(form);
      if (!password) return;
      if (!field(form, 'consent')?.checked) {
        return invalid(field(form, 'consent'), authError('CONSENT_REQUIRED'));
      }
      const website = value(form, 'website');
      if ('phone' in who) {
        return sendCode(
          { phone: who.phone, purpose: 'signup', signup: { name, password } },
          website,
        );
      }
      const r = await guarded('/api/auth/sign-up/email', {
        ...who,
        name,
        password,
        consent: true,
        callbackURL: HOME,
        website,
      });
      return r.ok ? askVerify(who.email) : failed(r.code);
    },

    async recuperar(form) {
      const who = identify(form);
      if (!who) return;
      const website = value(form, 'website');
      if ('phone' in who) return sendCode({ phone: who.phone, purpose: 'reset' }, website);
      const r = await guarded('/api/auth/request-password-reset', { ...who, website });
      if (!r.ok) return failed(r.code);
      return sent(
        'Revisa tu correo',
        `Si ${who.email} tiene una cuenta, te llegará un enlace para crear una nueva contraseña. Vence en 1 hora.`,
      );
    },

    async nueva(form) {
      const newPassword = newPasswordOf(form);
      if (!newPassword) return;
      const r = await post('/api/auth/reset-password', { newPassword, token: resetToken });
      if (!r.ok) return failed(r.code);
      show('entrar');
      return say('Contraseña guardada. Ya puedes ingresar con ella.', 'ok');
    },

    async telefono(form) {
      const who = identify(form);
      if (who && 'phone' in who) {
        await sendCode({ phone: who.phone, purpose: 'login' }, value(form, 'website'));
      }
    },

    codigo: submitCode,
  };

  root.querySelectorAll<HTMLFormElement>('form[data-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void busy(form.querySelector<HTMLButtonElement>('[type="submit"]'), async () =>
        submit[form.dataset.form ?? '']?.(form),
      );
    });
  });

  root.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLButtonElement>('[data-go], [data-social]');
    if (!target) return;
    if (target.dataset.go) return show(target.dataset.go as View);
    void busy(target, async () => {
      const r = await post('/api/auth/sign-in/social', {
        provider: target.dataset.social,
        callbackURL: HOME,
        errorCallbackURL: '/ingresar',
      });
      if (r.ok && typeof r.data.url === 'string') location.assign(r.data.url);
      else failed(r.code);
    });
  });
}
