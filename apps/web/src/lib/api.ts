import type {
  BookingDTO,
  BusinessDTO,
  BusinessSummaryDTO,
  CreateBookingInput,
  DayAvailabilityDTO,
  ExtraPedido,
} from '@veline/shared'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      /* La cabecera solo cuando hay algo que enviar. Anunciar JSON y no mandar
         cuerpo hace que el servidor conteste 400 —«Body cannot be empty when
         content-type is set to application/json»— antes siquiera de mirar la
         ruta, así que la llamada muere sin llegar.
         Se estaba comiendo tres cosas: cerrar sesión, borrar un servicio y
         pedir una reseña. En «Salir» además no se veía: la promesa fallaba
         por dentro, la sesión se quedaba abierta y la pantalla, igual. */
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    /* El servidor cuenta los errores en `error`, salvo el límite de peticiones,
       que sale del plugin de límites con su texto en `message`. */
    const { error, message } = body as { error?: string; message?: string }
    throw new ApiError(
      error ?? (res.status === 429 ? message : undefined) ?? 'Algo ha ido mal',
      res.status,
      (body as { details?: unknown }).details,
    )
  }
  return body as T
}

const qs = (params: Record<string, string | number | undefined>) => {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') sp.set(k, String(v))
  const s = sp.toString()
  return s ? `?${s}` : ''
}

export const api = {
  listBusinesses: (params: { q?: string; category?: string; city?: string; limit?: number }) =>
    request<BusinessSummaryDTO[]>(`/businesses${qs(params)}`),

  getBusiness: (slug: string) => request<BusinessDTO>(`/businesses/${slug}`),

  getAvailability: (
    slug: string,
    params: {
      serviceId: string
      from: string
      to: string
      locationId?: string
      /** Ids separados por comas: los extras elegidos alargan la cita. */
      extras?: string
      /** Con quién, si el cliente ya ha elegido una persona concreta. */
      staffId?: string
    },
  ) => request<DayAvailabilityDTO[]>(`/businesses/${slug}/availability${qs(params)}`),

  createBooking: (slug: string, body: CreateBookingInput) =>
    request<BookingDTO>(`/businesses/${slug}/bookings`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getBooking: (code: string) => request<BookingDTO>(`/bookings/${code}`),

  /** Los huecos para que el propio cliente mueva su cita, con su código. */
  getRescheduleAvailability: (code: string, params: { from: string; to: string }) =>
    request<DayAvailabilityDTO[]>(`/bookings/${code}/disponibilidad${qs(params)}`),

  rescheduleMyBooking: (code: string, startsAt: string) =>
    request<BookingDTO>(`/bookings/${code}/reschedule`, {
      method: 'POST',
      body: JSON.stringify({ startsAt }),
    }),

  cancelBooking: (code: string, reason?: string) =>
    request<BookingDTO>(`/bookings/${code}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // ── Panel ──────────────────────────────────────────────────
  panelBusinesses: () =>
    request<
      {
        id: string
        slug: string
        name: string
        plan: string
        category: string
        subStatus: 'PRUEBA' | 'ACTIVA' | 'IMPAGADA' | 'SUSPENDIDA' | 'CANCELADA'
      }[]
    >('/panel/businesses'),

  /* `local`: el elegido en el selector del panel. Sin él, todos los que se
     puedan ver (un empleado de un local, el suyo). */
  panelSummary: (slug: string, local?: string | null) =>
    request<PanelSummary>(`/panel/${slug}/summary${qs({ local: local ?? undefined })}`),

  /** Los locales que puede ver quien abre el panel, para el selector. */
  misLocales: (slug: string) =>
    request<{
      locales: { id: string; name: string; approved: boolean }[]
      verTodos: boolean
      total: number
    }>(`/panel/${slug}/mis-locales`),

  panelBookings: (
    slug: string,
    params: { from?: string; to?: string; local?: string | null } = {},
  ) =>
    request<PanelBooking[]>(
      `/panel/${slug}/bookings${qs({ ...params, local: params.local ?? undefined })}`,
    ),

  panelServices: (slug: string) => request<PanelService[]>(`/panel/${slug}/services`),

  createService: (slug: string, body: Partial<PanelService>) =>
    request<PanelService>(`/panel/${slug}/services`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateService: (slug: string, id: string, body: Partial<PanelService>) =>
    request<PanelService>(`/panel/${slug}/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteService: (slug: string, id: string) =>
    request<void>(`/panel/${slug}/services/${id}`, { method: 'DELETE' }),

  panelExtras: (slug: string) => request<PanelExtra[]>(`/panel/${slug}/extras`),

  createExtra: (slug: string, body: DatosExtra) =>
    request<PanelExtra>(`/panel/${slug}/extras`, { method: 'POST', body: JSON.stringify(body) }),

  updateExtra: (slug: string, id: string, body: Partial<DatosExtra> & { active?: boolean }) =>
    request<PanelExtra>(`/panel/${slug}/extras/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteExtra: (slug: string, id: string) =>
    request<void>(`/panel/${slug}/extras/${id}`, { method: 'DELETE' }),

  /** Sube una foto ya reducida (base64) y devuelve su dirección. */
  subirImagen: (slug: string, datos: string) =>
    request<{ url: string }>(`/panel/${slug}/imagenes`, {
      method: 'POST',
      body: JSON.stringify({ datos }),
    }),

  panelHours: (slug: string, local?: string) =>
    request<PanelHour[]>(`/panel/${slug}/hours${qs({ local })}`),

  saveHours: (slug: string, hours: Omit<PanelHour, 'id' | 'locationId'>[], local?: string) =>
    request<PanelHour[]>(`/panel/${slug}/hours${qs({ local })}`, {
      method: 'PUT',
      body: JSON.stringify({ hours }),
    }),

  // ── Sesión ─────────────────────────────────────────────────
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ user: AuthUser }>('/auth/me'),

  forgotPassword: (email: string) =>
    request<{ ok: true }>('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }),

  resetPassword: (token: string, password: string) =>
    request<{ ok: true }>('/auth/reset', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),

  signup: (body: {
    negocio: string
    categoria: string
    email: string
    telefono?: string
    calle: string
    ciudad: string
    codigoPostal: string
    responsable: string
    password: string
  }) =>
    request<{ ok: true; correoEnviado: boolean }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  verifyEmail: (token: string) =>
    request<{ ok: true }>('/auth/verify', { method: 'POST', body: JSON.stringify({ token }) }),

  changePassword: (current: string, next: string) =>
    request<{ ok: true }>('/auth/password', {
      method: 'POST',
      body: JSON.stringify({ current, next }),
    }),

  // ── Equipo del negocio (ADMIN) ─────────────────────────────
  panelUsers: (slug: string) => request<PanelUser[]>(`/panel/${slug}/users`),

  createPanelUser: (
    slug: string,
    body: {
      name: string
      email: string
      password: string
      role: 'ADMIN' | 'EMPLEADO'
      /** La persona del equipo a la que pertenece la cuenta. */
      staffId?: string
    },
  ) => request<PanelUser>(`/panel/${slug}/users`, { method: 'POST', body: JSON.stringify(body) }),

  setPanelUserRole: (slug: string, id: string, role: 'ADMIN' | 'EMPLEADO') =>
    request<{ ok: true }>(`/panel/${slug}/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  /** Incorporar a alguien de una vez: su ficha, su horario y su acceso. */
  incorporar: (
    slug: string,
    body: {
      name: string
      atiende: boolean
      locationId?: string | null
      horario?: { weekday: number; startMin: number; endMin: number }[]
      acceso?: { email: string; password: string; role: 'ADMIN' | 'EMPLEADO' } | null
    },
  ) =>
    request<{ staffId: string | null; userId: string | null }>(`/panel/${slug}/equipo`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  setPanelUserActive: (slug: string, id: string, active: boolean) =>
    request<{ ok: true }>(`/panel/${slug}/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  // ── Locales ────────────────────────────────────────────────
  panelLocales: (slug: string) => request<PanelLocal[]>(`/panel/${slug}/locations`),

  crearLocal: (
    slug: string,
    body: Omit<
      PanelLocal,
      'id' | 'personas' | 'personasPropias' | 'citas' | 'tieneHorario' | 'approved'
    >,
  ) =>
    request<{ id: string; name: string }>(`/panel/${slug}/locations`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  editarLocal: (
    slug: string,
    id: string,
    body: { name: string; street: string; city: string; postalCode: string },
  ) =>
    request<{ id: string; name: string }>(`/panel/${slug}/locations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  cerrarLocal: (slug: string, id: string) =>
    request<{ ok: true }>(`/panel/${slug}/locations/${id}`, { method: 'DELETE' }),

  darseDeBaja: (slug: string, motivo: string) =>
    request<{ ok: true }>(`/panel/${slug}/darse-de-baja`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    }),

  // ── Fichaje (registro de jornada) ──────────────────────────
  fichajeAbierto: (slug: string) =>
    request<{ fichaje: Fichaje | null }>(`/panel/${slug}/fichajes/abierto`),

  ficharEntrada: (slug: string) =>
    request<Fichaje>(`/panel/${slug}/fichajes/entrada`, { method: 'POST' }),

  ficharSalida: (slug: string) =>
    request<Fichaje>(`/panel/${slug}/fichajes/salida`, { method: 'POST' }),

  ficharPausa: (slug: string) =>
    request<Fichaje>(`/panel/${slug}/fichajes/pausa`, { method: 'POST' }),
  ficharReanudar: (slug: string) =>
    request<Fichaje>(`/panel/${slug}/fichajes/reanudar`, { method: 'POST' }),

  fichajes: (slug: string, params: { desde?: string; hasta?: string } = {}) =>
    request<{ puedeVerTodos: boolean; fichajes: Fichaje[] }>(
      `/panel/${slug}/fichajes${qs(params)}`,
    ),

  corregirFichaje: (
    slug: string,
    id: string,
    body: { entrada: string; salida: string | null; motivo: string },
  ) =>
    request<Fichaje>(`/panel/${slug}/fichajes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  /** El fichaje que alguien se olvidó de hacer, añadido por quien administra. */
  anadirFichaje: (
    slug: string,
    body: { userId: string; entrada: string; salida: string; motivo: string },
  ) => request<Fichaje>(`/panel/${slug}/fichajes`, { method: 'POST', body: JSON.stringify(body) }),

  // ── Suscripción (SUPERADMIN) ───────────────────────────────
  updateSubscription: (
    businessId: string,
    body: {
      plan?: 'GRATIS' | 'NEGOCIO' | 'EQUIPOS'
      status?: 'PRUEBA' | 'ACTIVA' | 'IMPAGADA' | 'SUSPENDIDA' | 'CANCELADA'
      trialDays?: number
      adminNotes?: string
    },
  ) =>
    request<{
      plan: string
      subStatus: string
      trialEndsAt: string | null
      adminNotes: string | null
    }>(`/admin/businesses/${businessId}/subscription`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // ── Personas que atienden ──────────────────────────────────
  panelStaff: (slug: string) => request<PanelStaff[]>(`/panel/${slug}/staff`),

  createStaff: (slug: string, name: string, locationId?: string | null, userId?: string) =>
    request<PanelStaff>(`/panel/${slug}/staff`, {
      method: 'POST',
      body: JSON.stringify({
        name,
        ...(locationId !== undefined ? { locationId } : {}),
        ...(userId ? { userId } : {}),
      }),
    }),

  updateStaff: (
    slug: string,
    id: string,
    body: { name?: string; active?: boolean; locationId?: string | null; userId?: string | null },
  ) =>
    request<PanelStaff>(`/panel/${slug}/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteStaff: (slug: string, id: string) =>
    request<void>(`/panel/${slug}/staff/${id}`, { method: 'DELETE' }),

  staffHours: (slug: string, staffId: string) =>
    request<PanelStaffHour[]>(`/panel/${slug}/staff/${staffId}/hours`),

  saveStaffHours: (
    slug: string,
    staffId: string,
    hours: Omit<PanelStaffHour, 'id' | 'staffId'>[],
  ) =>
    request<PanelStaffHour[]>(`/panel/${slug}/staff/${staffId}/hours`, {
      method: 'PUT',
      body: JSON.stringify({ hours }),
    }),

  // ── Cierres (vacaciones y festivos) ────────────────────────
  panelClosures: (slug: string, local?: string | null) =>
    request<PanelClosure[]>(`/panel/${slug}/closures${qs({ local: local ?? undefined })}`),

  createClosure: (
    slug: string,
    body: { from: string; to: string; reason?: string },
    local?: string | null,
  ) =>
    request<{ from: string; to: string; days: number; affectedBookings: number }>(
      `/panel/${slug}/closures${qs({ local: local ?? undefined })}`,
      { method: 'POST', body: JSON.stringify(body) },
    ),

  deleteClosure: (slug: string, ids: string[], local?: string | null) =>
    request<void>(`/panel/${slug}/closures${qs({ local: local ?? undefined })}`, {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    }),

  // ── Notas libres del calendario ────────────────────────────
  panelNotes: (slug: string, params: { from: string; to: string }) =>
    request<PanelNote[]>(`/panel/${slug}/notes${qs(params)}`),

  createNote: (slug: string, body: { date: string; text: string }) =>
    request<PanelNote>(`/panel/${slug}/notes`, { method: 'POST', body: JSON.stringify(body) }),

  deleteNote: (slug: string, id: string) =>
    request<void>(`/panel/${slug}/notes/${id}`, { method: 'DELETE' }),

  // ── Ficha del negocio ──────────────────────────────────────
  panelProfile: (slug: string) => request<PanelProfile>(`/panel/${slug}/profile`),

  saveProfile: (slug: string, body: Omit<PanelProfile, 'slug' | 'photos'>) =>
    request<{ ok: true }>(`/panel/${slug}/profile`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  savePhotos: (slug: string, photos: string[]) =>
    request<{ ok: true; photos: string[] }>(`/panel/${slug}/photos`, {
      method: 'PUT',
      body: JSON.stringify({ photos }),
    }),

  // ── Agenda operativa ───────────────────────────────────────
  createManualBooking: (
    slug: string,
    body: {
      serviceId: string
      startsAt: string
      staffId?: string
      /** Con varios locales, en cuál. */
      locationId?: string
      /** Extras de la carta que se añaden a la cita, con su cantidad. */
      extras?: ExtraPedido[]
      customerName: string
      customerPhone: string
      customerEmail?: string
      notes?: string
    },
  ) =>
    request<{ id: string; code: string }>(`/panel/${slug}/bookings`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  /** staffId: pasar la cita a otra persona (a la misma hora, si startsAt no cambia). */
  rescheduleBooking: (
    slug: string,
    id: string,
    startsAt: string,
    notify: boolean,
    staffId?: string,
  ) =>
    request<{ ok: true; startsAt: string }>(`/panel/${slug}/bookings/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ startsAt, notify, ...(staffId ? { staffId } : {}) }),
    }),

  staffPendientes: (slug: string, id: string) =>
    request<CitaPendiente[]>(`/panel/${slug}/staff/${id}/pendientes`),

  setBookingOutcome: (
    slug: string,
    id: string,
    status: 'COMPLETADA' | 'NO_ASISTIO' | 'CONFIRMADA',
  ) =>
    request<{ ok: true; status: string }>(`/panel/${slug}/bookings/${id}/outcome`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // ── Clientes ───────────────────────────────────────────────
  panelCustomers: (slug: string, local?: string | null) =>
    request<PanelCustomer[]>(`/panel/${slug}/customers${qs({ local: local ?? undefined })}`),

  /** El historial de un cliente en este negocio, lo último primero. */
  customerBookings: (slug: string, id: string, local?: string | null) =>
    request<CitaDeCliente[]>(
      `/panel/${slug}/customers/${id}/bookings${qs({ local: local ?? undefined })}`,
    ),

  customerNotes: (slug: string, id: string) =>
    request<NotaDeCliente[]>(`/panel/${slug}/customers/${id}/notas`),

  addCustomerNote: (slug: string, id: string, texto: string) =>
    request<NotaDeCliente>(`/panel/${slug}/customers/${id}/notas`, {
      method: 'POST',
      body: JSON.stringify({ texto }),
    }),

  updateCustomerNote: (slug: string, id: string, notaId: string, texto: string) =>
    request<{ ok: true }>(`/panel/${slug}/customers/${id}/notas/${notaId}`, {
      method: 'PATCH',
      body: JSON.stringify({ texto }),
    }),

  deleteCustomerNote: (slug: string, id: string, notaId: string) =>
    request<{ ok: true }>(`/panel/${slug}/customers/${id}/notas/${notaId}`, { method: 'DELETE' }),

  /** Con qué se apunta una cita: servicios, extras, personas y locales. */
  agendaCarta: (slug: string) => request<CartaAgenda>(`/panel/${slug}/agenda/carta`),

  /**
   * Huecos libres desde el panel: de un servicio (para apuntar) o de una cita
   * (para moverla, sin contar su propio hueco). Sin la hora de antelación
   * que se le pide al público.
   */
  panelDisponibilidad: (
    slug: string,
    params: {
      from: string
      to: string
      serviceId?: string
      extras?: string
      bookingId?: string
      staffId?: string
      locationId?: string
    },
  ) => request<DayAvailabilityDTO[]>(`/panel/${slug}/disponibilidad${qs(params)}`),

  // ── Reseñas ────────────────────────────────────────────────
  getReview: (token: string) =>
    request<{
      businessName: string
      businessSlug: string
      customerName: string
      startsAt: string
      answered: boolean
    }>(`/reviews/${token}`),

  sendReview: (token: string, rating: number, comment?: string) =>
    request<{ ok: true }>(`/reviews/${token}`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  /** Las reseñas públicas de un negocio, de 10 en 10. */
  businessReviews: (slug: string, antes?: string) =>
    request<ResenasPublicas>(
      `/businesses/${slug}/reviews${antes ? `?antes=${encodeURIComponent(antes)}` : ''}`,
    ),

  panelReviews: (slug: string) =>
    request<{ pending: number; reviews: PanelReview[] }>(`/panel/${slug}/reviews`),

  requestReview: (slug: string, bookingId: string) =>
    request<{ url: string | null }>(`/panel/${slug}/bookings/${bookingId}/review-request`, {
      method: 'POST',
    }),

  // ── Cuenta del negocio ─────────────────────────────────────
  panelCuenta: (slug: string) => request<CuentaNegocio>(`/panel/${slug}/cuenta`),

  // ── Cobros (SUPERADMIN) ────────────────────────────────────
  adminCharges: (period?: string, businessId?: string) =>
    request<{ charges: Charge[]; totals: { pendienteCents: number; cobradoCents: number } }>(
      `/admin/charges${qs({ period, businessId })}`,
    ),

  /** Lo que se cobraría a cada negocio al cerrar un mes, sin cerrarlo. */
  chargesPreview: (period: string) =>
    request<ChargesPreview>(`/admin/charges/preview${qs({ period })}`),

  closeMonth: (period?: string) =>
    request<{ period: string; negocios: number; creados: number }>('/admin/charges/close', {
      method: 'POST',
      body: JSON.stringify(period ? { period } : {}),
    }),

  markCharge: (id: string, status: 'PENDIENTE' | 'COBRADO' | 'ANULADO', note?: string) =>
    request<{ id: string; status: string; paidAt: string | null }>(`/admin/charges/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),

  // ── Registro de actividad (ADMIN y SUPERADMIN) ─────────────
  auditLog: (params: { businessId?: string; action?: string; cursor?: string; limit?: number }) =>
    request<{ entries: AuditEntry[]; nextCursor: string | null }>(`/audit${qs(params)}`),

  // ── Plataforma (SUPERADMIN) ────────────────────────────────
  /** Qué sale de verdad del servidor: correo y SMS. */
  adminEnvios: () => request<EstadoEnvios>('/admin/envios'),

  /** Los pasos que da la gente en la web, contados sin saber quién es. */
  adminVisitas: (dias: number) => request<Visitas>(`/admin/visitas${qs({ dias })}`),

  adminBusinesses: () => request<AdminBusiness[]>('/admin/businesses'),

  approveBusiness: (id: string) =>
    request<{ ok: true }>(`/admin/businesses/${id}/approve`, { method: 'PATCH' }),

  approveLocation: (id: string) =>
    request<{ ok: true }>(`/admin/locations/${id}/approve`, { method: 'PATCH' }),

  /** El negocio, su local, su plan y la cuenta de su dueño, de una vez. */
  adminAlta: (body: {
    name: string
    category: string
    email: string
    phone?: string
    street: string
    city: string
    postalCode: string
    plan: 'GRATIS' | 'NEGOCIO' | 'EQUIPOS'
    trialDays: number
    dueno: { name: string; email: string; password: string } | null
  }) =>
    request<{ id: string; slug: string; name: string; duenoId: string | null }>('/admin/alta', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  /** Todos los usuarios de la plataforma, con su negocio. */
  adminUsers: () => request<AdminUser[]>('/admin/users'),

  setAdminUserActive: (id: string, active: boolean) =>
    request<{ ok: true }>(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),

  setAdminUserRole: (id: string, role: 'ADMIN' | 'EMPLEADO') =>
    request<{ ok: true }>(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  /** Pone otra contraseña a una cuenta y cierra sus sesiones abiertas. */
  resetAdminUserPassword: (id: string, password: string) =>
    request<{ ok: true }>(`/admin/users/${id}/password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  createAdminUser: (body: {
    name: string
    email: string
    password: string
    role: 'ADMIN' | 'EMPLEADO'
    businessId: string
  }) =>
    request<{ id: string; email: string }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
}

export interface PanelSubscription {
  plan: 'GRATIS' | 'NEGOCIO' | 'EQUIPOS'
  status: 'PRUEBA' | 'ACTIVA' | 'IMPAGADA' | 'SUSPENDIDA' | 'CANCELADA'
  trialEndsAt: string | null
  accepting: boolean
  monthlyCents: number
  messages: { enviados: number; incluidos: number; extra: number; costeExtraCents: number }
}

export interface PanelSummary {
  business: { id: string; slug: string; name: string; plan: string }
  subscription: PanelSubscription | null
  todayCount: number
  weekCount: number
  /** Null para el empleado: los ingresos los ve quien administra. */
  weekRevenueCents: number | null
  newFromMarketplace: number
  staffCount: number
  serviceCount: number
}

export interface PanelBooking {
  id: string
  code: string
  status: 'CONFIRMADA' | 'CANCELADA' | 'COMPLETADA' | 'NO_ASISTIO'
  startsAt: string
  endsAt: string
  priceCents: number
  commissionCents: number
  isFirstFromMarketplace: boolean
  source: string
  notes: string | null
  service: { id: string; name: string; durationMin: number }
  staff: { id: string; name: string } | null
  customer: { name: string; phone: string; email: string | null }
  /** Extras elegidos, con el precio de UNA unidad al reservar y cuántas se
      pidieron. El priceCents de la cita ya los incluye. */
  extras: { name: string; priceCents: number; quantity: number }[]
}

/** Lo que se edita de un extra de la carta. */
export interface DatosExtra {
  name: string
  description: string | null
  priceCents: number
  /** Lo que alarga la cita, en minutos. 0 = no la alarga. */
  durationMin: number
  /** Hasta MAX_FOTOS_POR_ITEM; la primera es la principal. */
  photos: string[]
}

export interface PanelExtra extends DatosExtra {
  id: string
  active: boolean
  position: number
}

export interface PanelService {
  id: string
  name: string
  description: string | null
  durationMin: number
  bufferMin: number
  priceCents: number
  photos: string[]
  active: boolean
  position: number
}

export interface PanelHour {
  id: string
  locationId: string
  weekday: number
  startMin: number
  endMin: number
}

export interface PanelStaffHour {
  id: string
  staffId: string
  weekday: number
  startMin: number
  endMin: number
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: 'SUPERADMIN' | 'ADMIN' | 'EMPLEADO'
  businessSlug: string | null
  businessName: string | null
}

export interface PanelUser {
  id: string
  name: string
  email: string
  role: 'SUPERADMIN' | 'ADMIN' | 'EMPLEADO'
  active: boolean
  createdAt: string
}

export interface PanelLocal {
  id: string
  name: string
  street: string
  city: string
  postalCode: string
  /** Quién atiende aquí, contando a las que atienden en cualquier local. */
  personas: number
  personasPropias: number
  citas: number
  tieneHorario: boolean
  /** Falso = recién abierto y pendiente de que Veline lo apruebe. */
  approved: boolean
}

export interface CorreccionFichaje {
  por: string
  cuando: string
  motivo: string
  /** Null en un fichaje añadido a mano: no hubo «antes». */
  entradaAntes: string | null
  salidaAntes: string | null
  entradaDespues: string
  salidaDespues: string | null
}

export interface Fichaje {
  id: string
  userId: string
  persona: string
  email: string
  entrada: string
  salida: string | null
  /** Minutos trabajados, con las pausas descontadas. Null mientras la jornada sigue abierta. */
  minutos: number | null
  minutosPausa: number
  enPausa: boolean
  pausas: { inicio: string; fin: string | null }[]
  /** Todas las correcciones, en orden. */
  correcciones: CorreccionFichaje[]
  /** La última, como antes. */
  correccion: {
    por: string
    cuando: string
    motivo: string | null
    entradaOriginal: string | null
    salidaOriginal: string | null
  } | null
}

export interface AdminBusiness {
  id: string
  slug: string
  name: string
  category: string
  plan: 'GRATIS' | 'NEGOCIO' | 'EQUIPOS'
  email: string | null
  createdAt: string
  counts: { bookings: number; users: number; services: number; staff: number }
  subStatus: 'PRUEBA' | 'ACTIVA' | 'IMPAGADA' | 'SUSPENDIDA' | 'CANCELADA'
  trialEndsAt: string | null
  /** Null = se dio de alta por su cuenta y todavía nadie lo ha revisado. */
  approvedAt: string | null
  /** Locales que el negocio ha abierto y Veline todavía no ha aprobado. */
  pendingLocations: { id: string; name: string; street: string; city: string }[]
  adminNotes: string | null
  monthlyCents: number
  accepting: boolean
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: 'SUPERADMIN' | 'ADMIN' | 'EMPLEADO'
  active: boolean
  business: { slug: string; name: string } | null
  createdAt: string
}

export interface AuditEntry {
  id: string
  action: string
  summary: string
  actorName: string | null
  actorEmail: string | null
  actorRole: 'SUPERADMIN' | 'ADMIN' | 'EMPLEADO' | null
  business: { slug: string; name: string } | null
  entity: string | null
  entityId: string | null
  metadata: unknown
  /** Solo llega al superadmin; para un admin siempre es null. */
  ip: string | null
  createdAt: string
}

/** Una cita por delante de alguien que se va a dar de baja. */
export interface CitaPendiente {
  id: string
  startsAt: string
  servicio: string
  cliente: string
}

export interface PanelStaff {
  id: string
  name: string
  active: boolean
  upcomingBookings?: number
  /** Null = atiende en cualquier local. */
  locationId: string | null
  /** Si tiene horario propio, o sigue el del negocio entero. */
  hasHours?: boolean
  /** Su cuenta del panel, si la tiene. */
  userId: string | null
}

export interface PanelNote {
  id: string
  date: string
  text: string
}

export interface PanelClosure {
  from: string
  to: string
  reason: string | null
  ids: string[]
}

export interface PanelProfile {
  slug: string
  name: string
  category: string
  description: string
  phone: string
  email: string
  photos: string[]
  street: string
  city: string
  postalCode: string
}

export interface Desglose {
  plan: 'GRATIS' | 'NEGOCIO' | 'EQUIPOS'
  seats: number
  subscriptionCents: number
  commissionCents: number
  extraMessages: number
  messagesCents: number
  totalCents: number
}

export interface ChargesPreview {
  period: string
  filas: {
    businessId: string
    name: string
    slug: string
    /** Nuevo = se creará un cobro; a cero = no genera cobro; ya cerrado = ya existe. */
    estado: 'NUEVO' | 'A_CERO' | 'YA_CERRADO'
    desglose: Desglose | null
  }[]
  nuevos: number
  totalCents: number
}

export interface Charge extends Desglose {
  id: string
  period: string
  business: { name: string; slug: string }
  status: 'PENDIENTE' | 'COBRADO' | 'ANULADO'
  paidAt: string | null
  paidNote: string | null
}

export interface CuentaNegocio {
  current: (Desglose & { period: string }) | null
  history: (Desglose & {
    id: string
    period: string
    status: 'PENDIENTE' | 'COBRADO' | 'ANULADO'
    paidAt: string | null
  })[]
}

/** Una reseña tal y como sale en la ficha: del cliente, solo el nombre de pila. */
export interface ResenaPublica {
  id: string
  rating: number
  comment: string | null
  name: string
  serviceName: string
  date: string
}

export interface ResenasPublicas {
  reviews: ResenaPublica[]
  hasMore: boolean
  /** Cuántas hay de cada nota (5 a 1). Solo en la primera página. */
  distribution: Record<'1' | '2' | '3' | '4' | '5', number> | null
}

export interface PanelReview {
  id: string
  rating: number
  comment: string | null
  customerName: string
  serviceName: string
  answeredAt: string
}

export interface CartaAgenda {
  servicios: { id: string; name: string; durationMin: number; priceCents: number }[]
  extras: { id: string; name: string; durationMin: number; priceCents: number }[]
  /** Null = atiende en cualquier local. */
  personas: { id: string; name: string; locationId: string | null }[]
  locales: { id: string; name: string }[]
}

export interface NotaDeCliente {
  id: string
  texto: string
  autor: string
  createdAt: string
  editada: boolean
}

export interface CitaDeCliente {
  id: string
  code: string
  status: 'CONFIRMADA' | 'CANCELADA' | 'COMPLETADA' | 'NO_ASISTIO'
  startsAt: string
  priceCents: number
  servicio: string
  persona: string | null
  extras: { name: string; quantity: number }[]
}

export interface PanelCustomer {
  id: string
  name: string
  phone: string
  email: string | null
  total: number
  completadas: number
  ausencias: number
  canceladas: number
  gastadoCents: number
  ultima: string | null
  proxima: string | null
}

/** Un canal de envío, tal como lo ve el servidor. */
export interface CanalEnvio {
  /** Sale de verdad: modo live, credencial puesta y sin redirección. */
  activo: boolean
  /** La misma línea que el servidor escribe al arrancar. */
  texto: string
}

export interface Visitas {
  dias: number
  totales: Record<string, number>
  porDia: { fecha: string; n: Record<string, number> }[]
  portadaOrigen: Record<string, number>
  portadaDispositivo: Record<string, number>
}

export interface EstadoEnvios {
  correo: CanalEnvio
  sms: CanalEnvio
  ultimoSmsEnviado: string | null
  ultimos7dias: {
    canal: 'EMAIL' | 'SMS'
    tipo: string
    estado: 'ENVIADO' | 'FALLIDO' | 'OMITIDO'
    motivo: string | null
    total: number
  }[]
}
