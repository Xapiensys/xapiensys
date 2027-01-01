/**
 * FORJA · plantillas por rubro (docs/PITCH_PLAN.md §1.3). Arman una demo completa y válida sin IA;
 * la IA (src/lib/server/forja.ts) solo reescribe los textos si está configurada.
 *
 * Reglas de honestidad (CLAUDE.md): nada de premios, años, clientes, testimonios ni cifras del
 * negocio. Lo único «del negocio» es lo que vino de Maps (nombre, dirección, teléfono, horario,
 * rating). Los precios de la cotización y los mensajes del chat son EJEMPLOS y así se rotulan.
 */
import {
  moduleForRubro,
  templateForRubro,
  type DemoBusiness,
  type DemoSiteData,
  type PaletteId,
  type RubroId,
} from '../pitch/contract';

interface RubroKit {
  palette: PaletteId;
  tagline: string;
  hero: (n: string, zone: string) => [title: string, subtitle: string];
  cta: string;
  services: { title: string; text: string }[];
  highlights: [string, string, string];
  about: (n: string, zone: string) => string;
  steps: { title: string; text: string }[];
  faq: (b: DemoBusiness) => { q: string; a: string }[];
  sales: { customer: string; ask: string; follow: string; answer2: string; lead: string };
  quote: { client: string; lines: { item: string; qty: number; unitPrice: number }[] };
  studio: { kicker: string; headline: string; caption: string }[];
}

const hoursLine = (b: DemoBusiness) =>
  b.hours?.length
    ? `Atendemos ${b.hours.slice(0, 2).join(' · ')}.`
    : 'Escríbenos y te confirmamos el horario de atención.';
const whereLine = (b: DemoBusiness) =>
  b.address
    ? `Estamos en ${b.address}.`
    : b.district
      ? `Estamos en ${b.district}.`
      : 'Te enviamos la ubicación exacta por WhatsApp.';

const kits: Record<RubroId, RubroKit> = {
  construccion: {
    palette: 'acero',
    tagline: 'Todo para tu obra, sin vueltas',
    hero: (n, z) => [
      `Materiales para tu obra, listos en ${z}`,
      `${n}: cemento, fierro, pintura, gasfitería y electricidad. Pide tu cotización por WhatsApp y recógelo o recíbelo en obra.`,
    ],
    cta: 'Cotizar materiales',
    services: [
      {
        title: 'Materiales de construcción',
        text: 'Cemento, fierro, ladrillo, agregados y todo lo que tu obra necesita en un solo pedido.',
      },
      {
        title: 'Gasfitería y electricidad',
        text: 'Tuberías, conexiones, cables, interruptores y tableros para instalaciones nuevas o reparaciones.',
      },
      {
        title: 'Pinturas y acabados',
        text: 'Pinturas, selladores, herramientas y accesorios para el acabado final.',
      },
      {
        title: 'Herramientas',
        text: 'Herramientas manuales y eléctricas para el maestro de obra y para la casa.',
      },
    ],
    highlights: ['Cotización por WhatsApp', 'Pedidos para obra', 'Atención del barrio'],
    about: (n, z) =>
      `${n} atiende a maestros de obra, contratistas y familias de ${z} que construyen o mejoran su casa. Cotizas rápido, recoges o coordinas la entrega.`,
    steps: [
      { title: 'Envía tu lista', text: 'Mándanos la lista de materiales o una foto del pedido.' },
      { title: 'Recibe tu cotización', text: 'Te respondemos con precios y disponibilidad.' },
      { title: 'Recoge o recibe', text: 'Pagas y recoges en tienda o coordinamos la entrega.' },
    ],
    faq: (b) => [
      {
        q: '¿Puedo cotizar por WhatsApp?',
        a: 'Sí. Envía tu lista o una foto y te respondemos con precios y stock.',
      },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Carlos',
      ask: 'Buenas noches, ¿tienen cemento? Necesito 40 bolsas para mañana temprano.',
      follow: 'Sí, para una losa. ¿Me cotizan con 20 varillas de fierro de 1/2?',
      answer2:
        'Listo, te armo la cotización con las 40 bolsas y las 20 varillas. ¿A nombre de quién la emito?',
      lead: 'Cotización: 40 bolsas de cemento + 20 varillas de 1/2"',
    },
    quote: {
      client: 'Carlos R. · obra en casa',
      lines: [
        { item: 'Cemento Portland tipo I (bolsa 42,5 kg)', qty: 40, unitPrice: 31.5 },
        { item: 'Fierro corrugado 1/2" × 9 m', qty: 20, unitPrice: 39 },
        { item: 'Alambre negro N.° 16 (kg)', qty: 5, unitPrice: 7.5 },
      ],
    },
    studio: [
      {
        kicker: 'Oferta de la semana',
        headline: 'Cemento para tu losa',
        caption: 'Cotiza por WhatsApp y separa tu pedido para el fin de semana.',
      },
      {
        kicker: 'Tip de obra',
        headline: '¿Cuántas bolsas necesitas?',
        caption: 'Te ayudamos a calcular materiales antes de comprar.',
      },
      {
        kicker: 'Nuevo en tienda',
        headline: 'Pinturas y acabados',
        caption: 'Colores, selladores y herramientas para dejar tu casa lista.',
      },
    ],
  },
  automotriz: {
    palette: 'motor',
    tagline: 'Tu auto, en buenas manos',
    hero: (n, z) => [
      `Mantenimiento y reparación en ${z}`,
      `${n}: diagnóstico, mantenimiento preventivo, frenos, suspensión y más. Reserva tu cita por WhatsApp y recibe el presupuesto antes de reparar.`,
    ],
    cta: 'Reservar cita',
    services: [
      {
        title: 'Mantenimiento preventivo',
        text: 'Cambio de aceite, filtros y revisión general según el kilometraje de tu vehículo.',
      },
      {
        title: 'Frenos y suspensión',
        text: 'Revisión y cambio de pastillas, discos, amortiguadores y terminales.',
      },
      {
        title: 'Diagnóstico',
        text: 'Revisamos la falla y te explicamos qué tiene tu auto antes de reparar.',
      },
      {
        title: 'Afinamiento',
        text: 'Bujías, inyectores y ajustes para que el motor rinda como debe.',
      },
    ],
    highlights: ['Presupuesto antes de reparar', 'Citas por WhatsApp', 'Atención en el barrio'],
    about: (n, z) =>
      `${n} atiende a conductores y taxistas de ${z}. Primero te explicamos qué tiene tu vehículo y cuánto cuesta; tú decides antes de que empecemos.`,
    steps: [
      { title: 'Reserva', text: 'Escríbenos con el modelo y lo que sientes en tu auto.' },
      { title: 'Diagnóstico', text: 'Revisamos y te enviamos el presupuesto por WhatsApp.' },
      { title: 'Reparación', text: 'Con tu aprobación, reparamos y te avisamos al terminar.' },
    ],
    faq: (b) => [
      {
        q: '¿Me dan presupuesto antes de reparar?',
        a: 'Sí. Revisamos el vehículo y te enviamos el presupuesto para que apruebes.',
      },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Atienden con cita?', a: `Puedes reservar por WhatsApp. ${hoursLine(b)}` },
    ],
    sales: {
      customer: 'Rosa',
      ask: 'Hola, mi carro hace un ruido al frenar. ¿Atienden mañana?',
      follow: 'Es un Toyota Yaris 2016. ¿Cuánto sale el cambio de pastillas?',
      answer2:
        'Te preparo el presupuesto de pastillas delanteras con mano de obra y te separo cita a las 9:00. ¿Te parece?',
      lead: 'Cita: frenos de Toyota Yaris 2016, mañana 9:00',
    },
    quote: {
      client: 'Rosa M. · Toyota Yaris 2016',
      lines: [
        { item: 'Pastillas de freno delanteras (juego)', qty: 1, unitPrice: 120 },
        { item: 'Rectificado de discos', qty: 2, unitPrice: 35 },
        { item: 'Mano de obra de frenos', qty: 1, unitPrice: 60 },
      ],
    },
    studio: [
      {
        kicker: 'Revisión gratuita',
        headline: '¿Ruido al frenar?',
        caption: 'Reserva tu cita por WhatsApp y recibe el presupuesto antes de reparar.',
      },
      {
        kicker: 'Mantenimiento',
        headline: 'Cada 5 000 km',
        caption: 'Cambio de aceite y filtros para que tu motor dure más.',
      },
      {
        kicker: 'Antes de viajar',
        headline: 'Chequeo completo',
        caption: 'Frenos, llantas, luces y niveles en una sola visita.',
      },
    ],
  },
  salud: {
    palette: 'clinico',
    tagline: 'Atención cercana para tu familia',
    hero: (n, z) => [
      `Tu salud, atendida cerca de casa en ${z}`,
      `${n}: reserva tu cita por WhatsApp, consulta horarios y recibe recordatorios sin hacer colas.`,
    ],
    cta: 'Reservar cita',
    services: [
      {
        title: 'Consulta general',
        text: 'Evaluación y orientación para ti y tu familia, con cita previa.',
      },
      {
        title: 'Especialidades',
        text: 'Consulta por los servicios y especialidades disponibles esta semana.',
      },
      {
        title: 'Recordatorios',
        text: 'Te recordamos tu cita y lo que debes traer, directo a tu WhatsApp.',
      },
    ],
    highlights: ['Citas por WhatsApp', 'Sin colas', 'Recordatorios automáticos'],
    about: (n, z) =>
      `${n} atiende a familias de ${z}. Separar una cita, consultar un horario o pedir indicaciones debería tomar un mensaje, no una llamada en espera.`,
    steps: [
      { title: 'Escríbenos', text: 'Dinos qué necesitas y en qué horario puedes venir.' },
      { title: 'Confirma tu cita', text: 'Te confirmamos el día, la hora y las indicaciones.' },
      { title: 'Te recordamos', text: 'Recibes un recordatorio el día anterior.' },
    ],
    faq: (b) => [
      {
        q: '¿Cómo reservo una cita?',
        a: 'Por WhatsApp: te ofrecemos los horarios disponibles y confirmas.',
      },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Lucía',
      ask: 'Hola, ¿tienen cita para mañana? Es para mi hijo de 6 años.',
      follow: 'En la tarde, de preferencia después de las 4.',
      answer2:
        'Puedo separarte mañana a las 4:30 p. m. Te enviaré un recordatorio en la mañana. ¿A nombre de quién la registro?',
      lead: 'Cita: consulta pediátrica, mañana 4:30 p. m.',
    },
    quote: {
      client: 'Lucía P. · paquete familiar',
      lines: [
        { item: 'Consulta general', qty: 2, unitPrice: 50 },
        { item: 'Control de seguimiento', qty: 1, unitPrice: 30 },
      ],
    },
    studio: [
      {
        kicker: 'Agenda abierta',
        headline: 'Citas esta semana',
        caption: 'Reserva por WhatsApp y evita las colas.',
      },
      {
        kicker: 'Prevención',
        headline: 'Chequeo para toda la familia',
        caption: 'Un control a tiempo evita visitas de emergencia.',
      },
      {
        kicker: 'Recordatorio',
        headline: 'No olvides tu cita',
        caption: 'Te escribimos un día antes con todas las indicaciones.',
      },
    ],
  },
  comercio: {
    palette: 'mercado',
    tagline: 'Lo que buscas, a la vuelta de tu casa',
    hero: (n, z) => [
      `Pide por WhatsApp y recoge en ${z}`,
      `${n}: consulta stock y precios por WhatsApp, separa tu pedido y recógelo sin esperar.`,
    ],
    cta: 'Hacer un pedido',
    services: [
      {
        title: 'Pedidos por WhatsApp',
        text: 'Escribe lo que necesitas y te confirmamos stock y precio al instante.',
      },
      {
        title: 'Separa y recoge',
        text: 'Dejamos tu pedido listo para que lo recojas sin hacer cola.',
      },
      {
        title: 'Novedades',
        text: 'Entérate primero de los productos nuevos y las ofertas de la semana.',
      },
    ],
    highlights: ['Stock al instante', 'Pedido listo para recoger', 'Ofertas de la semana'],
    about: (n, z) =>
      `${n} es parte del día a día de ${z}. Ahora tus clientes pueden preguntar, separar y pagar sin esperar a que contestes el teléfono.`,
    steps: [
      { title: 'Pregunta', text: 'Consulta por el producto que buscas.' },
      { title: 'Separa', text: 'Confirmamos el precio y separamos tu pedido.' },
      { title: 'Recoge', text: 'Pasas por él cuando te quede mejor.' },
    ],
    faq: (b) => [
      {
        q: '¿Puedo separar un pedido?',
        a: 'Sí. Escríbenos por WhatsApp y lo dejamos listo para recoger.',
      },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Miguel',
      ask: 'Hola, ¿todavía tienen el producto que publicaron ayer?',
      follow: 'Quiero 3 unidades. ¿Me las separan para recoger en la tarde?',
      answer2:
        'Listo, te separo 3 unidades para las 5:00 p. m. Te envío el total para que lo tengas a mano.',
      lead: 'Pedido: 3 unidades para recoger 5:00 p. m.',
    },
    quote: {
      client: 'Miguel A. · pedido para recoger',
      lines: [
        { item: 'Producto de la vitrina', qty: 3, unitPrice: 25 },
        { item: 'Producto complementario', qty: 2, unitPrice: 12 },
      ],
    },
    studio: [
      {
        kicker: 'Llegó',
        headline: 'Novedades de la semana',
        caption: 'Consulta stock por WhatsApp antes de venir.',
      },
      {
        kicker: 'Solo hoy',
        headline: 'Separa y recoge',
        caption: 'Tu pedido listo cuando llegues, sin cola.',
      },
      {
        kicker: 'Tu tienda de siempre',
        headline: 'Ahora también por WhatsApp',
        caption: 'Pregunta, separa y paga desde tu celular.',
      },
    ],
  },
  gastronomia: {
    palette: 'mercado',
    tagline: 'Tu mesa te espera',
    hero: (n, z) => [
      `Pide o reserva en ${z} por WhatsApp`,
      `${n}: revisa la carta, haz tu pedido para recoger o reserva tu mesa con un mensaje.`,
    ],
    cta: 'Ver la carta',
    services: [
      { title: 'Carta del día', text: 'Platos y menú del día, siempre actualizados.' },
      { title: 'Pedidos para recoger', text: 'Haz tu pedido por WhatsApp y recógelo listo.' },
      { title: 'Reservas', text: 'Separa tu mesa para grupos y celebraciones.' },
    ],
    highlights: ['Pedidos por WhatsApp', 'Reservas al instante', 'Menú actualizado'],
    about: (n, z) =>
      `${n} cocina para ${z}. Que pedir o reservar sea tan fácil como mandar un mensaje.`,
    steps: [
      { title: 'Elige', text: 'Revisa la carta del día.' },
      { title: 'Pide', text: 'Escribe tu pedido o tu reserva.' },
      { title: 'Disfruta', text: 'Recoge tu pedido o llega a tu mesa.' },
    ],
    faq: (b) => [
      {
        q: '¿Puedo pedir para recoger?',
        a: 'Sí. Haz tu pedido por WhatsApp y te avisamos cuando esté listo.',
      },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Andrea',
      ask: 'Hola, ¿tienen menú hoy? Somos 6 para el almuerzo.',
      follow: 'A la 1:30. ¿Pueden separar una mesa?',
      answer2: 'Te separo una mesa para 6 a la 1:30 p. m. Te envío el menú del día por aquí.',
      lead: 'Reserva: mesa para 6, 1:30 p. m.',
    },
    quote: {
      client: 'Andrea S. · almuerzo de grupo',
      lines: [
        { item: 'Menú del día', qty: 6, unitPrice: 15 },
        { item: 'Jarra de refresco', qty: 2, unitPrice: 12 },
      ],
    },
    studio: [
      {
        kicker: 'Menú de hoy',
        headline: 'Recién salido',
        caption: 'Pide por WhatsApp y recoge sin esperar.',
      },
      {
        kicker: 'Fin de semana',
        headline: 'Reserva tu mesa',
        caption: 'Grupos y celebraciones con un mensaje.',
      },
      {
        kicker: 'La casa recomienda',
        headline: 'El plato de la semana',
        caption: 'Pregunta por él antes de que se acabe.',
      },
    ],
  },
  belleza: {
    palette: 'clinico',
    tagline: 'Tu momento, a tu hora',
    hero: (n, z) => [
      `Reserva tu turno en ${z} sin esperar`,
      `${n}: elige el servicio, el día y la hora por WhatsApp y llega directo a tu turno.`,
    ],
    cta: 'Reservar turno',
    services: [
      { title: 'Cortes y peinados', text: 'Reserva con anticipación y llega directo a tu turno.' },
      { title: 'Uñas y cuidado', text: 'Manicure, pedicure y tratamientos con cita.' },
      { title: 'Tratamientos', text: 'Consulta por los tratamientos disponibles esta semana.' },
    ],
    highlights: ['Turnos por WhatsApp', 'Recordatorio previo', 'Sin esperas'],
    about: (n, z) =>
      `${n} atiende en ${z}. Reservar tu turno toma un mensaje y te recordamos el día anterior.`,
    steps: [
      { title: 'Elige', text: 'Dinos el servicio que quieres.' },
      { title: 'Reserva', text: 'Te damos los turnos disponibles.' },
      { title: 'Llega', text: 'Te recordamos tu turno el día anterior.' },
    ],
    faq: (b) => [
      { q: '¿Cómo reservo?', a: 'Por WhatsApp: elige el servicio y el horario.' },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Diana',
      ask: 'Hola, ¿tienen turno el sábado para corte y manicure?',
      follow: 'En la mañana, antes de las 11.',
      answer2:
        'Te separo el sábado a las 10:00 a. m. para corte y manicure. Te recordaré el viernes.',
      lead: 'Turno: corte + manicure, sábado 10:00',
    },
    quote: {
      client: 'Diana L. · sábado',
      lines: [
        { item: 'Corte y peinado', qty: 1, unitPrice: 35 },
        { item: 'Manicure', qty: 1, unitPrice: 25 },
      ],
    },
    studio: [
      {
        kicker: 'Agenda de la semana',
        headline: 'Quedan pocos turnos',
        caption: 'Reserva por WhatsApp y llega directo.',
      },
      {
        kicker: 'Nuevo',
        headline: 'Tratamiento del mes',
        caption: 'Pregunta por él en tu próxima visita.',
      },
      {
        kicker: 'Recordatorio',
        headline: 'Tu turno es mañana',
        caption: 'Así de simple con nuestro asistente.',
      },
    ],
  },
  profesional: {
    palette: 'noche',
    tagline: 'Respuestas claras, a tiempo',
    hero: (n, z) => [
      `Asesoría profesional en ${z}`,
      `${n}: agenda tu consulta por WhatsApp y recibe una respuesta clara sobre tu caso.`,
    ],
    cta: 'Agendar consulta',
    services: [
      { title: 'Consulta inicial', text: 'Cuéntanos tu caso y te explicamos las opciones.' },
      { title: 'Trámites', text: 'Te acompañamos en los trámites de principio a fin.' },
      { title: 'Seguimiento', text: 'Te informamos el avance por WhatsApp.' },
    ],
    highlights: ['Consulta por WhatsApp', 'Seguimiento de tu caso', 'Respuesta clara'],
    about: (n, z) =>
      `${n} atiende a personas y negocios de ${z}. Primero entendemos tu caso; luego te decimos qué hacer y cuánto cuesta.`,
    steps: [
      { title: 'Cuéntanos', text: 'Describe tu caso en un mensaje.' },
      { title: 'Consulta', text: 'Agendamos una reunión breve.' },
      { title: 'Avanza', text: 'Te enviamos la propuesta y el seguimiento.' },
    ],
    faq: (b) => [
      { q: '¿Cómo agendo una consulta?', a: 'Por WhatsApp, con el resumen de tu caso.' },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Jorge',
      ask: 'Buenas, necesito asesoría para formalizar mi negocio.',
      follow: 'Es una bodega. ¿Qué necesito llevar?',
      answer2:
        'Te agendo una consulta y te envío la lista de documentos. ¿Te queda el jueves a las 6:00 p. m.?',
      lead: 'Consulta: formalización de bodega, jueves 6:00 p. m.',
    },
    quote: {
      client: 'Jorge T. · formalización',
      lines: [
        { item: 'Consulta inicial', qty: 1, unitPrice: 80 },
        { item: 'Trámite de constitución', qty: 1, unitPrice: 450 },
      ],
    },
    studio: [
      {
        kicker: 'Dato útil',
        headline: '¿Ya formalizaste tu negocio?',
        caption: 'Te explicamos los pasos en una consulta breve.',
      },
      { kicker: 'Agenda', headline: 'Consultas esta semana', caption: 'Reserva por WhatsApp.' },
      { kicker: 'Seguimiento', headline: 'Tu caso, al día', caption: 'Te informamos cada avance.' },
    ],
  },
  educacion: {
    palette: 'noche',
    tagline: 'Aprende con un plan claro',
    hero: (n, z) => [
      `Inscripciones abiertas en ${z}`,
      `${n}: consulta horarios, vacantes y costos por WhatsApp e inscríbete sin hacer cola.`,
    ],
    cta: 'Pedir información',
    services: [
      { title: 'Cursos y talleres', text: 'Consulta los cursos y horarios disponibles.' },
      { title: 'Inscripciones', text: 'Separa tu vacante por WhatsApp.' },
      { title: 'Comunicación con padres', text: 'Avisos y recordatorios directo al celular.' },
    ],
    highlights: ['Vacantes por WhatsApp', 'Horarios claros', 'Avisos al instante'],
    about: (n, z) => `${n} enseña en ${z}. Informarse e inscribirse debería tomar un mensaje.`,
    steps: [
      { title: 'Consulta', text: 'Pregunta por el curso y el horario.' },
      { title: 'Separa', text: 'Reservamos tu vacante.' },
      { title: 'Empieza', text: 'Te enviamos las indicaciones del primer día.' },
    ],
    faq: (b) => [
      { q: '¿Cómo me inscribo?', a: 'Por WhatsApp: te enviamos horarios, vacantes y requisitos.' },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Patricia',
      ask: 'Hola, ¿hay vacantes para el curso de verano?',
      follow: 'Para mi hija de 12 años, en las mañanas.',
      answer2: 'Hay vacante en el turno de 9:00 a. m. Te envío los requisitos y te separo el cupo.',
      lead: 'Inscripción: curso de verano, turno mañana',
    },
    quote: {
      client: 'Patricia V. · verano',
      lines: [
        { item: 'Matrícula', qty: 1, unitPrice: 50 },
        { item: 'Mensualidad', qty: 2, unitPrice: 180 },
      ],
    },
    studio: [
      {
        kicker: 'Inscripciones',
        headline: 'Vacantes de verano',
        caption: 'Separa tu cupo por WhatsApp.',
      },
      { kicker: 'Horarios', headline: 'Mañana o tarde', caption: 'Elige el turno que te acomoda.' },
      {
        kicker: 'Aviso',
        headline: 'Empezamos el lunes',
        caption: 'Te enviamos todo lo que necesitas.',
      },
    ],
  },
  otro: {
    palette: 'noche',
    tagline: 'Atención rápida, por WhatsApp',
    hero: (n, z) => [
      `Atención rápida en ${z}`,
      `${n}: consulta, cotiza y reserva por WhatsApp, a cualquier hora.`,
    ],
    cta: 'Escríbenos',
    services: [
      { title: 'Atención por WhatsApp', text: 'Respondemos tus consultas al instante.' },
      { title: 'Cotizaciones', text: 'Te enviamos precios claros por escrito.' },
      { title: 'Seguimiento', text: 'Te avisamos cada paso de tu pedido.' },
    ],
    highlights: ['Respuesta inmediata', 'Precios claros', 'Seguimiento'],
    about: (n, z) => `${n} atiende en ${z}. Ahora también responde a cualquier hora.`,
    steps: [
      { title: 'Consulta', text: 'Escríbenos lo que necesitas.' },
      { title: 'Cotiza', text: 'Te enviamos el precio.' },
      { title: 'Confirma', text: 'Coordinamos la entrega o la visita.' },
    ],
    faq: (b) => [
      { q: '¿Cómo los contacto?', a: 'Por WhatsApp, a cualquier hora.' },
      { q: '¿Dónde están?', a: whereLine(b) },
      { q: '¿Cuál es el horario?', a: hoursLine(b) },
    ],
    sales: {
      customer: 'Cliente',
      ask: 'Hola, ¿me pueden dar información y precios?',
      follow: 'Para esta semana, si se puede.',
      answer2: 'Claro. Te envío la cotización por aquí y coordinamos el día que te quede mejor.',
      lead: 'Consulta de precios para esta semana',
    },
    quote: {
      client: 'Cliente · consulta',
      lines: [
        { item: 'Servicio principal', qty: 1, unitPrice: 100 },
        { item: 'Adicional', qty: 1, unitPrice: 40 },
      ],
    },
    studio: [
      {
        kicker: 'Novedad',
        headline: 'Ahora por WhatsApp',
        caption: 'Consulta y cotiza desde tu celular.',
      },
      { kicker: 'Esta semana', headline: 'Atención rápida', caption: 'Respondemos al instante.' },
      {
        kicker: 'Te esperamos',
        headline: 'Visítanos',
        caption: 'Te enviamos la ubicación por WhatsApp.',
      },
    ],
  },
};

export const defaultPalette = (rubro: RubroId): PaletteId => kits[rubro].palette;

/** Iniciales para el monograma: «Ferretería El Sol» → «FS». */
export function monogram(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^\p{Lu}/u.test(w))
    .filter((w) => !/^(de|del|la|las|los|el|y|e|sac|eirl|srl|sa)$/i.test(w));
  const letters = (
    words.length >= 2 ? [words[0]!, words[words.length - 1]!] : words.slice(0, 1)
  ).map((w) => w[0]!.toUpperCase());
  return letters.join('') || 'X';
}

/**
 * Productos de EJEMPLO por rubro para que la demo se pueda usar desde el primer minuto. Van
 * rotulados (`itemsExample`) y el preparador no deja publicar hasta reemplazarlos.
 */
const exampleItems: Record<RubroId, [name: string, price: number, desc?: string][]> = {
  construccion: [
    ['Cemento Portland tipo I', 31.5, 'Bolsa de 42,5 kg'],
    ['Fierro corrugado 1/2"', 39, 'Varilla de 9 m'],
    ['Pintura látex blanca', 45, 'Balde de 4 litros'],
    ['Tubo PVC 4"', 28, 'Desagüe, 3 m'],
    ['Cable eléctrico N.° 14', 98, 'Rollo de 100 m'],
    ['Alambre negro N.° 16', 7.5, 'Por kilo'],
  ],
  automotriz: [
    ['Cambio de aceite y filtro', 120, 'Aceite, filtro y revisión de niveles'],
    ['Pastillas de freno', 180, 'Juego delantero con instalación'],
    ['Afinamiento', 220, 'Bujías, filtros y limpieza'],
    ['Escaneo por computadora', 60, 'Lectura de fallas explicada'],
    ['Alineamiento y balanceo', 80, 'Las cuatro ruedas'],
  ],
  salud: [
    ['Consulta general', 50, 'Evaluación e indicaciones'],
    ['Control de seguimiento', 30, 'Revisión de tu avance'],
    ['Chequeo preventivo', 90, 'Evaluación completa'],
    ['Consulta de especialidad', 80, 'Según disponibilidad'],
  ],
  comercio: [
    ['Producto más pedido', 25, 'Aquí va tu producto estrella'],
    ['Pack para la semana', 49, 'Varios productos en un solo precio'],
    ['Novedad del mes', 35, 'Lo que acaba de llegar'],
    ['Producto complementario', 12, 'Para agregar al pedido'],
    ['Pack familiar', 69, 'Rinde para toda la casa'],
    ['Oferta del día', 15, 'Hasta agotar stock'],
  ],
  gastronomia: [
    ['Menú del día', 15, 'Entrada, segundo y refresco'],
    ['Plato de la casa', 32, 'La especialidad del cocinero'],
    ['Fuente para compartir', 58, 'Para dos o tres personas'],
    ['Entrada', 12, 'Porción personal'],
    ['Jarra de refresco', 12, 'Un litro'],
    ['Postre', 9, 'Hecho hoy'],
  ],
  belleza: [
    ['Corte y peinado', 35, 'Incluye lavado'],
    ['Manicure', 25, 'Limado, cutícula y esmalte'],
    ['Tinte completo', 120, 'Según largo de cabello'],
    ['Limpieza facial', 70, 'Sesión de 60 minutos'],
    ['Cejas y pestañas', 30, 'Diseño y perfilado'],
  ],
  profesional: [
    ['Consulta inicial', 80, 'Revisamos tu caso'],
    ['Asesoría mensual', 350, 'Acompañamiento continuo'],
    ['Trámite de constitución', 450, 'De inicio a fin'],
    ['Revisión de documentos', 120, 'Por expediente'],
  ],
  educacion: [
    ['Clase de prueba', 20, 'Conoce al profesor y el método'],
    ['Mensualidad', 180, 'Dos clases por semana'],
    ['Taller de fin de semana', 90, 'Cuatro sesiones'],
    ['Matrícula', 50, 'Pago único'],
  ],
  otro: [
    ['Servicio principal', 100, 'Aquí va lo que más vendes'],
    ['Servicio a domicilio', 130, 'Vamos donde estés'],
    ['Paquete completo', 220, 'Todo en un solo precio'],
    ['Adicional', 40, 'Para complementar'],
  ],
};

/** Demo completa por plantilla: siempre válida, nunca inventa datos del negocio. */
export function templateDemo(business: DemoBusiness, palette?: PaletteId): DemoSiteData {
  const k = kits[business.rubro];
  const zone = business.district ?? 'tu zona';
  const [heroTitle, heroSubtitle] = k.hero(business.name, zone);
  return {
    version: 1,
    business,
    brand: { palette: palette ?? k.palette, monogram: monogram(business.name) },
    template: templateForRubro[business.rubro],
    module: moduleForRubro[business.rubro],
    items: exampleItems[business.rubro].map(([name, price, desc]) => ({
      name,
      price,
      ...(desc ? { desc } : {}),
    })),
    itemsExample: true,
    copy: {
      tagline: k.tagline,
      heroTitle: heroTitle.slice(0, 80),
      heroSubtitle: heroSubtitle.slice(0, 170),
      ctaLabel: k.cta,
      services: k.services,
      highlights: k.highlights,
      about: k.about(business.name, zone).slice(0, 260),
      steps: k.steps,
      faq: k.faq(business),
      ctaBand: `Escríbele a ${business.name} por WhatsApp y te responde al instante.`.slice(0, 100),
    },
    apps: {
      sales: {
        time: '23:40',
        customer: k.sales.customer,
        messages: [
          { from: 'cliente', text: k.sales.ask },
          {
            from: 'bot',
            text: `¡Hola, ${k.sales.customer}! Te escribe el asistente de ${business.name}. Claro que sí, te ayudo ahora mismo. ¿Me das un detalle más?`.slice(
              0,
              260,
            ),
          },
          { from: 'cliente', text: k.sales.follow },
          { from: 'bot', text: k.sales.answer2 },
        ],
        leadSummary: k.sales.lead,
      },
      quote: {
        client: k.quote.client,
        lines: k.quote.lines,
        note: 'Precios de ejemplo para la demostración. Con X-Quote se cargan tus productos y tus precios reales.',
      },
      studio: {
        pieces: k.studio.map((p, i) => ({
          ...p,
          format: (['post', 'historia', 'reel'] as const)[i]!,
        })),
      },
    },
    source: 'plantilla',
  };
}
