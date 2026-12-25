import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  jsonb,
  uuid,
  varchar,
  primaryKey,
  numeric,
  index,
  uniqueIndex,
  boolean,
  date,
  doublePrecision,
  customType,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

export const purchaseStatus = [
  'pendiente',
  'pagado',
  'en_proceso',
  'entregado',
  'cancelado',
] as const;

export const leadStatus = ['nuevo', 'contactado', 'propuesta', 'ganado', 'perdido'] as const;

/** Contactos (leads) de todos los formularios: contacto, diagnóstico, cotizador y chat. Tabla `contacts`. */
export const leads = pgTable(
  'contacts',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 12 }).notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    source: varchar('source', { length: 16 }).notNull(),
    name: text('name').notNull(),
    company: text('company'),
    phone: varchar('phone', { length: 32 }).notNull(),
    email: text('email'),
    needs: text('needs').array().notNull().default([]),
    sector: varchar('sector', { length: 32 }),
    timeline: varchar('timeline', { length: 32 }),
    message: text('message'),
    /** Web actual del prospecto (diagnóstico). */
    siteUrl: text('site_url'),
    estimateMin: integer('estimate_min'),
    estimateMax: integer('estimate_max'),
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    landingPath: text('landing_path'),
    userAgent: text('user_agent'),
    status: varchar('status', { length: 16, enum: leadStatus }).notNull().default('nuevo'),
    notes: text('notes'),
    /** Cuenta del cliente, si envió la solicitud con su sesión abierta. */
    customerId: text('customer_id').references((): AnyPgColumn => customers.id, {
      onDelete: 'set null',
    }),
  },
  (t) => [
    index('contacts_created_at_idx').on(t.createdAt),
    index('contacts_customer_idx').on(t.customerId),
  ],
);

export const quotes = pgTable('quotes', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'cascade' }),
  answers: jsonb('answers').notNull(),
  result: jsonb('result').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const chatSessions = pgTable(
  'chat_sessions',
  {
    id: uuid('id').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    ipHash: varchar('ip_hash', { length: 64 }).notNull(),
    messageCount: integer('message_count').notNull().default(0),
    leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  },
  (t) => [index('chat_sessions_ip_idx').on(t.ipHash, t.createdAt)],
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: serial('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => chatSessions.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 12 }).notNull(),
    content: text('content').notNull(),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('chat_messages_session_idx').on(t.sessionId, t.createdAt)],
);

export const rateLimits = pgTable('rate_limits', {
  key: varchar('key', { length: 128 }).primaryKey(),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
  count: integer('count').notNull().default(0),
});

export const usageMonthly = pgTable(
  'usage_monthly',
  {
    month: varchar('month', { length: 7 }).notNull(),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    costEstimate: numeric('cost_estimate', { precision: 10, scale: 4 }).notNull().default('0'),
  },
  (t) => [primaryKey({ columns: [t.month] })],
);

/**
 * Visitas propias (sin cookies ni IP guardada). `visitor` es un hash diario de IP+navegador con sal:
 * cuenta visitantes únicos del día, pero no permite seguir a nadie entre días.
 */
export const pageViews = pgTable(
  'page_views',
  {
    id: serial('id').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    path: varchar('path', { length: 200 }).notNull(),
    referrer: varchar('referrer', { length: 120 }),
    device: varchar('device', { length: 8 }).notNull(),
    visitor: varchar('visitor', { length: 16 }).notNull(),
    utmSource: varchar('utm_source', { length: 60 }),
  },
  (t) => [index('page_views_created_at_idx').on(t.createdAt)],
);

export const agendaEstados = ['candidato', 'elegido', 'descartado'] as const;

/**
 * Decisiones del equipo sobre la agenda de reels. Las ideas viven en videos-agencia (agenda/*.md);
 * aquí solo se guarda lo que se cambió en el admin: estado, día, orden y si ya se hizo.
 * Sin fila, manda lo que dice el archivo.
 */
export const agendaPicks = pgTable(
  'agenda_picks',
  {
    ideaId: varchar('idea_id', { length: 40 }).primaryKey(),
    canal: varchar('canal', { length: 16 }).notNull(),
    dia: date('dia', { mode: 'string' }).notNull(),
    estado: varchar('estado', { length: 12, enum: agendaEstados }).notNull(),
    orden: integer('orden').notNull().default(0),
    hecho: boolean('hecho').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('agenda_picks_dia_idx').on(t.dia)],
);

/* ============================================================================
 * Cuentas de clientes (Better Auth, src/lib/server/auth.ts) y sus compras.
 * Las propiedades en camelCase son el contrato con la librería: no renombrarlas.
 * ========================================================================== */

export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** Quien entra solo con teléfono recibe un correo técnico `…@telefono.invalid` (nunca se usa). */
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  /** Teléfono con el que se ingresa: solo existe si se verificó con código. */
  phoneNumber: varchar('phone_number', { length: 20 }).unique(),
  phoneNumberVerified: boolean('phone_number_verified').notNull().default(false),
  company: text('company'),
  /** Teléfono de contacto que escribe el cliente (sin verificar: no da acceso a nada). */
  contactPhone: varchar('contact_phone', { length: 32 }),
  /** Aceptación de la política de privacidad (Ley 29733). */
  consentAt: timestamp('consent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const customerSessions = pgTable(
  'customer_sessions',
  {
    id: text('id').primaryKey(),
    token: text('token').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    /** Siempre vacío: la política de privacidad promete no guardar la IP. */
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('customer_sessions_user_idx').on(t.userId)],
);

/** Métodos de ingreso de cada cliente: Google, Facebook, GitHub o `credential` (contraseña). */
export const customerAccounts = pgTable(
  'customer_accounts',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    /** Los tokens de Google/Facebook/GitHub no se guardan (ver databaseHooks en auth.ts). */
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    /** Hash scrypt de la contraseña, nunca la contraseña. */
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('customer_accounts_user_idx').on(t.userId),
    uniqueIndex('customer_accounts_provider_idx').on(t.providerId, t.accountId),
  ],
);

export const customerVerifications = pgTable(
  'customer_verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('customer_verifications_identifier_idx').on(t.identifier)],
);

/**
 * Compras registradas por el equipo en /admin/clientes (la venta se cierra por WhatsApp).
 * Si el cliente aún no tiene cuenta queda su correo o teléfono, y se vincula sola cuando ingresa
 * con ese dato VERIFICADO (src/lib/server/purchases.ts).
 */
export const purchases = pgTable(
  'purchases',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 12 }).notNull().unique(),
    customerId: text('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    buyerName: text('buyer_name').notNull(),
    email: text('email'),
    phone: varchar('phone', { length: 32 }),
    leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    /** Ids de oferta o app (`x-sales`, `casero`…) o `combo`. */
    items: text('items').array().notNull(),
    /** Total en soles. */
    amount: numeric('amount', { precision: 10, scale: 2, mode: 'number' }).notNull(),
    status: varchar('status', { length: 12, enum: purchaseStatus }).notNull().default('pendiente'),
    /** Fin del acceso a las apps; vacío = sin vencimiento. */
    accessUntil: date('access_until', { mode: 'string' }),
    /** Nota que SÍ ve el cliente en su cuenta. */
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('purchases_customer_idx').on(t.customerId),
    index('purchases_email_idx').on(t.email),
    index('purchases_phone_idx').on(t.phone),
  ],
);

/* ============================================================================
 * F11 · Xapiensys Command (/equipo): prospección en campo, demos por negocio y pitch.
 * Los datos de negocios vienen de capturas de la web pública de Google Maps o de un CSV
 * (src/lib/equipo/capture.ts); no se guardan fotos ni reseñas de terceros.
 * ========================================================================== */

/** Negocios objetivo (radar). Estados y puntaje en src/lib/equipo/prospects.ts. */
export const prospects = pgTable(
  'prospects',
  {
    id: serial('id').primaryKey(),
    /** Evita duplicados entre capturas: id de lugar de Maps o nombre + dirección. */
    dedupeKey: varchar('dedupe_key', { length: 200 }).notNull().unique(),
    name: text('name').notNull(),
    rubro: varchar('rubro', { length: 16 }).notNull(),
    category: text('category'),
    address: text('address'),
    district: text('district'),
    phone: varchar('phone', { length: 32 }),
    website: text('website'),
    rating: doublePrecision('rating'),
    reviews: integer('reviews'),
    mapsUrl: text('maps_url'),
    hours: text('hours').array().notNull().default([]),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    score: integer('score').notNull().default(0),
    priority: varchar('priority', { length: 1 }).notNull().default('C'),
    scoreParts: jsonb('score_parts').notNull().default([]),
    productsFit: text('products_fit').array().notNull().default([]),
    manualAdjust: integer('manual_adjust').notNull().default(0),
    status: varchar('status', { length: 12 }).notNull().default('nuevo'),
    notes: text('notes'),
    /** Día de la ruta en la que está (hora de Lima) y su orden dentro de ella. */
    routeDate: date('route_date', { mode: 'string' }),
    routeOrder: integer('route_order'),
    nextActionAt: date('next_action_at', { mode: 'string' }),
    leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    /** Fotos públicas vistas en Maps (URL remotas). Solo se copian al preparar la demo. */
    photos: text('photos').array().notNull().default([]),
    /** `captura` (Maps/CSV) o `manual` (encontrado en la calle). */
    origin: varchar('origin', { length: 10 }).notNull().default('captura'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('prospects_status_idx').on(t.status),
    index('prospects_priority_idx').on(t.priority, t.score),
    index('prospects_route_idx').on(t.routeDate),
  ],
);

/** Cada visita en la calle y su resultado. */
export const prospectVisits = pgTable(
  'prospect_visits',
  {
    id: serial('id').primaryKey(),
    prospectId: integer('prospect_id')
      .notNull()
      .references(() => prospects.id, { onDelete: 'cascade' }),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    outcome: varchar('outcome', { length: 12 }).notNull(),
    reason: varchar('reason', { length: 12 }),
    note: text('note'),
  },
  (t) => [index('prospect_visits_prospect_idx').on(t.prospectId)],
);

/** Demos de FORJA. `data` cumple `demoSiteSchema` (src/lib/pitch/contract.ts). */
export const demoSites = pgTable(
  'demo_sites',
  {
    id: serial('id').primaryKey(),
    prospectId: integer('prospect_id')
      .notNull()
      .references(() => prospects.id, { onDelete: 'cascade' }),
    /** Token del enlace privado /p/[token]. */
    token: varchar('token', { length: 32 }).notNull().unique(),
    data: jsonb('data').notNull(),
    /** `borrador` o `aprobada`: solo las aprobadas se presentan y se comparten. */
    status: varchar('status', { length: 10 }).notNull().default('borrador'),
    /** Se fija al compartir el enlace (5 días); vacío = aún no compartido. */
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    views: integer('views').notNull().default(0),
    lastViewAt: timestamp('last_view_at', { withTimezone: true }),
    /** Primera vez que alguien tocó «Quiero esta web» en el enlace privado. */
    wantedAt: timestamp('wanted_at', { withTimezone: true }),
    /** Salida a producción: dominio y repositorio propios del cliente. */
    domain: varchar('domain', { length: 120 }),
    repo: varchar('repo', { length: 160 }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    /** El cliente autorizó mostrar su caso en /proyectos (Ley 29733 y uso de marca). */
    caseOk: boolean('case_ok').notNull().default(false),
    caseSummary: text('case_summary'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('demo_sites_prospect_idx').on(t.prospectId)],
);

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

/**
 * Fotos y logo de cada objetivo, ya comprimidos (máx. 900 KB). Viven en la misma base para no
 * sumar otro proveedor; se sirven con caché en /p/foto/[key].
 */
export const demoMedia = pgTable(
  'demo_media',
  {
    id: serial('id').primaryKey(),
    prospectId: integer('prospect_id')
      .notNull()
      .references(() => prospects.id, { onDelete: 'cascade' }),
    /** Clave imposible de adivinar, con extensión: `x7…q.webp`. */
    key: varchar('key', { length: 40 }).notNull().unique(),
    /** `maps`, `web` o `subida`. */
    origin: varchar('origin', { length: 8 }).notNull(),
    sourceUrl: text('source_url'),
    mime: varchar('mime', { length: 20 }).notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    size: integer('size').notNull(),
    data: bytea('data').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('demo_media_prospect_idx').on(t.prospectId)],
);

/** Cada vez que se presentó un pitch: escenas vistas, tiempos y resultado. */
export const pitchSessions = pgTable(
  'pitch_sessions',
  {
    id: serial('id').primaryKey(),
    demoId: integer('demo_id')
      .notNull()
      .references(() => demoSites.id, { onDelete: 'cascade' }),
    mode: varchar('mode', { length: 10 }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    /** `[{ id: 'x-sales', ms: 24100 }, …]` en el orden en que se vieron. */
    scenes: jsonb('scenes').notNull().default([]),
    totalMs: integer('total_ms').notNull().default(0),
  },
  (t) => [index('pitch_sessions_demo_idx').on(t.demoId)],
);

// Documento privado compartido por el equipo. Solo una revisión puede ganar cada escritura.
export const contentEngine = pgTable('content_engine', {
  id: text('id').primaryKey(),
  revision: integer('revision').notNull(),
  document: jsonb('document').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
