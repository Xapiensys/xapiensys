/**
 * Cuentas de clientes (/ingresar y /cuenta) con Better Auth sobre la misma base de datos.
 *
 * - Métodos: correo + contraseña, teléfono + código de WhatsApp, Google, Facebook y GitHub.
 *   Cada uno aparece solo si tiene sus claves (docs/CUENTAS.md); sin AUTH_SECRET o sin BD todo
 *   queda apagado y el sitio sigue igual.
 * - Las contraseñas de Google, Facebook o GitHub nunca pasan por este sitio: se escriben en la
 *   página oficial de cada uno. Aquí solo se guarda el hash de la contraseña propia de Xapiensys.
 * - Es independiente del panel /admin (adminAuth.ts): una cuenta de cliente nunca da acceso a él.
 */
import type { AstroCookies } from 'astro';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { phoneNumber } from 'better-auth/plugins/phone-number';
import { waitUntil } from '@vercel/functions';
import {
  AUTH_SECRET,
  EMAIL_FROM,
  FACEBOOK_CLIENT_ID,
  FACEBOOK_CLIENT_SECRET,
  GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  RESEND_API_KEY,
  WHATSAPP_OTP_TEMPLATE,
} from 'astro:env/server';
import { site } from '../site';
import { E164, TEMP_EMAIL_DOMAIN, type SocialProvider } from '../account';
import { getDb, schema, type Db } from './db';
import { sendExistingAccountEmail, sendResetEmail, sendVerifyEmail } from './authMessages';
import { sendWhatsAppCode } from './whatsappOtp';
import { whatsappBotEnabled } from './whatsappBot';
import { clientIp, hashIp, log, summarizeUserAgent } from './http';
import { rateLimit } from './rateLimit';
import { verifyTurnstile } from './turnstile';

const DEV = import.meta.env.DEV;
const MIN = 60 * 1000;

/** Las cuentas necesitan base de datos y una clave de firma larga. */
export const accountsEnabled = (): boolean =>
  Boolean(AUTH_SECRET && AUTH_SECRET.length >= 32 && getDb());

/** Métodos disponibles según las variables de entorno. En local, correo y código van a la consola. */
export const authMethods = () => ({
  email: DEV || Boolean(RESEND_API_KEY && EMAIL_FROM),
  phone: DEV || Boolean(WHATSAPP_OTP_TEMPLATE && whatsappBotEnabled()),
  google: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET),
  facebook: Boolean(FACEBOOK_CLIENT_ID && FACEBOOK_CLIENT_SECRET),
  github: Boolean(GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET),
});

const keys = (clientId: string | undefined, clientSecret: string | undefined) =>
  clientId && clientSecret ? { clientId, clientSecret } : undefined;

/**
 * Hosts propios. En Vercel se suman las URLs exactas de ESTE deployment (nunca un comodín
 * `*.vercel.app`: cualquiera podría registrar un subdominio y recibir las redirecciones).
 */
const allowedHosts = (): string[] =>
  [
    new URL(site.url).host,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    ...(DEV ? ['localhost:*', '127.0.0.1:*'] : []),
  ].filter((h): h is string => Boolean(h));

/** Intentos por IP (ventana fija en Postgres, ver rateLimit.ts). */
const limits: Record<string, { name: string; max: number; windowMs: number }> = {
  '/sign-in/email': { name: 'login', max: 10, windowMs: 15 * MIN },
  '/sign-in/phone-number': { name: 'login', max: 10, windowMs: 15 * MIN },
  '/sign-in/social': { name: 'social', max: 30, windowMs: 15 * MIN },
  '/sign-up/email': { name: 'signup', max: 5, windowMs: 60 * MIN },
  '/send-verification-email': { name: 'mail', max: 5, windowMs: 60 * MIN },
  '/request-password-reset': { name: 'mail', max: 5, windowMs: 60 * MIN },
  '/reset-password': { name: 'reset', max: 10, windowMs: 60 * MIN },
  '/phone-number/send-otp': { name: 'otp', max: 5, windowMs: 60 * MIN },
  '/phone-number/request-password-reset': { name: 'otp', max: 5, windowMs: 60 * MIN },
  '/phone-number/verify': { name: 'otp_check', max: 15, windowMs: 15 * MIN },
  '/phone-number/reset-password': { name: 'otp_check', max: 15, windowMs: 15 * MIN },
  '/change-password': { name: 'password', max: 10, windowMs: 15 * MIN },
  '/delete-user': { name: 'password', max: 10, windowMs: 15 * MIN },
};

/** Envían un mensaje (correo o WhatsApp) a un destino que escribe el visitante. */
const sendsMessage = new Set([
  '/sign-up/email',
  '/send-verification-email',
  '/request-password-reset',
  '/phone-number/send-otp',
  '/phone-number/request-password-reset',
]);
/** Formularios públicos protegidos con Turnstile (si está configurado). */
const captchaPaths = new Set([
  '/sign-up/email',
  '/request-password-reset',
  '/phone-number/send-otp',
  '/phone-number/request-password-reset',
]);

const tooMany = () =>
  new APIError('TOO_MANY_REQUESTS', { code: 'RATE_LIMITED', message: 'Too many requests' });

const guard = createAuthMiddleware(async (ctx) => {
  const limit = limits[ctx.path];
  // Sin `request` es una llamada interna (auth.api.*), no del visitante.
  if (!limit || !ctx.request) return;
  const ip = clientIp(ctx.request);
  if (!(await rateLimit(`${await hashIp(ip)}:acc_${limit.name}`, limit.max, limit.windowMs))) {
    throw tooMany();
  }

  const body = (ctx.body ?? {}) as Record<string, unknown>;
  const target = String(body.email ?? body.phoneNumber ?? '')
    .trim()
    .toLowerCase();
  if (target) {
    // También por destino: frena el spam a un mismo buzón o número y la fuerza bruta distribuida.
    const kind = sendsMessage.has(ctx.path) ? 'msg' : limit.name;
    const max = kind === 'msg' ? 4 : 30;
    const key = `${(await hashIp(target)).slice(0, 40)}:acc_to_${kind}`;
    if (!(await rateLimit(key, max, 60 * MIN))) throw tooMany();
  }

  if (captchaPaths.has(ctx.path)) {
    // Honeypot: un campo que las personas no ven.
    if (body.website) throw new APIError('BAD_REQUEST', { code: 'CAPTCHA_FAILED' });
    const token = ctx.request.headers.get('x-captcha-response') ?? undefined;
    if (!(await verifyTurnstile(token, ip))) {
      throw new APIError('FORBIDDEN', { code: 'CAPTCHA_FAILED', message: 'Captcha failed' });
    }
  }

  if (ctx.path === '/sign-up/email') {
    const name = String(body.name ?? '').trim();
    if (name.length < 2 || name.length > 80) {
      throw new APIError('BAD_REQUEST', { code: 'INVALID_NAME', message: 'Invalid name' });
    }
    if (body.consent !== true) {
      throw new APIError('BAD_REQUEST', { code: 'CONSENT_REQUIRED', message: 'Consent required' });
    }
  }
});

function build(db: Db) {
  const methods = authMethods();
  const google = keys(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);
  const facebook = keys(FACEBOOK_CLIENT_ID, FACEBOOK_CLIENT_SECRET);
  const github = keys(GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET);
  /** Los tokens de las redes no se usan después de ingresar: no se guardan. */
  const noTokens = {
    accessToken: null,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
    refreshTokenExpiresAt: null,
  };

  return betterAuth({
    appName: site.name,
    secret: AUTH_SECRET!,
    basePath: '/api/auth',
    baseURL: {
      allowedHosts: allowedHosts(),
      fallback: site.url,
      protocol: DEV ? 'http' : 'https',
    },
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: schema.customers,
        session: schema.customerSessions,
        account: schema.customerAccounts,
        verification: schema.customerVerifications,
      },
    }),
    telemetry: { enabled: false },
    logger: { level: DEV ? 'info' : 'error' },
    // El control de intentos es el del sitio (hook `guard`).
    rateLimit: { enabled: false },
    advanced: {
      cookiePrefix: 'xp',
      ipAddress: { disableIpTracking: true },
      // Correos y códigos salen después de responder: el tiempo de respuesta no delata si
      // una cuenta existe.
      backgroundTasks: { handler: (p) => waitUntil(p.catch((e) => log('auth.background', e))) },
    },
    // Nombre, empresa y teléfono se editan solo por /api/cuenta/perfil (validado con Zod).
    disabledPaths: ['/update-user', '/update-session', '/change-email', '/get-access-token'],
    user: {
      additionalFields: {
        company: { type: 'string', required: false, input: false },
        contactPhone: { type: 'string', required: false, input: false },
        consentAt: { type: 'date', required: false, input: false },
      },
      deleteUser: { enabled: true },
    },
    session: { expiresIn: 30 * 24 * 60 * 60, updateAge: 24 * 60 * 60 },
    account: {
      updateAccountOnSignIn: false,
      // Conectar otra red desde «Mi cuenta» (ya con sesión) puede usar otro correo. El enlace
      // automático al ingresar sigue exigiendo correo verificado en ambos lados.
      accountLinking: { enabled: true, allowDifferentEmails: true },
    },
    verification: { storeIdentifier: 'hashed' },
    emailAndPassword: {
      enabled: methods.email || methods.phone,
      disableSignUp: !methods.email,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      // `url` sale de `allowedHosts`: el enlace siempre apunta a un host propio.
      sendResetPassword: ({ user, url, token }) =>
        sendResetEmail(user, `${new URL(url).origin}/ingresar?clave=${encodeURIComponent(token)}`),
      onExistingUserSignUp: ({ user }) => sendExistingAccountEmail(user),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 24 * 60 * 60,
      sendVerificationEmail: ({ user, url }) => sendVerifyEmail(user, url),
    },
    socialProviders: {
      ...(google ? { google: { ...google, prompt: 'select_account' as const } } : {}),
      ...(facebook ? { facebook } : {}),
      ...(github ? { github } : {}),
    },
    onAPIError: { errorURL: '/ingresar' },
    plugins: [
      phoneNumber({
        otpLength: 6,
        expiresIn: 5 * 60,
        allowedAttempts: 3,
        requireVerification: true,
        phoneNumberValidator: (n) => methods.phone && E164.test(n),
        sendOTP: ({ phoneNumber: to, code }) => sendWhatsAppCode(to, code),
        sendPasswordResetOTP: ({ phoneNumber: to, code }) => sendWhatsAppCode(to, code),
        signUpOnVerification: {
          getTempEmail: (n) => `${n.replace(/\D/g, '')}@${TEMP_EMAIL_DOMAIN}`,
          getTempName: () => 'Cliente',
        },
      }),
    ],
    hooks: { before: guard },
    databaseHooks: {
      user: {
        create: {
          before: async (user, ctx) => {
            const consent = (ctx?.body as { consent?: unknown } | undefined)?.consent === true;
            return {
              data: {
                ...user,
                name: user.name.trim().slice(0, 80) || 'Cliente',
                // La foto de la red social no se muestra ni se guarda.
                image: null,
                ...(consent ? { consentAt: new Date() } : {}),
              },
            };
          },
        },
      },
      session: {
        create: {
          before: async (session) => ({
            data: { ...session, userAgent: summarizeUserAgent(session.userAgent ?? null) },
          }),
        },
      },
      account: {
        create: { before: async (account) => ({ data: { ...account, ...noTokens } }) },
        update: { before: async (account) => ({ data: { ...account, ...noTokens } }) },
      },
    },
  });
}

type Auth = ReturnType<typeof build>;
let auth: Auth | null = null;

/** Instancia única, o `null` si las cuentas no están configuradas. */
export function getAuth(): Auth | null {
  if (!accountsEnabled()) return null;
  auth ??= build(getDb()!);
  return auth;
}

export type Customer = Auth['$Infer']['Session']['user'];
export type CustomerSession = Auth['$Infer']['Session']['session'];

/**
 * Pista NO secreta (legible por JS) para que la cabecera estática diga «Mi cuenta» en vez de
 * «Ingresar». No da acceso a nada: /cuenta siempre valida la sesión en el servidor.
 */
export const ACCOUNT_HINT_COOKIE = 'xp_cuenta';

export function setAccountHint(cookies: AstroCookies, on: boolean): void {
  if (!on) {
    if (cookies.has(ACCOUNT_HINT_COOKIE)) cookies.delete(ACCOUNT_HINT_COOKIE, { path: '/' });
    return;
  }
  cookies.set(ACCOUNT_HINT_COOKIE, '1', {
    httpOnly: false,
    secure: import.meta.env.PROD,
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });
}

/**
 * Sesión del cliente. `cookies` son las cabeceras Set-Cookie para renovar la sesión: la página
 * debe añadirlas a su respuesta.
 */
export async function getCustomer(
  request: Request,
): Promise<{ user: Customer; session: CustomerSession; cookies: string[] } | null> {
  // Sin cookie de sesión no se consulta la base de datos.
  if (!request.headers.get('cookie')?.includes('xp.session_token')) return null;
  const a = getAuth();
  if (!a) return null;
  const { response, headers } = await a.api.getSession({
    headers: request.headers,
    returnHeaders: true,
  });
  return response ? { ...response, cookies: headers.getSetCookie() } : null;
}

/** Id del cliente con sesión, o `null`. Nunca lanza: un lead no se pierde por la cuenta. */
export async function customerIdOf(request: Request): Promise<string | null> {
  try {
    return (await getCustomer(request))?.user.id ?? null;
  } catch (error) {
    log('auth.session', error);
    return null;
  }
}

/** Métodos de ingreso ya conectados por el cliente. */
export async function linkedMethods(
  request: Request,
): Promise<{ social: SocialProvider[]; password: boolean }> {
  const list = (await getAuth()?.api.listUserAccounts({ headers: request.headers })) ?? [];
  const ids = list.map((a) => a.providerId);
  return {
    social: (['google', 'facebook', 'github'] as const).filter((p) => ids.includes(p)),
    password: ids.includes('credential'),
  };
}
