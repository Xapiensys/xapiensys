// @ts-check
import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import pitch from './integrations/pitch.mjs';
import cspUnion from './integrations/csp-union.mjs';

/**
 * La CSP de Astro no incluye los <script is:inline>: se calcula su hash desde el código
 * fuente (Astro los publica tal cual). Si editas uno, el hash se actualiza solo al compilar.
 */
const INLINE_SCRIPT_FILES = [
  'src/layouts/BaseLayout.astro',
  'src/components/layout/IntroLoader.astro',
];
const inlineScriptHashes = INLINE_SCRIPT_FILES.flatMap((file) => {
  const src = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  return [...src.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map(
    (m) =>
      `sha256-${createHash('sha256')
        .update(m[1] ?? '')
        .digest('base64')}`,
  );
});

export default defineConfig({
  site: 'https://xapiensys.com',
  output: 'static',
  trailingSlash: 'never',
  build: { inlineStylesheets: 'always' },
  adapter: vercel({ maxDuration: 30 }),
  integrations: [
    pitch(),
    preact(),
    sitemap({
      filter: (page) =>
        !/^\/(api|gracias|og|admin|ingresar|cuenta|equipo|p)(\/|$)/.test(new URL(page).pathname),
      // Sin lastmod: poner la fecha del build en todas las URL le enseña a Google a ignorarlo.
    }),
    // Debe ir al final: unifica la CSP de todas las páginas tras compilar.
    cspUnion(),
  ],
  markdown: { syntaxHighlight: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  env: {
    // Todas opcionales: sin claves el sitio sigue funcionando en modo degradado.
    schema: {
      PUBLIC_SITE_URL: envField.string({
        context: 'client',
        access: 'public',
        default: 'https://xapiensys.com',
      }),
      /** Enlace de agenda (Cal.com, Calendly…). Si existe, se muestra "Agendar llamada". */
      PUBLIC_BOOKING_URL: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_GA4_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      STUDIO_ANTHROPIC_KEY: envField.string({context:'server',access:'secret',optional:true}),
      FAL_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      STUDIO_FAL_KEY: envField.string({context:'server',access:'secret',optional:true}),
      STUDIO_OPENAI_KEY: envField.string({context:'server',access:'secret',optional:true}),
      DATABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      LEAD_NOTIFY_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      EMAIL_FROM: envField.string({ context: 'server', access: 'secret', optional: true }),
      LLM_PROVIDER: envField.enum({
        context: 'server',
        access: 'secret',
        values: ['anthropic', 'gemini'],
        optional: true,
      }),
      LLM_MODEL: envField.string({ context: 'server', access: 'secret', optional: true }),
      LLM_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Radio Tommy: canciones completas vía YouTube Data API v3 (sin ella, fragmentos de iTunes). */
      YOUTUBE_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CHAT_MONTHLY_TOKEN_CAP: envField.number({
        context: 'server',
        access: 'secret',
        int: true,
        default: 2000000,
      }),
      /** Clave de acceso VIP a las apps (modal «Tengo clave»). Sin ella, el desbloqueo queda apagado. */
      VIP_ACCESS_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Contraseña del panel /admin (larga y única). Sin ella el panel queda desactivado. */
      ADMIN_PASSWORD: envField.string({ context: 'server', access: 'secret', optional: true }),
      /**
       * Cuentas de clientes (/ingresar y /cuenta). AUTH_SECRET (32+ caracteres) firma las sesiones;
       * sin ella las cuentas quedan apagadas. Cada red social aparece solo si tiene sus dos claves.
       * Guía: docs/CUENTAS.md.
       */
      AUTH_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      GOOGLE_CLIENT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
      GOOGLE_CLIENT_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      FACEBOOK_CLIENT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
      FACEBOOK_CLIENT_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      GITHUB_CLIENT_ID: envField.string({ context: 'server', access: 'secret', optional: true }),
      GITHUB_CLIENT_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      /** Plantilla de autenticación aprobada por Meta: activa el ingreso con teléfono. */
      WHATSAPP_OTP_TEMPLATE: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      WHATSAPP_OTP_LANG: envField.string({ context: 'server', access: 'secret', default: 'es' }),
      IP_HASH_SALT: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** /admin/guiones: JSON del panel de guiones (repo videos-agencia). Token solo si el repo es privado. */
      GUIONES_DATA_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      GUIONES_DATA_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Respuesta automática de WhatsApp (Cloud API de Meta). Sin ellas, /api/whatsapp queda apagado. */
      WHATSAPP_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      WHATSAPP_PHONE_NUMBER_ID: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      WHATSAPP_VERIFY_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      WHATSAPP_APP_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob: https://www.google-analytics.com https://www.googletagmanager.com https://*.mzstatic.com https://i.ytimg.com",
        // Radio Tommy: fragmentos de audio oficiales de iTunes/Apple Music.
        "media-src 'self' blob: https://*.itunes.apple.com https://*.mzstatic.com",
        "font-src 'self'",
        // /productos: versión publicada de Dharma (Vercel Blob) y Koti (GitHub Pages).
        "connect-src 'self' https://fal.media https://*.fal.media https://du19nanpe88z3vjj.public.blob.vercel-storage.com https://xapiensys.github.io https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
        'frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com https://www.youtube.com',
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ],
      scriptDirective: {
        resources: [
          "'self'",
          'https://challenges.cloudflare.com',
          'https://www.googletagmanager.com',
          // Reproductor oficial de YouTube (Radio Tommy).
          'https://www.youtube.com',
          'https://s.ytimg.com',
        ],
        hashes: /** @type {`sha256-${string}`[]} */ (inlineScriptHashes),
      },
    },
  },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
});
