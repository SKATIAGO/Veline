import { z } from 'zod'

/* ────────────────────────────────────────────────────────────
 * Mercado: España. Moneda EUR, locale es-ES, zona Europe/Madrid.
 * Los importes viajan SIEMPRE en céntimos (enteros) para no perder
 * precisión con floats.
 * ──────────────────────────────────────────────────────────── */

export const LOCALE = 'es-ES'
export const CURRENCY = 'EUR'
export const TIMEZONE = 'Europe/Madrid'

/**
 * Buzón de contacto de Veline. Vive aquí y solo aquí: lo enlaza la web y lo
 * llevan como Reply-To los correos que manda Veline, así que dos copias
 * acabarían desincronizadas. Antes había un `hola@veline.es` que no existía,
 * escrito a mano en dos páginas.
 */
export const CONTACT_EMAIL = 'contacto@veline.es'

/** Perfiles oficiales. El mismo motivo que el correo: un solo sitio de donde
 *  colgar el usuario, para no tener que buscar por la web quién lo escribió
 *  mal si un día cambia. */
export const SOCIAL = {
  instagram: { user: 'somosveline', url: 'https://instagram.com/somosveline' },
  facebook: { user: 'somosveline', url: 'https://facebook.com/somosveline' },
} as const

/* ── Visitas a la web ───────────────────────────────────────
 * Un contador anónimo de los pasos que da quien visita Veline: sin cookies,
 * sin IP, sin identificador de persona. Los tres listados viven aquí porque
 * los comparten el navegador (que los manda), el servidor (que los valida) y
 * la pantalla de administración (que los cuenta), y tienen que coincidir. */
export const EVENTOS_WEB = [
  'portada',
  'como_funciona',
  'boton_prueba',
  'precios_vista',
  'buscar_vista',
  'alta_vista',
  'alta_donde',
  'alta_cuenta',
  'alta_resumen',
  'alta_enviada',
] as const
export type EventoWeb = (typeof EVENTOS_WEB)[number]
export const ORIGENES_WEB = ['instagram', 'facebook', 'google', 'directo', 'otro'] as const
export type OrigenWeb = (typeof ORIGENES_WEB)[number]
export const DISPOSITIVOS_WEB = ['movil', 'ordenador'] as const
export type DispositivoWeb = (typeof DISPOSITIVOS_WEB)[number]

/* ── Planes y cuotas ────────────────────────────────────────
 * Los números viven aquí y no en la página de precios porque los usan tres
 * sitios: lo que se le enseña al visitante, lo que se le cobra al negocio y
 * lo que el sistema deja hacer. Tres copias del mismo precio acaban siempre
 * diciendo cosas distintas.
 */

export const PRUEBA_DIAS_DEFECTO = 15

/** Cuántas fotos puede tener cada servicio y cada extra. Las del negocio tienen
    su propio tope. La primera es la que sale en la lista. */
export const MAX_FOTOS_POR_ITEM = 50

export const PLAN_INFO = {
  GRATIS: {
    label: 'Gratis',
    labelEn: 'Free',
    /** Cuota mensual base, en céntimos. */
    priceCents: 0,
    /** Personas que atienden incluidas en la cuota. */
    seatsIncluded: 1,
    /** Cada persona de más, al mes. */
    extraSeatCents: 0,
    /** Mensajes incluidos al mes (email + SMS juntos). No se acumulan. */
    messagesIncluded: 100,
  },
  NEGOCIO: {
    label: 'Negocio',
    labelEn: 'Business',
    priceCents: 1895,
    seatsIncluded: 2,
    extraSeatCents: 1095,
    /** Los que sobren cada mes se acumulan para el siguiente. */
    messagesIncluded: 200,
  },
  EQUIPOS: {
    label: 'Equipo',
    labelEn: 'Team',
    priceCents: 1895,
    seatsIncluded: 2,
    extraSeatCents: 1095,
    /** Los que sobren cada mes se acumulan para el siguiente. */
    messagesIncluded: 200,
  },
} as const

export type PlanKey = keyof typeof PLAN_INFO

/** El nombre del plan, en el idioma que toque. */
export const planLabel = (plan: string, idioma: Idioma = 'es') => {
  const info = PLAN_INFO[plan as PlanKey]
  if (!info) return plan
  return idioma === 'en' ? info.labelEn : info.label
}

/** Cada mensaje que pasa del cupo mensual. */
export const MENSAJE_EXTRA_CENTS = 6

export const SUB_STATUS_LABEL = {
  PRUEBA: 'En prueba',
  ACTIVA: 'Activa',
  IMPAGADA: 'Impagada',
  SUSPENDIDA: 'Suspendida',
  CANCELADA: 'Dada de baja',
} as const

const SUB_STATUS_LABEL_EN = {
  PRUEBA: 'On trial',
  ACTIVA: 'Active',
  IMPAGADA: 'Unpaid',
  SUSPENDIDA: 'Suspended',
  CANCELADA: 'Closed',
} as const

export type SubStatusKey = keyof typeof SUB_STATUS_LABEL

/** El estado de la suscripción, en el idioma que toque. */
export const subStatusLabel = (estado: string, idioma: Idioma = 'es') =>
  (idioma === 'en' ? SUB_STATUS_LABEL_EN : SUB_STATUS_LABEL)[estado as SubStatusKey] ?? estado

/**
 * Lo que cuesta un mes con este plan y estas personas.
 * La cuota no depende de cuánto se use: si tienes 4 personas con el plan
 * Negocio, son 18,95 € + 2 × 10,95 €.
 */
export function cuotaMensualCents(plan: PlanKey, personas: number) {
  const info = PLAN_INFO[plan]
  const extra = Math.max(0, personas - info.seatsIncluded)
  return info.priceCents + extra * info.extraSeatCents
}

/**
 * Cuántas personas hay en el calendario, contando al administrador.
 *
 * El administrador no tiene fila en Empleados a menos que se añada él mismo,
 * pero ocupa una plaza igual: seatsIncluded empieza en 2 (el administrador y
 * 1 más) precisamente por eso. Sin este +1, un negocio con el administrador y
 * 2 empleados (3 personas reales) se cobraba como si tuviera 2.
 */
export function plazasDelNegocio(empleadosCount: number) {
  return empleadosCount + 1
}

/** Un negocio suspendido o dado de baja deja de aceptar reservas nuevas. */
export function aceptaReservas(status: SubStatusKey, trialEndsAt: Date | string | null) {
  if (status === 'SUSPENDIDA' || status === 'CANCELADA') return false
  // La prueba caducada se comporta como suspendida hasta que alguien pague o
  // se le amplíe: si no, la prueba de 15 días sería infinita.
  if (status === 'PRUEBA' && trialEndsAt && new Date(trialEndsAt).getTime() < Date.now()) {
    return false
  }
  return true
}

/**
 * Los idiomas del producto.
 *
 * Vive aquí porque lo necesitan los dos lados: la web para pintar y el API
 * para escribir los correos en el idioma de quien reserva.
 */
export type Idioma = 'es' | 'en'

/* ── Categorías ─────────────────────────────────────────────── */

/**
 * Los sectores.
 *
 * El inglés va aquí y no en el diccionario de la web porque estas etiquetas
 * las usan los dos lados: la web las pinta y el API las mete en los correos.
 * Partirlas en dos sitios acabaría con «Peluquerías y estética» en la pantalla
 * inglesa y nadie sabría por qué.
 *
 * `singular` es para hablar de UN negocio («Taller», «Peluquería»); `label` es
 * el nombre del sector entero, que es lo que se pone en los filtros.
 */
export const CATEGORIES = [
  {
    slug: 'talleres',
    label: 'Talleres mecánicos',
    singular: 'Taller',
    labelEn: 'Garages',
    singularEn: 'Garage',
  },
  {
    slug: 'peluquerias',
    label: 'Peluquerías y estética',
    singular: 'Peluquería',
    labelEn: 'Hair & beauty',
    singularEn: 'Salon',
  },
  {
    slug: 'academias',
    label: 'Academias y clases',
    singular: 'Academia',
    labelEn: 'Tutoring & classes',
    singularEn: 'Tutoring centre',
  },
  {
    slug: 'veterinarias',
    label: 'Veterinarios',
    singular: 'Veterinario',
    labelEn: 'Vets',
    singularEn: 'Vet',
  },
  {
    slug: 'gimnasios',
    label: 'Gimnasios',
    singular: 'Gimnasio',
    labelEn: 'Gyms',
    singularEn: 'Gym',
  },
  {
    slug: 'autoescuelas',
    label: 'Autoescuelas',
    singular: 'Autoescuela',
    labelEn: 'Driving schools',
    singularEn: 'Driving school',
  },
  {
    slug: 'profesionales',
    label: 'Servicios profesionales',
    singular: 'Servicio profesional',
    labelEn: 'Professional services',
    singularEn: 'Professional service',
  },
  {
    slug: 'asesorias',
    label: 'Asesorías y despachos',
    singular: 'Asesoría',
    labelEn: 'Accountants & law firms',
    singularEn: 'Firm',
  },
  {
    slug: 'tiendas',
    label: 'Tiendas de barrio',
    singular: 'Tienda',
    labelEn: 'Local shops',
    singularEn: 'Shop',
  },
  {
    slug: 'bienestar',
    label: 'Bienestar',
    singular: 'Bienestar',
    labelEn: 'Wellbeing',
    singularEn: 'Wellbeing',
  },
] as const

/** Sectores que se ofrecen al dar de alta un negocio nuevo: Veline se centra en belleza y
    bienestar. Los demás siguen existiendo para los negocios que ya los tienen. */
const SECTORES_FUERA_DEL_ALTA: readonly string[] = [
  'talleres',
  'veterinarias',
  'tiendas',
  'autoescuelas',
]
export const CATEGORIES_ALTA = CATEGORIES.filter((c) => !SECTORES_FUERA_DEL_ALTA.includes(c.slug))

export type CategorySlug = (typeof CATEGORIES)[number]['slug']

export const categoryLabel = (slug: string, idioma: Idioma = 'es') => {
  const c = CATEGORIES.find((x) => x.slug === slug)
  if (!c) return slug
  return idioma === 'en' ? c.singularEn : c.singular
}

/** El nombre del sector en el idioma que toque. En castellano sigue saliendo
    exactamente lo de antes. */
export const categoryName = (slug: string, idioma: Idioma = 'es') => {
  const c = CATEGORIES.find((x) => x.slug === slug)
  if (!c) return slug
  return idioma === 'en' ? c.labelEn : c.label
}

/* ── Formato ────────────────────────────────────────────────── */

/** Los precios son en euros siempre —el negocio está en España— pero se
    escriben como los escribe cada idioma: «59,00 €» y «€59.00». */
const EUR: Record<Idioma, Intl.NumberFormat> = {
  es: new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2,
  }),
  en: new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2,
  }),
}

/** 5900 → "59,00 €" · en inglés, "€59.00" */
export const formatPrice = (cents: number, idioma: Idioma = 'es') => EUR[idioma].format(cents / 100)

/** 30 → "30 min" · 60 → "1 h" · 90 → "1 h 30 min" */
export function formatDuration(minutes: number, idioma: Idioma = 'es') {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  // «1 hr 30 min»: en inglés «1 h» a secas no se usa fuera de la física.
  const uh = idioma === 'en' ? 'hr' : 'h'
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} ${uh}`
  return `${h} ${uh} ${m} min`
}

/** 600 → "10:00" (minutos desde medianoche) */
export function formatMinutes(minutesFromMidnight: number) {
  const h = Math.floor(minutesFromMidnight / 60)
  const m = minutesFromMidnight % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** 1200 → "1,2 km" · 800 → "800 m" */
export function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.round(meters / 50) * 50} m`
  return `${(meters / 1000).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} km`
}

export const WEEKDAYS_SHORT = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'] as const
export const WEEKDAYS_LONG = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
] as const
export const WEEKDAYS_SHORT_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const
export const WEEKDAYS_LONG_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const
export const MONTHS_LONG = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const
export const MONTHS_LONG_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

export const weekdayShort = (dia: number, idioma: Idioma = 'es') =>
  (idioma === 'en' ? WEEKDAYS_SHORT_EN : WEEKDAYS_SHORT)[dia]
export const weekdayLong = (dia: number, idioma: Idioma = 'es') =>
  (idioma === 'en' ? WEEKDAYS_LONG_EN : WEEKDAYS_LONG)[dia]
export const monthLong = (mes: number, idioma: Idioma = 'es') =>
  (idioma === 'en' ? MONTHS_LONG_EN : MONTHS_LONG)[mes]

/** Fecha local (no UTC) en formato YYYY-MM-DD. */
export function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

/** "2026-03-15" → Date a medianoche local. */
export function fromDateKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "martes 15 de marzo" · en inglés, "Tuesday 15 March" */
export function formatLongDate(d: Date, idioma: Idioma = 'es') {
  if (idioma === 'en') {
    return `${WEEKDAYS_LONG_EN[d.getDay()]} ${d.getDate()} ${MONTHS_LONG_EN[d.getMonth()]}`
  }
  return `${WEEKDAYS_LONG[d.getDay()]} ${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`
}

/* ── Hora de Madrid ─────────────────────────────────────────
 *
 * Los negocios de Veline abren en hora de Madrid, la ve quien la ve. Los
 * getters de Date (getHours, getDate, toDateKey…) y toLocaleTimeString sin
 * zona leen la del navegador: con el ordenador en Canarias, en un viaje o en
 * un móvil con la zona mal puesta, una cita de las 23:30 caía en el día
 * siguiente y todas las horas se corrían. Todo lo que mira un instante
 * (startsAt, endsAt) pasa por aquí.
 */

const PARTES = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Año, mes, día, hora y minuto en Madrid de un instante. */
export function partesMadrid(d: Date | string | number) {
  const o: Record<string, number> = {}
  for (const p of PARTES.formatToParts(new Date(d))) {
    if (p.type !== 'literal') o[p.type] = Number(p.value)
  }
  return { y: o.year!, m: o.month!, d: o.day!, hh: o.hour!, mm: o.minute! }
}

const dos = (n: number) => String(n).padStart(2, '0')

/** El día de Madrid de un instante, como AAAA-MM-DD. */
export function madridDateKey(d: Date | string | number) {
  const p = partesMadrid(d)
  return `${p.y}-${dos(p.m)}-${dos(p.d)}`
}

/** Hoy en Madrid, AAAA-MM-DD. */
export const hoyMadrid = () => madridDateKey(Date.now())

/**
 * El día de Madrid de un instante, como Date a medianoche del navegador: es la
 * forma en que el resto del código (formatLongDate, getDay, getDate) lo quiere.
 */
export function madridDay(d: Date | string | number) {
  return fromDateKey(madridDateKey(d))
}

/** "08:30" o "8:30 a. m.", en hora de Madrid. */
export function formatTimeMadrid(d: Date | string | number, locale = LOCALE) {
  return new Date(d).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIMEZONE,
  })
}

/** "2026-10-16" + 3 → "2026-10-19". Aritmética de calendario, sin husos. */
export function addDaysKey(key: string, n: number) {
  const [y, m, d] = key.split('-').map(Number)
  const t = new Date(Date.UTC(y!, m! - 1, d! + n))
  return `${t.getUTCFullYear()}-${dos(t.getUTCMonth() + 1)}-${dos(t.getUTCDate())}`
}

/** Días de calendario entre dos AAAA-MM-DD (b − a). */
export function diffDaysKey(a: string, b: string) {
  const f = (k: string) => {
    const [y, m, d] = k.split('-').map(Number)
    return Date.UTC(y!, m! - 1, d!)
  }
  return Math.round((f(b) - f(a)) / 86_400_000)
}

/** Un instante como hora de pared de Madrid, para un <input type="datetime-local">. */
export function instanteAMadridLocal(d: Date | string | number) {
  const p = partesMadrid(d)
  return `${p.y}-${dos(p.m)}-${dos(p.d)}T${dos(p.hh)}:${dos(p.mm)}`
}

/**
 * La inversa: «2026-10-25T02:30» escrito por alguien en Madrid → el instante.
 * Se busca el instante cuya hora en Madrid es esa; vale con el cambio de hora
 * (la hora repetida de octubre toma la primera; la que no existe en marzo, la
 * siguiente).
 */
export function madridLocalAInstante(local: string) {
  const [f, h = '00:00'] = local.split('T')
  const [y, m, d] = f!.split('-').map(Number)
  const [hh, mm] = h.split(':').map(Number)
  const pared = Date.UTC(y!, m! - 1, d!, hh!, mm!)
  // Madrid va 1 o 2 h por delante de UTC: se prueban los dos desfases.
  for (const horas of [2, 1]) {
    const candidato = new Date(pared - horas * 3_600_000)
    if (instanteAMadridLocal(candidato) === local) return candidato
  }
  // Hora que no existe (salto de marzo): la que sigue.
  return new Date(pared - 3_600_000)
}

/* ── Contratos de la API ────────────────────────────────────── */

export const BOOKING_SOURCES = ['MARKETPLACE', 'DIRECTO', 'INSTAGRAM', 'GOOGLE'] as const
export type BookingSource = (typeof BOOKING_SOURCES)[number]

/**
 * El teléfono como se guarda: nueve cifras, sin espacios, guiones ni prefijo.
 *
 * El cliente se identifica por su teléfono (`Customer.phone` es único), y la
 * gente lo escribe de mil maneras: «612345678», «612 34 56 78», «+34 612…».
 * Guardado tal cual, cada forma era una persona distinta —con su propio
 * historial, y con la comisión de marketplace cobrada otra vez por «primera
 * reserva»—. Se guarda siempre así, y quien lo lee (el SMS, el enlace de
 * llamar) ya sabe ponerle el prefijo.
 */
export function normalizarTelefono(valor: string): string {
  const cifras = valor.replace(/\D/g, '')
  return /^34\d{9}$/.test(cifras) ? cifras.slice(2) : cifras
}

/**
 * Teléfono móvil o fijo español: 9 dígitos, admite prefijo +34 y separadores.
 * Lo que sale ya está normalizado (ver `normalizarTelefono`).
 */
export const phoneES = z
  .string()
  .trim()
  .refine(
    (v) => /^(?:\+34[\s-]?)?(?:\d[\s-]?){9}$/.test(v),
    'Introduce un teléfono español de 9 dígitos',
  )
  .transform(normalizarTelefono)

/**
 * Un extra pedido y cuántas veces.
 *
 * La cantidad existe porque hay extras que se venden por unidad —un arreglo de
 * uña, una copa— y en el mostrador «tres» y «uno» no son lo mismo. Va como
 * número y no repitiendo el id: así el precio y los minutos se multiplican en
 * un solo sitio y no dependen de que el cliente mande la lista bien.
 */
/** Cada extra se elige una sola vez por cita: no se pueden añadir tres cortes. */
export const MAX_POR_EXTRA = 1

export const extraPedidoSchema = z.object({
  extraId: z.string().min(1),
  quantity: z.number().int().min(1).max(MAX_POR_EXTRA),
})

export type ExtraPedido = z.infer<typeof extraPedidoSchema>

/**
 * Los extras viajan por la URL entre las pantallas de la reserva, y de ahí a
 * la consulta de huecos del servidor: `corte:2,tinte`. Sin `:n` es uno, que es
 * el caso normal y deja los enlaces cortos.
 *
 * Parsear y escribir viven juntos y aquí, en lo compartido, porque el que
 * escribe (la web) y el que lee (la API) tienen que entender exactamente lo
 * mismo: si se separaran, el día que cambie el formato una mitad se enteraría
 * y la otra no.
 */
export function parseExtrasParam(valor: string | null | undefined): ExtraPedido[] {
  const pedidos: ExtraPedido[] = []
  for (const trozo of (valor ?? '').split(',')) {
    if (!trozo) continue
    const [extraId, cantidad] = trozo.split(':')
    if (!extraId) continue
    const quantity = cantidad === undefined ? 1 : Number(cantidad)
    // Una cantidad rara —texto, 0, decimales— se lee como uno: el extra se
    // eligió, y perderlo por un enlace mal copiado sería peor.
    pedidos.push({
      extraId,
      quantity: Number.isInteger(quantity) && quantity >= 1 ? Math.min(quantity, MAX_POR_EXTRA) : 1,
    })
  }
  return pedidos
}

export function extrasParam(pedidos: ExtraPedido[]): string {
  return pedidos
    .filter((p) => p.quantity >= 1)
    .map((p) => (p.quantity === 1 ? p.extraId : `${p.extraId}:${p.quantity}`))
    .join(',')
}

export const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  /** ISO 8601 del inicio de la cita. */
  startsAt: z.string().datetime({ offset: true }),
  staffId: z.string().min(1).optional(),
  /** En qué local. Solo hace falta cuando el negocio tiene más de uno. */
  locationId: z.string().min(1).optional(),
  customer: z.object({
    name: z.string().trim().min(2, 'Escribe tu nombre y apellidos').max(120),
    phone: phoneES,
    email: z.string().trim().email('Revisa el email').optional().or(z.literal('')),
  }),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
  source: z.enum(BOOKING_SOURCES).default('MARKETPLACE'),
  /**
   * En qué idioma estaba mirando la web quien reserva.
   *
   * Por defecto castellano: así una petición vieja —o cualquiera que no lo
   * mande— sigue valiendo y se comporta como hasta ahora. De esto salen SUS
   * avisos; los del negocio van en el idioma del negocio, que es otra cosa.
   */
  idioma: z.enum(['es', 'en']).default('es'),
  /**
   * Extras de la carta del negocio que quiere añadir, y cuántas veces cada
   * uno. Solo el id y la cantidad: el nombre, el precio y los minutos los
   * pone el servidor, que es quien sabe lo que valen.
   */
  extras: z.array(extraPedidoSchema).max(20).default([]),
})

export type CreateBookingInput = z.infer<typeof createBookingSchema>

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional(),
})

/** Lo que manda el propio cliente para mover su cita a otra hora. A
    diferencia del panel, aquí no elige con quién: cualquiera libre vale. */
export const rescheduleBookingSchema = z.object({
  startsAt: z.string().datetime({ offset: true }),
})

/* ── Tipos de respuesta ─────────────────────────────────────── */

export interface ServiceDTO {
  id: string
  name: string
  description: string | null
  durationMin: number
  priceCents: number
  /** Hasta MAX_FOTOS_POR_ITEM; la primera es la principal. */
  photos: string[]
}

/** Un extra de la carta del negocio, tal y como lo ve quien reserva. */
export interface ExtraDTO {
  id: string
  name: string
  description: string | null
  priceCents: number
  /** Lo que alarga la cita, en minutos. 0 = no la alarga. */
  durationMin: number
  photos: string[]
}

/** Un extra ya elegido en una cita, con el precio y los minutos que tenía al reservar. */
export interface BookingExtraDTO {
  name: string
  /** De UNA unidad: lo que se cobra es este precio por la cantidad. */
  priceCents: number
  /** De UNA unidad, igual que el precio. */
  durationMin: number
  quantity: number
}

export interface StaffDTO {
  id: string
  name: string
  /** Null = atiende en cualquier local. */
  locationId: string | null
}

export interface LocationDTO {
  id: string
  name: string
  street: string
  city: string
  postalCode: string
  lat: number | null
  lng: number | null
  /** El horario de este local. Cada uno tiene el suyo. */
  openingHours: OpeningHourDTO[]
  /** Los días de cierre que vienen (vacaciones, festivos), ya juntados en tramos. */
  cierres: CierreDTO[]
}

/** Un tramo de días seguidos sin abrir, con el motivo que puso el negocio. */
export interface CierreDTO {
  /** Primer día, AAAA-MM-DD. */
  from: string
  /** Último día, AAAA-MM-DD (igual que `from` si es uno solo). */
  to: string
  reason: string | null
}

export interface OpeningHourDTO {
  weekday: number
  startMin: number
  endMin: number
}

export interface BusinessSummaryDTO {
  id: string
  slug: string
  name: string
  category: string
  rating: number
  reviewCount: number
  city: string
  street: string
  photo: string | null
  fromPriceCents: number | null
}

export interface BusinessDTO extends BusinessSummaryDTO {
  description: string | null
  phone: string | null
  photos: string[]
  locations: LocationDTO[]
  services: ServiceDTO[]
  /** La carta de extras: la misma para todos los servicios. */
  extras: ExtraDTO[]
  staff: StaffDTO[]
  openingHours: OpeningHourDTO[]
  /** Cierres del local principal; cada local lleva los suyos en `locations`. */
  cierres: CierreDTO[]
}

export interface SlotDTO {
  /** ISO 8601 con offset. */
  startsAt: string
  /** "10:00" ya en hora de Madrid. */
  label: string
  available: boolean
  staffId: string | null
}

export interface DayAvailabilityDTO {
  date: string
  closed: boolean
  slots: SlotDTO[]
}

export interface BookingDTO {
  id: string
  code: string
  status: 'CONFIRMADA' | 'CANCELADA' | 'COMPLETADA' | 'NO_ASISTIO'
  startsAt: string
  endsAt: string
  priceCents: number
  notes: string | null
  source: BookingSource
  business: { id: string; slug: string; name: string }
  location: { name: string; street: string; city: string } | null
  service: { id: string; name: string; durationMin: number }
  staff: { id: string; name: string } | null
  customer: { name: string; phone: string; email: string | null }
  /** priceCents ya los incluye. */
  extras: BookingExtraDTO[]
}
