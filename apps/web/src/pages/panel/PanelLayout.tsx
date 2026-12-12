import { Suspense, useEffect, useId, useMemo, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { LocalProvider, useLocal } from '../../lib/local'
import { alReposo, precargarCodigoPanel, usePrecargaPanel } from '../../lib/precarga'
import { CentroCabeceraMovil, SelectorLocal } from '../../components/SelectorLocal'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import {
  Button,
  ButtonLink,
  EmptyState,
  Input,
  Logo,
  LogoMark,
  Select,
  Sheet,
  Skeleton,
  cx,
} from '../../components/ui'
import { SelectorIdioma } from '../../components/SelectorIdioma'
import { useIdioma, type Clave } from '../../i18n/idioma'
import { hayCambios, siDescarta } from '../../lib/cambios'
import { DescartarCambios } from '../../components/DescartarCambios'

/**
 * Marco del panel. Exige sesión y adapta la interfaz al rol:
 *
 *  - EMPLEADO   → solo Agenda y Clientes.
 *  - ADMIN      → todo lo de SU negocio.
 *  - SUPERADMIN → todo lo anterior en cualquier negocio, selector para
 *                 cambiar de negocio y acceso a la gestión de la plataforma.
 *
 * El ámbito lo dice la URL: dentro de un negocio se ven sus secciones, y en
 * /panel/admin las de la plataforma. Son dos mundos distintos y mezclarlos
 * confunde sobre qué estás mirando.
 *
 * ── Por qué la navegación es distinta en cada tamaño ──
 * Son nueve secciones, y ninguna forma sirve para las dos pantallas.
 *
 * En una fila de pestañas arriba no caben: medido a 375 px se veían cuatro y
 * las otras cinco vivían en 474 px de desplazamiento lateral sin nada que
 * indicara que existían. Y en escritorio, aun cabiendo, nueve pestañas en
 * línea son una lista que hay que leer entera para encontrar una.
 *
 * Así que en móvil baja a una barra fija —lo que hace cualquier app, así que
 * no hay que explicarla— con los destinos de todos los días, un botón central
 * para apuntar la cita que entra por teléfono, y el resto en «Más». En
 * escritorio se va a la izquierda, en columna y agrupada por para qué sirve
 * cada cosa: las nueve se leen de un vistazo y aguanta crecer.
 */

const ROL_CLAVE = {
  SUPERADMIN: 'panel.rolSuperadmin',
  ADMIN: 'panel.rolAdmin',
  EMPLEADO: 'panel.rolEmpleado',
} as const satisfies Record<string, Clave>

/**
 * El marco del panel mientras se comprueba la sesión.
 *
 * Antes aquí había un spinner suelto sobre una pantalla en blanco: al recargar
 * se veía el vacío, luego el spinner y de golpe el panel entero: menú, barra y
 * contenido a la vez. Ese es el «golpe» que se notaba al entrar.
 *
 * Dibujando ya el marco —que no depende de la sesión, es el mismo siempre— lo
 * único que cambia al resolverse es el contenido. Se sustituyen huecos por
 * cosas en lugar de construir la página delante del usuario.
 */
/**
 * No se ha podido comprobar la sesión (límite de peticiones, servidor caído,
 * sin red). Eso no es «sin sesión»: mandar al login aquí sacaba a la gente del
 * panel por un fallo pasajero, justo con la wifi del local repartida entre
 * varios. Se avisa y se deja reintentar.
 */
function SesionNoVerificada() {
  const { t } = useIdioma()
  const { refresh } = useAuth()
  const [reintentando, setReintentando] = useState(false)

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-sm" role="alert">
        <EmptyState
          title={t('sesion.noVerificada.titulo')}
          hint={t('sesion.noVerificada.texto')}
          action={
            <Button
              loading={reintentando}
              onClick={async () => {
                setReintentando(true)
                await refresh()
                setReintentando(false)
              }}
            >
              {t('sesion.noVerificada.reintentar')}
            </Button>
          }
        />
      </div>
    </div>
  )
}

function MarcoCargando() {
  const { t } = useIdioma()

  return (
    <div className="min-h-screen bg-canvas md:grid md:grid-cols-[248px_1fr]">
      <aside className="hidden border-r border-line bg-cream md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex flex-col gap-3 px-4 pt-5 pb-4">
          <div className="flex items-center gap-2">
            <Logo size={19} />
            <span className="rounded-full bg-ink px-2 py-0.5 text-caption font-semibold tracking-wide text-cream uppercase">
              {t('panel.panel')}
            </span>
          </div>
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex flex-col gap-1.5 px-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      </aside>

      <div className="min-w-0">
        <header className="border-b border-line bg-cream md:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <LogoMark size={22} />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="size-8 rounded-full" />
          </div>
        </header>

        <div
          className="mx-auto flex max-w-[1100px] flex-col gap-4 px-4 py-6 pb-28 sm:px-6 md:py-8 md:pb-10"
          aria-busy="true"
          aria-label={t('panel.comprobandoSesion')}
        >
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      </div>

      <nav
        aria-hidden
        className="fixed inset-x-0 bottom-0 z-cabecera border-t border-line-strong bg-cream pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5 gap-1 px-2 py-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
      </nav>
    </div>
  )
}

/**
 * El contenido de la sección. Espera a saber qué locales ve quien mira: si no,
 * cada pantalla pediría sus datos sin local y los repetiría al saberlo.
 */
/** El sitio de una sección mientras carga: la cabecera de página (título y
    pista) y bloques con la altura de una pantalla normal del panel. */
function EsqueletoSeccion() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full max-w-md rounded-full" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    </div>
  )
}

function ContenidoPanel() {
  const { listo } = useLocal()
  if (!listo) return <EsqueletoSeccion />
  /* Suspense aquí y no solo arriba del todo: si una sección tarda en cargar
     su código, el menú y la cabecera se quedan; solo el centro espera. */
  return (
    <Suspense fallback={<EsqueletoSeccion />}>
      <Outlet />
    </Suspense>
  )
}

/** /panel sin más: cada rol aterriza donde le corresponde. */
export function PanelIndex() {
  const { user, loading, fallo } = useAuth()
  const { data: businesses, isLoading } = useQuery({
    queryKey: ['panel', 'businesses'],
    queryFn: api.panelBusinesses,
    enabled: !!user,
  })

  if (loading) return <MarcoCargando />
  if (!user && fallo) return <SesionNoVerificada />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'SUPERADMIN' && user.businessSlug) {
    return <Navigate to={`/panel/${user.businessSlug}`} replace />
  }
  if (isLoading) return <MarcoCargando />
  if (!businesses?.length) return <Navigate to="/panel/admin" replace />
  return <Navigate to={`/panel/${businesses[0].slug}`} replace />
}

/* ── Iconos ───────────────────────────────────────────────────
   Trazo de 1,75 y esquinas redondeadas, para que peguen con el
   logo. Van marcados como decorativos: el nombre va al lado en
   texto, así que repetirlo al lector de pantalla solo estorba. */
function Icono({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? 'size-[22px]'}
    >
      {children}
    </svg>
  )
}

const TRAZOS = {
  agenda: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 11h18" />
    </>
  ),
  clientes: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2M16.5 8.4a3 3 0 0 0 0-.8M17 14.9c2.4.5 4 2.4 4 5.1" />
    </>
  ),
  locales: (
    <>
      <path d="M4 9.5 5.6 5h12.8L20 9.5M4 9.5h16M4 9.5v9.5a1 1 0 0 0 1 1h5v-6h4v6h5a1 1 0 0 0 1-1V9.5" />
      <circle cx="17" cy="16" r="1" />
    </>
  ),
  negocio: (
    <>
      <path d="M4 9.5 5.6 5h12.8L20 9.5M4 9.5h16M4 9.5v9.5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 20v-5h5v5" />
    </>
  ),
  servicios: (
    <>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </>
  ),
  horario: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  fichaje: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
      <path d="M20 4.5 17.6 6.8M4 4.5l2.4 2.3" />
    </>
  ),
  personas: (
    <>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 20c0-3.4 2.9-5.5 6.5-5.5s6.5 2.1 6.5 5.5" />
    </>
  ),
  equipo: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="2.5" />
      <path d="M8.5 6V4.5A1.5 1.5 0 0 1 10 3h4a1.5 1.5 0 0 1 1.5 1.5V6" />
    </>
  ),
  cuenta: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.8v8.4M14.2 9.7c-.5-.6-1.3-.9-2.2-.9-1.3 0-2.2.7-2.2 1.7 0 2.4 4.4 1.2 4.4 3.6 0 1-1 1.7-2.2 1.7-1 0-1.8-.3-2.3-1" />
    </>
  ),
  actividad: (
    <>
      <path d="M3 12h4l2.5-6 4 13L16 12h5" />
    </>
  ),
  visitas: (
    <>
      <path d="M5 20V11M12 20V5M19 20v-7" />
    </>
  ),
  cobros: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <path d="M2.5 10h19" />
    </>
  ),
  enlaces: (
    <>
      <path d="M10 13.5a5 5 0 0 0 7.07 0l2.5-2.5a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
      <path d="M14 10.5a5 5 0 0 0-7.07 0l-2.5 2.5a5 5 0 0 0 7.07 7.07l1.5-1.5" />
    </>
  ),
  mas: (
    <>
      <circle cx="5.5" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="18.5" cy="12" r="1.4" />
    </>
  ),
} as const

type ClaveIcono = keyof typeof TRAZOS

type Seccion = {
  to: string
  /* Clave y no texto: el menú se pinta en dos sitios y se agrupa por «grupo»,
     así que si el idioma cambiara el texto cambiarían también las agrupaciones
     y el orden. La clave no cambia nunca. */
  clave: Clave
  icono: ClaveIcono
  grupo: Clave
  end?: boolean
  /** Si aparece también en la barra de abajo del móvil. */
  enBarra?: boolean
  /** Otras rutas que también son esta sección: sus pestañas. */
  tambien?: string[]
}

/** Si la sección está abierta: su ruta o cualquiera de sus pestañas. */
const estaEn = (seccion: Seccion, pathname: string) =>
  [seccion.to, ...(seccion.tambien ?? [])].some(
    (r) => pathname === r || (!seccion.end && pathname.startsWith(`${r}/`)),
  )

/** Lo que va tras /panel/:slug/ en un destino del menú, para precargarlo. */
function useIntencion(to: string) {
  const { slug = '' } = useParams()
  const precargar = usePrecargaPanel(slug)
  const ruta = to.replace(`/panel/${slug}`, '').replace(/^\//, '')
  const hacer = () => precargar(ruta)
  // Ratón encima, foco con teclado o el dedo al tocar: lo que llegue antes.
  return { onPointerEnter: hacer, onFocus: hacer, onTouchStart: hacer }
}

/**
 * Pide en reposo los datos (y el código) de unas secciones. Va como
 * componente y no como efecto del layout porque este tiene salidas tempranas
 * antes de saber quién ha entrado, y la precarga necesita el local elegido.
 */
function PrecargaEnReposo({ rutas, ya }: { rutas: string[]; ya?: boolean }) {
  const { slug = '' } = useParams()
  const precargar = usePrecargaPanel(slug)
  const clave = rutas.join('|')
  useEffect(() => {
    const pedir = () => clave.split('|').forEach((r) => precargar(r))
    // «Más» recién abierta: el dedo va a tocar algo enseguida, no hay reposo que esperar.
    if (!ya) return alReposo(pedir)
    pedir()
  }, [clave, precargar, ya])
  return null
}

/** Un destino de la barra inferior. 56 px de alto: se acierta sin mirar. */
function BotonBarra({ seccion }: { seccion: Seccion }) {
  const { t } = useIdioma()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const intencion = useIntencion(seccion.to)

  return (
    <NavLink
      to={seccion.to}
      end={seccion.end}
      {...intencion}
      onClick={(e) => {
        if (!hayCambios()) return
        e.preventDefault()
        siDescarta(() => navigate(seccion.to))
      }}
      className={({ isActive }) =>
        cx(
          'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1',
          'text-caption font-semibold transition-colors duration-200',
          isActive || estaEn(seccion, pathname) ? 'text-brand-text' : 'text-subtle',
        )
      }
    >
      <Icono>{TRAZOS[seccion.icono]}</Icono>
      <span className="max-w-full truncate">{t(seccion.clave)}</span>
    </NavLink>
  )
}

/** Una entrada del menú lateral. 44 px, con el icono a la izquierda. */
function ItemLateral({ seccion }: { seccion: Seccion }) {
  const { t } = useIdioma()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const intencion = useIntencion(seccion.to)

  return (
    <NavLink
      to={seccion.to}
      end={seccion.end}
      {...intencion}
      onClick={(e) => {
        if (!hayCambios()) return
        e.preventDefault()
        siDescarta(() => navigate(seccion.to))
      }}
      className={({ isActive }) =>
        cx(
          'flex min-h-11 items-center gap-3 rounded-xl px-3 text-body',
          'transition-colors duration-200',
          isActive || estaEn(seccion, pathname)
            ? 'bg-canvas font-semibold text-ink'
            : 'font-medium text-body-2 hover:bg-canvas/60 hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icono
            className={cx(
              'size-[19px] shrink-0',
              isActive || estaEn(seccion, pathname) ? 'text-brand' : 'text-subtle',
            )}
          >
            {TRAZOS[seccion.icono]}
          </Icono>
          <span className="truncate">{t(seccion.clave)}</span>
        </>
      )}
    </NavLink>
  )
}

/**
 * El selector de negocio, para el superadmin: entrar en cualquiera sin salir
 * del panel.
 *
 * Es un <select> nativo a propósito. El combobox a mano de antes abría la
 * lista al enfocar y la cerraba al perder el foco, fiándose de que el
 * `mousedown` de la opción llegara antes que el `blur`: en iOS y en Samsung
 * Internet no siempre llega, y la opción no se elegía. El desplegable del
 * sistema no tiene ese problema, trae la rueda de iOS, el teclado y el lector
 * de pantalla gratis, y con un filtro de texto encima sirve igual para muchos
 * negocios. Lo que se estiliza es la caja y la flecha; el menú es el del
 * navegador.
 */
function SelectorNegocio({
  businesses,
  slug,
  onCambiar,
}: {
  businesses: { id: string; slug: string; name: string; subStatus: string }[]
  slug: string
  onCambiar: (slug: string) => void
}) {
  const { t, idioma } = useIdioma()
  const id = useId()
  const [busqueda, setBusqueda] = useState('')
  // Los dados de baja no molestan mientras se trabaja: son sitio en la lista
  // que ya no hace falta atender. Se recuperan con la casilla, no
  // desaparecen del todo — se puede seguir entrando a mirar el histórico.
  const [verBaja, setVerBaja] = useState(false)

  // El negocio activo no desaparece por su estado ni por el filtro: si se
  // está mirando su panel es porque hace falta.
  const q = busqueda.trim().toLowerCase()
  const visibles = useMemo(
    () =>
      businesses
        .filter((b) => b.slug === slug || verBaja || b.subStatus !== 'CANCELADA')
        .filter((b) => b.slug === slug || !q || b.name.toLowerCase().includes(q))
        .sort((a, b) => a.name.localeCompare(b.name, idioma)),
    [businesses, slug, verBaja, q, idioma],
  )
  const hayBaja = businesses.some((b) => b.subStatus === 'CANCELADA')
  const muchos = businesses.length > 8

  return (
    <div className="flex flex-col gap-1.5">
      {muchos && (
        <Input
          type="search"
          aria-label={t('panel.buscarNegocio')}
          placeholder={t('panel.buscarNegocio')}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="h-10 text-meta"
        />
      )}
      <Select
        id={`${id}-negocio`}
        aria-label={t('panel.cambiarNegocio')}
        value={slug}
        onChange={(e) => onCambiar(e.target.value)}
        className="h-10 text-meta font-semibold"
      >
        {visibles.map((b) => (
          <option key={b.id} value={b.slug}>
            {b.name}
            {b.subStatus === 'CANCELADA' ? ` · ${t('panel.deBaja')}` : ''}
          </option>
        ))}
      </Select>
      {hayBaja && (
        <label className="flex min-h-9 items-center gap-1.5 text-caption text-subtle">
          <input
            type="checkbox"
            checked={verBaja}
            onChange={(e) => setVerBaja(e.target.checked)}
            className="size-4 accent-brand"
          />
          {t('panel.verDadosDeBaja')}
        </label>
      )}
    </div>
  )
}

export function PanelLayout() {
  const { t } = useIdioma()
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading, fallo, logout } = useAuth()
  const [masAbierto, setMasAbierto] = useState(false)

  const esSuperadmin = user?.role === 'SUPERADMIN'
  const puedeConfigurar = user?.role === 'SUPERADMIN' || user?.role === 'ADMIN'
  // Sin slug en la URL estamos en /panel/admin: el ámbito es la plataforma.
  const esPlataforma = !slug

  // Con la sesión dentro, el código de todas las secciones se baja en segundo
  // plano: cambiar de pantalla no tiene que esperar a ningún archivo.
  useEffect(() => {
    if (user) precargarCodigoPanel()
  }, [user])

  const { data: businesses } = useQuery({
    queryKey: ['panel', 'businesses'],
    queryFn: api.panelBusinesses,
    enabled: !!user,
  })

  if (loading) return <MarcoCargando />
  if (!user && fallo) return <SesionNoVerificada />
  /* Con la dirección de vuelta: quien abre un enlace del panel o se queda sin
     sesión en Horario tiene que volver a Horario, no a la agenda. */
  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    )
  }

  // Un admin o empleado solo tiene un negocio: si la URL apunta a otro,
  // se le lleva al suyo (la API rechazaría igualmente, esto es cortesía).
  if (!esSuperadmin && user.businessSlug && slug && slug !== user.businessSlug) {
    return <Navigate to={`/panel/${user.businessSlug}`} replace />
  }

  /* Una sola lista de secciones para las dos navegaciones. Antes había dos
     y era cuestión de tiempo que una creciera sin la otra y quedara una
     sección sin puerta en algún tamaño de pantalla. */
  const secciones: Seccion[] = esPlataforma
    ? [
        {
          to: '/panel/admin',
          clave: 'panel.negocios',
          icono: 'negocio',
          grupo: 'panel.grupoPlataforma',
          end: true,
          enBarra: true,
        },
        {
          to: '/panel/admin/usuarios',
          clave: 'panel.cuentas',
          icono: 'clientes',
          grupo: 'panel.grupoPlataforma',
          enBarra: true,
        },
        {
          to: '/panel/admin/cobros',
          clave: 'panel.cobros',
          icono: 'cobros',
          grupo: 'panel.grupoPlataforma',
          enBarra: true,
        },
        {
          to: '/panel/admin/actividad',
          clave: 'panel.actividad',
          icono: 'actividad',
          grupo: 'panel.grupoPlataforma',
          enBarra: true,
        },
        {
          to: '/panel/admin/visitas',
          clave: 'panel.visitas',
          icono: 'visitas',
          grupo: 'panel.grupoPlataforma',
        },
      ]
    : [
        {
          to: `/panel/${slug}`,
          clave: 'panel.agenda',
          icono: 'agenda',
          grupo: 'panel.grupoDiaADia',
          end: true,
          enBarra: true,
        },
        {
          to: `/panel/${slug}/clientes`,
          clave: 'panel.clientes',
          icono: 'clientes',
          grupo: 'panel.grupoDiaADia',
          enBarra: true,
        },
        {
          to: `/panel/${slug}/fichaje`,
          clave: 'panel.fichaje',
          icono: 'fichaje',
          grupo: 'panel.grupoDiaADia',
          // Quien solo lleva la agenda tiene tres secciones: van las tres abajo.
          enBarra: !puedeConfigurar,
        },
        // El calendario ya no es una entrada aparte: es una pestaña de Agenda.
        ...(puedeConfigurar
          ? ([
              /* Lo que se repasa de vez en cuando, agrupado por lo que es y no
                 por cómo está guardado: el horario con sus cierres y sus
                 locales, la ficha con sus fotos y sus enlaces. Cada grupo
                 lleva sus partes en pestañas (PestanasSeccion). */
              {
                to: `/panel/${slug}/servicios`,
                clave: 'panel.servicios',
                icono: 'servicios',
                grupo: 'panel.grupoTuNegocio',
              },
              {
                to: `/panel/${slug}/equipo`,
                clave: 'panel.equipo',
                icono: 'equipo',
                grupo: 'panel.grupoTuNegocio',
              },
              {
                to: `/panel/${slug}/horario`,
                clave: 'panel.horarioYLocales',
                icono: 'horario',
                grupo: 'panel.grupoTuNegocio',
                tambien: [`/panel/${slug}/cierres`, `/panel/${slug}/locales`],
              },
              {
                to: `/panel/${slug}/negocio`,
                clave: 'panel.elNegocio',
                icono: 'negocio',
                grupo: 'panel.grupoTuNegocio',
                enBarra: true,
              },
              /* Cada una con su nombre y su hueco, para encontrarlas sin buscar:
                 lo que entra por las citas (Contabilidad), los enlaces que se
                 mandan a los clientes y lo que se paga a Veline (Suscripción).
                 Solo para quien administra. */
              {
                to: `/panel/${slug}/contabilidad`,
                clave: 'panel.contabilidad',
                icono: 'cobros',
                grupo: 'panel.grupoCuenta',
              },
              {
                to: `/panel/${slug}/enlaces`,
                clave: 'panel.enlaces',
                icono: 'enlaces',
                grupo: 'panel.grupoCuenta',
              },
              {
                to: `/panel/${slug}/facturacion`,
                clave: 'panel.facturacion',
                icono: 'cuenta',
                grupo: 'panel.grupoCuenta',
              },
              {
                to: `/panel/${slug}/actividad`,
                clave: 'panel.actividad',
                icono: 'actividad',
                grupo: 'panel.grupoCuenta',
              },
            ] satisfies Seccion[])
          : []),
      ]

  const negocioActual = businesses?.find((b) => b.slug === slug)

  // Orden de aparición, sin repetir: el primero que trae cada grupo lo coloca.
  const grupos = [...new Set(secciones.map((s) => s.grupo))]

  const enBarra = secciones.filter((s) => s.enBarra)
  const rutaDe = (to: string) => to.replace(`/panel/${slug}`, '').replace(/^\//, '')
  /* «Tu perfil» —nombre y contraseña— en el móvil solo tenía como puerta el
     círculo con la inicial de la cabecera, sin texto. Va también en «Más»,
     que es donde se busca. En el menú lateral no: allí ya está a la vista,
     con el nombre y el rol. */
  const enMas: Seccion[] = [
    ...secciones.filter((s) => !s.enBarra),
    {
      to: esPlataforma ? '/panel/admin/cuenta' : `/panel/${slug}/cuenta`,
      clave: 'panel.tuPerfil',
      icono: 'cuenta',
      grupo: 'panel.grupoCuenta',
    },
  ]
  const gruposMas = [...new Set(enMas.map((s) => s.grupo))]
  /* Dentro de una sección de «Más» la barra no marcaba nada, y no había
     forma de saber dónde estabas. Se ilumina «Más», como hace cualquier app
     con un botón de «más secciones». */
  const masActivo = enMas.some((s) => estaEn(s, location.pathname))
  // En la plataforma no hay ninguna cita que apuntar.
  const conBotonCentral = !esPlataforma

  const rutaPerfil = esPlataforma ? '/panel/admin/cuenta' : `/panel/${slug}/cuenta`

  const irA = (to: string) =>
    siDescarta(() => {
      /* Desde la ficha «Más», navegar SUSTITUYE la entrada del historial que
       abrió la ficha en vez de añadir otra encima: así «atrás» vuelve a la
       sección de antes, y no a la misma con la ficha cerrada. Desde el menú
       lateral no hay ficha abierta y se navega normal. */
      navigate(to, { replace: masAbierto })
      setMasAbierto(false)
    })

  const salir = () =>
    siDescarta(() => {
      setMasAbierto(false)
      // logout() ya lleva a /login con una carga limpia.
      void logout()
    })

  const mostrarSelector = esSuperadmin && !esPlataforma && businesses && businesses.length > 1
  const selectorNegocio = mostrarSelector && (
    <SelectorNegocio
      businesses={businesses}
      slug={slug}
      onCambiar={(nuevoSlug) => irA(`/panel/${nuevoSlug}`)}
    />
  )

  return (
    <LocalProvider slug={esPlataforma ? undefined : slug}>
      <div className="min-h-screen bg-canvas md:grid md:grid-cols-[248px_1fr]">
        {/* ── Menú lateral (escritorio) ──
          Se queda quieto mientras la página baja. Si la pantalla es baja se
          desplaza entero, cabecera y pie incluidos, en vez de dejar el menú
          encajonado entre los dos. */}
        <aside className="hidden border-r border-line bg-cream md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto">
          <div className="flex shrink-0 flex-col gap-3 px-4 pt-5 pb-4">
            <div className="flex items-center gap-2">
              <Logo size={19} />
              <span className="rounded-full bg-ink px-2 py-0.5 text-caption font-semibold tracking-wide text-cream uppercase">
                {t('panel.panel')}
              </span>
            </div>
            {/* Qué estás mirando, siempre a la vista: es lo que antes decía
              «Estás gestionando…» en una línea suelta sobre el contenido. */}
            {esPlataforma ? (
              <p className="text-meta font-semibold text-body-2">{t('panel.gestionPlataforma')}</p>
            ) : (
              <>
                {/* «||» y no «??»: sin selector vale false, no null, y con «??»
                    el nombre del negocio no salía nunca. */}
                {selectorNegocio || (
                  <p className="truncate text-meta font-semibold text-body-2">
                    {negocioActual?.name ?? ''}
                  </p>
                )}
                {/* Con varios locales, de cuál es lo que se ve. */}
                <SelectorLocal />
              </>
            )}
          </div>

          <nav className="flex-1 px-2 pb-4" aria-label={t('panel.secciones')}>
            {grupos.map((grupo) => (
              <div key={grupo} className="mb-1">
                <p className="px-3 pt-3 pb-1 text-caption font-bold tracking-[0.1em] text-subtle uppercase">
                  {t(grupo)}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {secciones
                    .filter((s) => s.grupo === grupo)
                    .map((s) => (
                      <li key={s.to}>
                        <ItemLateral seccion={s} />
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="flex shrink-0 flex-col gap-1 border-t border-line px-2 py-3">
            {esSuperadmin && (
              <button
                type="button"
                onClick={() =>
                  irA(esPlataforma ? `/panel/${businesses?.[0]?.slug ?? ''}` : '/panel/admin')
                }
                className={cx(
                  'flex min-h-11 items-center gap-3 rounded-xl px-3 text-body font-medium',
                  'text-body-2 transition-colors duration-200 hover:bg-canvas/60 hover:text-ink',
                )}
              >
                <Icono className="size-[19px] shrink-0 text-subtle">
                  {esPlataforma ? TRAZOS.agenda : TRAZOS.cobros}
                </Icono>
                <span className="truncate">
                  {esPlataforma ? t('panel.irANegocio') : t('panel.gestionPlataforma')}
                </span>
              </button>
            )}

            <NavLink
              to={rutaPerfil}
              onClick={(e) => {
                if (!hayCambios()) return
                e.preventDefault()
                siDescarta(() => navigate(rutaPerfil))
              }}
              className={({ isActive }) =>
                cx(
                  'flex min-h-11 items-center gap-2.5 rounded-xl px-2 text-meta',
                  'transition-colors duration-200',
                  isActive ? 'bg-ink text-cream' : 'text-body-2 hover:bg-canvas/60 hover:text-ink',
                )
              }
            >
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-caption font-bold text-white"
              >
                {user.name.trim().charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate">
                <span className="block truncate font-semibold">{user.name}</span>
                <span className="block truncate text-caption opacity-80">
                  {t(ROL_CLAVE[user.role])}
                </span>
              </span>
            </NavLink>

            {/* El idioma, junto a la cuenta: es una preferencia de quien mira,
              como su nombre y su rol, no una sección más del negocio. */}
            <div className="flex items-center justify-between gap-2 px-1 pt-1">
              <Button size="sm" variant="quiet" className="justify-start px-2" onClick={salir}>
                {t('panel.salir')}
              </Button>
              <SelectorIdioma />
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {/* ── Cabecera (solo móvil) ──
            Una sola línea: marca, dónde estás y tú. Todo lo demás vive en la
            barra de abajo, que está a un dedo. */}
          <header className="border-b border-line bg-cream md:hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <LogoMark size={22} />
              {esPlataforma ? (
                <span className="min-w-0 flex-1 truncate text-body font-semibold text-ink">
                  {t('panel.plataforma')}
                </span>
              ) : (
                <CentroCabeceraMovil nombre={negocioActual?.name ?? t('panel.panel')} />
              )}
              <NavLink
                to={rutaPerfil}
                onClick={(e) => {
                  if (!hayCambios()) return
                  e.preventDefault()
                  siDescarta(() => navigate(rutaPerfil))
                }}
                aria-label={t('panel.tuPerfil')}
                className={({ isActive }) =>
                  cx(
                    'inline-flex min-h-11 items-center rounded-full px-1',
                    isActive ? 'bg-ink' : 'hover:bg-canvas',
                  )
                }
              >
                <span
                  aria-hidden
                  className="grid size-8 place-items-center rounded-full bg-brand text-caption font-bold text-white"
                >
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
              </NavLink>
            </div>
          </header>

          {/* El hueco de abajo deja pasar la barra fija sin tapar la última fila.

            La key con la ruta monta un <main> nuevo en cada sección, y con él
            la animación vuelve a arrancar: sin ella el contenido se sustituye
            de golpe y cambiar de pestaña se siente como un parpadeo. */}
          <main
            key={location.pathname}
            className="section-enter mx-auto max-w-[1100px] px-4 py-6 pb-28 sm:px-6 md:py-8 md:pb-10"
          >
            <ContenidoPanel />
          </main>
        </div>

        <nav
          aria-label={t('panel.navegacion')}
          className={cx(
            'fixed inset-x-0 bottom-0 z-cabecera border-t border-line-strong bg-cream md:hidden',
            'pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_16px_rgba(46,33,25,.07)]',
          )}
        >
          <div
            className="mx-auto grid max-w-md items-center px-2 py-1"
            style={{
              gridTemplateColumns: `repeat(${enBarra.length + (conBotonCentral ? 2 : 1)}, 1fr)`,
            }}
          >
            {/* El botón de apuntar va en el centro de verdad, no al final: es
              donde lo pone cualquier app y donde llega el pulgar. */}
            {(conBotonCentral ? enBarra.slice(0, Math.ceil(enBarra.length / 2)) : enBarra).map(
              (s) => (
                <BotonBarra key={s.to} seccion={s} />
              ),
            )}

            {conBotonCentral && (
              <div className="flex justify-center">
                {/* Apuntar la cita del teléfono es lo que más se hace y estaba
                  a dos pantallas de distancia. La agenda lo recoge por la
                  URL, así que además es un enlace que se puede guardar. */}
                <button
                  type="button"
                  onClick={() => siDescarta(() => navigate(`/panel/${slug}?nueva=1`))}
                  aria-label={t('panel.apuntarCita')}
                  className={cx(
                    'grid size-14 place-items-center rounded-full bg-brand text-cream',
                    'shadow-[0_5px_16px_rgba(169,106,62,.42)] transition-colors duration-200',
                    'hover:bg-brand-dark active:scale-[.97] motion-reduce:transform-none',
                  )}
                >
                  <Icono className="size-6">
                    <path d="M12 5v14M5 12h14" />
                  </Icono>
                </button>
              </div>
            )}

            {conBotonCentral &&
              enBarra
                .slice(Math.ceil(enBarra.length / 2))
                .map((s) => <BotonBarra key={s.to} seccion={s} />)}

            <button
              type="button"
              onClick={() => setMasAbierto(true)}
              aria-haspopup="dialog"
              aria-expanded={masAbierto}
              className={cx(
                'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1',
                'text-caption font-semibold transition-colors duration-200',
                masActivo ? 'text-brand-text' : 'text-subtle',
              )}
            >
              <Icono>{TRAZOS.mas}</Icono>
              <span>{t('panel.mas')}</span>
            </button>
          </div>
        </nav>

        <DescartarCambios />

        {/* En el móvil, lo de la barra se pide en reposo y lo de «Más» al
            abrirla: con el dedo no hay «pasar por encima» que dé tiempo. */}
        {!esPlataforma && <PrecargaEnReposo rutas={enBarra.map((s) => rutaDe(s.to))} />}
        {!esPlataforma && masAbierto && (
          <PrecargaEnReposo ya rutas={enMas.map((s) => rutaDe(s.to))} />
        )}

        <Sheet
          open={masAbierto}
          onClose={() => setMasAbierto(false)}
          title={t('panel.masSecciones')}
        >
          <h2 className="mb-1 font-display text-subheading font-semibold text-ink">
            {t('panel.mas')}
          </h2>
          <p className="mb-4 text-meta text-muted">
            {esPlataforma
              ? t('panel.gestionPlataforma')
              : (negocioActual?.name ?? t('panel.tuNegocio'))}
          </p>

          {!esPlataforma && (
            <div className="mb-4 empty:hidden">
              <SelectorLocal />
            </div>
          )}

          {selectorNegocio && (
            <div className="mb-4 flex flex-col gap-1.5">
              <span className="text-meta font-semibold text-body-2">
                {t('panel.cambiarNegocio')}
              </span>
              {selectorNegocio}
            </div>
          )}

          {gruposMas.map((grupo) => (
            <div key={grupo} className="mb-2">
              <p className="px-1 pt-2 pb-1 text-caption font-bold tracking-[0.1em] text-subtle uppercase">
                {t(grupo)}
              </p>
              <ul className="-mx-1 flex flex-col">
                {enMas
                  .filter((s) => s.grupo === grupo)
                  .map((s) => {
                    const activo = location.pathname === s.to
                    return (
                      <li key={s.to}>
                        <button
                          type="button"
                          onClick={() => irA(s.to)}
                          className={cx(
                            'flex min-h-12 w-full items-center gap-3 rounded-xl px-3',
                            'text-ui transition-colors duration-200 hover:bg-canvas',
                            activo ? 'font-semibold text-ink' : 'text-body-2',
                          )}
                        >
                          <Icono
                            className={cx(
                              'size-[19px] shrink-0',
                              activo ? 'text-brand' : 'text-subtle',
                            )}
                          >
                            {TRAZOS[s.icono]}
                          </Icono>
                          <span className="flex-1 text-left">{t(s.clave)}</span>
                          <span aria-hidden className="text-subtle">
                            ›
                          </span>
                        </button>
                      </li>
                    )
                  })}
              </ul>
            </div>
          ))}

          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            {esSuperadmin && (
              <Button
                variant="secondary"
                block
                onClick={() =>
                  irA(esPlataforma ? `/panel/${businesses?.[0]?.slug ?? ''}` : '/panel/admin')
                }
              >
                {esPlataforma ? t('panel.irANegocio') : t('panel.gestionPlataforma')}
              </Button>
            )}
            <Button variant="quiet" block onClick={salir}>
              {t('panel.salir')}
            </Button>
            {/* En móvil el menú lateral no existe, así que el idioma vive aquí:
              es el único sitio de la app donde se puede cambiar sin salir. */}
            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <span className="text-meta font-semibold text-body-2">{t('comun.idioma')}</span>
              <SelectorIdioma />
            </div>
          </div>
        </Sheet>
      </div>
    </LocalProvider>
  )
}

/**
 * Una dirección del panel que no lleva a ninguna sección: un enlace mal
 * copiado o una sección que ya no existe. Antes caía en el 404 de la web
 * pública, con su cabecera y sin la barra del panel: para volver había que
 * saber la dirección de memoria.
 */
export function PanelNoExiste() {
  const { t } = useIdioma()
  return (
    <EmptyState
      title={t('panel.noExiste')}
      hint={t('panel.noExistePista')}
      action={<ButtonLink to="/panel">{t('panel.volverInicio')}</ButtonLink>}
    />
  )
}
