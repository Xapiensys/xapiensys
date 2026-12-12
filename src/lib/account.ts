/** Cuentas de clientes: constantes y textos compartidos entre servidor y cliente (sin secretos). */
export const socialProviders = ['google', 'facebook', 'github'] as const;
export type SocialProvider = (typeof socialProviders)[number];

export const providerNames: Record<SocialProvider, string> = {
  google: 'Google',
  facebook: 'Facebook',
  github: 'GitHub',
};

/** Teléfono internacional: `+` y entre 8 y 15 dígitos. */
export const E164 = /^\+[1-9]\d{7,14}$/;

/** Dominio reservado (RFC 2606) para quien entra solo con teléfono: nunca recibe correo. */
export const TEMP_EMAIL_DOMAIN = 'telefono.invalid';
export const isTempEmail = (email: string): boolean => email.endsWith(`@${TEMP_EMAIL_DOMAIN}`);

const generic = 'Algo no salió bien. Inténtalo otra vez o escríbenos por WhatsApp.';

/** Códigos de error de Better Auth y propios → texto para el cliente. */
const messages: Record<string, string> = {
  RATE_LIMITED: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  CAPTCHA_FAILED: 'No pudimos verificar que eres una persona. Recarga la página e inténtalo.',
  CONSENT_REQUIRED: 'Acepta la política de privacidad para continuar.',
  INVALID_NAME: 'Escribe tu nombre (de 2 a 80 caracteres).',
  INVALID_EMAIL: 'Ese correo no parece válido.',
  INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no coinciden.',
  INVALID_PHONE_NUMBER: 'Ese número no parece válido. Incluye el código de tu país si no es Perú.',
  INVALID_PHONE_NUMBER_OR_PASSWORD: 'El teléfono o la contraseña no coinciden.',
  INVALID_PASSWORD: 'La contraseña actual no es correcta.',
  PASSWORD_TOO_SHORT: 'La contraseña debe tener al menos 8 caracteres.',
  PASSWORD_TOO_LONG: 'La contraseña es demasiado larga (máximo 128 caracteres).',
  PASSWORD_ALREADY_SET: 'Tu cuenta ya tiene contraseña.',
  INVALID_TOKEN: 'El enlace ya no es válido. Pide uno nuevo.',
  TOKEN_EXPIRED: 'El enlace venció. Pide uno nuevo.',
  OTP_NOT_FOUND: 'Ese código ya no es válido. Pide uno nuevo.',
  OTP_EXPIRED: 'El código venció. Pide uno nuevo.',
  INVALID_OTP: 'El código no es correcto. Revísalo.',
  TOO_MANY_ATTEMPTS: 'Demasiados intentos con ese código. Pide uno nuevo.',
  PHONE_NUMBER_EXIST: 'Ese número ya pertenece a otra cuenta.',
  SESSION_EXPIRED: 'Por seguridad, cierra sesión, vuelve a ingresar e inténtalo de nuevo.',
  SESSION_NOT_FRESH: 'Por seguridad, cierra sesión, vuelve a ingresar e inténtalo de nuevo.',
  FAILED_TO_UNLINK_LAST_ACCOUNT: 'Es tu único método de ingreso: agrega otro antes de quitarlo.',
  NETWORK: 'No pudimos conectar. Revisa tu internet e inténtalo otra vez.',
  // Regreso desde Google, Facebook o GitHub (?error=…)
  ACCOUNT_NOT_LINKED:
    'Ya existe una cuenta con ese correo. Ingresa con el método que usaste la primera vez.',
  UNABLE_TO_LINK_ACCOUNT:
    'No pudimos conectar esa cuenta. Ingresa con el método que usaste la primera vez.',
  ACCOUNT_ALREADY_LINKED_TO_DIFFERENT_USER: 'Esa cuenta ya está conectada a otro usuario.',
  EMAIL_NOT_FOUND: 'Esa red no compartió tu correo. Usa otro método para ingresar.',
  ACCESS_DENIED: 'Cancelaste el ingreso. Puedes intentarlo de nuevo cuando quieras.',
};

export const authError = (code: string | null | undefined): string =>
  messages[(code ?? '').trim().replace(/\s+/g, '_').toUpperCase()] ?? generic;
