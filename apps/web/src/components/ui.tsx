import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react'
import { Link } from 'react-router-dom'
import { MAX_POR_EXTRA } from '@veline/shared'
import { useIdioma } from '../i18n/idioma'

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' ')

/* ── Logo ───────────────────────────────────────────────────
 * Isotipo "puertas gemelas" (opción 2a del proyecto de marca):
 * dos hojas apenas entornadas hacia afuera = abrir el local.
 */
export function LogoMark({
  size = 22,
  variant = 'light',
}: {
  size?: number
  variant?: 'light' | 'dark'
}) {
  const left = variant === 'dark' ? '#D9A441' : '#A96A3E'
  const right = variant === 'dark' ? '#F2E7D6' : '#2E2119'
  return (
    <svg width={size * (60 / 56)} height={size} viewBox="0 0 60 56" aria-hidden="true">
      <rect x="6" y="6" width="18" height="44" rx="4" fill={left} transform="rotate(-9 15 28)" />
      <rect x="36" y="6" width="18" height="44" rx="4" fill={right} transform="rotate(9 45 28)" />
    </svg>
  )
}

export function Logo({
  variant = 'light',
  size = 22,
}: {
  variant?: 'light' | 'dark'
  size?: number
}) {
  const { t } = useIdioma()

  return (
    <Link
      to="/"
      className="-my-2 flex min-h-11 items-center gap-2.5"
      aria-label={t('comun.inicio')}
    >
      <LogoMark size={size} variant={variant} />
      <span
        className={cx(
          'font-display font-semibold tracking-[-0.01em]',
          variant === 'dark' ? 'text-ondark' : 'text-ink',
        )}
        style={{ fontSize: size }}
      >
        Veline
      </span>
    </Link>
  )
}

/* ── Botones ──────────────────────────────────────────────────
 *
 * La regla que arregla el problema real: **ningún control baja de 36 px de
 * alto, y los de página entera son de 44**. Antes las acciones del panel
 * («Editar», «Dar de baja», «Salir») eran texto subrayado de 12,5 px sin
 * padding: un blanco de unos 12 px de alto, imposible de acertar con el dedo.
 * Las guías de iOS y Android piden 44 px y 48 dp respectivamente.
 *
 * Radios: los botones son píldora y los campos 8 px. Así, de un vistazo, lo
 * redondo se pulsa y lo recto se escribe.
 */

type ButtonVariant =
  'primary' | 'secondary' | 'quiet' | 'accent' | 'danger' | 'dark' | 'destroy' | 'ghost-dark'
type ButtonSize = 'sm' | 'md' | 'lg'

const buttonBase =
  'relative inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold ' +
  'whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform] ' +
  'duration-200 active:scale-[.98] ' +
  'disabled:pointer-events-none disabled:opacity-45 ' +
  'motion-reduce:transform-none motion-reduce:transition-colors'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  // Borde de 1 px, no 1,5: la referencia usa filetes finos. El relleno al
  // pasar por encima da la respuesta, sin engordar el trazo.
  secondary: 'border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-cream',
  // Para acciones dentro de una fila. Sin borde en reposo para no ensuciar la
  // lista, pero con superficie al acercarse: la zona pulsable existe siempre.
  quiet: 'text-body-2 hover:bg-canvas hover:text-ink',
  accent: 'bg-accent text-ink hover:brightness-105',
  danger: 'text-brand-text hover:bg-brand/10',
  // Marrón oscuro, casi negro: para la llamada a la acción de cierre,
  // donde el marrón de marca (más claro) se pedía más serio.
  dark: 'bg-ink text-cream hover:bg-ink-2',
  /* Relleno rojo, solo para el botón que confirma algo que NO tiene vuelta
     atrás (borrar, anular, dar de baja). Usa el rojo de error del sistema:
     el marrón de «danger» se confundía con el de la marca, y lo irreversible
     tiene que distinguirse de un vistazo. */
  destroy: 'bg-danger text-white hover:brightness-90',
  // Contorno dorado sobre fondo marrón oscuro.
  'ghost-dark':
    'border border-accent/65 text-accent hover:border-accent hover:bg-accent hover:text-ink',
}

/* Alto mínimo garantizado + padding horizontal proporcionado.
   `lg` es la medida de las llamadas a la acción de la web pública. */
const buttonSizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-meta max-sm:min-h-11',
  md: 'min-h-11 px-5 text-body',
  lg: 'min-h-12 px-7 text-ui',
}

/* El leve levantamiento se reserva a las llamadas grandes de la web pública.
   En controles densos hace que la interfaz parezca inestable al recorrerla. */
const lift =
  'hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(169,106,62,.22)] active:translate-y-0'

const buttonClass = (variant: ButtonVariant, size: ButtonSize, block?: boolean) =>
  cx(
    buttonBase,
    buttonVariants[variant],
    buttonSizes[size],
    size === 'lg' && (variant === 'primary' || variant === 'accent') && lift,
    block && 'w-full',
  )

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  loading,
  className,
  children,
  ref,
  ...props
}: ComponentPropsWithoutRef<'button'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  /** Muestra un giro y bloquea el botón, para no enviar dos veces. */
  loading?: boolean
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <button
      /* «button» si no se dice otra cosa. El navegador pone «submit» por
         defecto, y un botón cualquiera —«+ Franja», el de la rueda— metido en
         un diálogo, que es un <form>, lo enviaba y lo cerraba. Quien quiera
         enviar lo dice con type="submit". */
      type="button"
      {...props}
      ref={ref}
      disabled={props.disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonClass(variant, size, block), className)}
    >
      {loading && (
        <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current" />
      )}
      {children}
    </button>
  )
}

/**
 * Botón que en realidad es un enlace.
 *
 * `to` para ir a otra pantalla de Veline y `href` para salir fuera — un
 * mailto, otra web. La diferencia importa: `Link` de React Router no sabe
 * abrir un `mailto:`, lo trata como una ruta interna y deja al usuario en una
 * página que no existe.
 */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  block,
  className,
  to,
  href,
  onClick,
  children,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  className?: string
  to?: string
  href?: string
  onClick?: () => void
  children: ReactNode
}) {
  const clase = cx(buttonClass(variant, size, block), className)

  if (href) {
    return (
      <a href={href} className={clase} onClick={onClick}>
        {children}
      </a>
    )
  }

  return (
    <Link to={to ?? '/'} className={clase} onClick={onClick}>
      {children}
    </Link>
  )
}

/**
 * Botón circular de solo icono. 40 px, como pide la referencia. Exige
 * `label`: un botón sin texto no dice nada a un lector de pantalla.
 */
export function IconButton({
  label,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'button'> & { label: string }) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full text-body-2',
        'transition-colors duration-200 hover:bg-canvas hover:text-ink',
        'disabled:pointer-events-none disabled:opacity-45',
        className,
      )}
    >
      {children}
    </button>
  )
}

/**
 * Acción destructiva con confirmación en el sitio. Sustituye a `confirm()`,
 * que corta el hilo de lo que estabas haciendo con un diálogo del navegador
 * imposible de vestir y que en móvil tapa la pantalla entera.
 *
 * El botón se convierte en la pregunta y la respuesta, sin mover nada de
 * sitio. Se sale con Escape o tocando fuera de la acción, y si no cabe en la
 * fila baja a la siguiente línea en vez de salirse por el borde.
 */
export function ConfirmAction({
  label,
  question,
  confirmLabel,
  onConfirm,
  loading,
  size = 'sm',
  disabled,
}: {
  label: string
  question?: string
  confirmLabel?: string
  onConfirm: () => void
  loading?: boolean
  size?: ButtonSize
  disabled?: boolean
}) {
  const { t } = useIdioma()
  const [armado, setArmado] = useState(false)
  const accion = useRef<HTMLSpanElement>(null)

  /* Tocar fuera cancela. Con onBlur no basta: en iOS, tocar una zona que no
     es un control no le quita el foco a nadie, y la pregunta se quedaba
     armada hasta pulsar «No». */
  useEffect(() => {
    if (!armado) return
    const fuera = (e: PointerEvent) => {
      if (!accion.current?.contains(e.target as Node)) setArmado(false)
    }
    document.addEventListener('pointerdown', fuera, true)
    return () => document.removeEventListener('pointerdown', fuera, true)
  }, [armado])
  const pregunta = question ?? t('comun.seguro')
  const siLabel = confirmLabel ?? t('comun.si')

  if (!armado) {
    return (
      <Button size={size} variant="danger" disabled={disabled} onClick={() => setArmado(true)}>
        {label}
      </Button>
    )
  }

  return (
    <span
      ref={accion}
      className="inline-flex flex-wrap items-center gap-1"
      onKeyDown={(e) => e.key === 'Escape' && setArmado(false)}
    >
      <span className="pl-1 text-meta text-muted">{pregunta}</span>
      <Button
        size={size}
        variant="danger"
        loading={loading}
        onClick={() => {
          setArmado(false)
          onConfirm()
        }}
      >
        {siLabel}
      </Button>
      {/* El foco cae en «No»: la acción destructiva no queda a un Intro de
          distancia. Quien la quiera, un Tab o un toque. */}
      <Button size={size} variant="quiet" autoFocus onClick={() => setArmado(false)}>
        {t('comun.no')}
      </Button>
    </span>
  )
}

/**
 * Lleva a la vista un formulario que se acaba de abrir.
 *
 * En el panel varios formularios aparecen arriba de la página (crear una
 * cuenta desde la lista de negocios, editar un local, apuntar una cita),
 * pero el botón que los abre está más abajo. En un móvil, con la página
 * bajada, pulsar no parecía hacer nada: el formulario salía fuera de la
 * pantalla. Si ya se ve, no se mueve nada.
 */
export function useALaVista<T extends HTMLElement>(abierto: unknown) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!abierto || !el) return
    const { top } = el.getBoundingClientRect()
    if (top >= 0 && top < window.innerHeight * 0.5) return
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' })
  }, [abierto])
  return ref
}

/**
 * Guardar a mano del pulgar en el móvil.
 *
 * El botón de guardar vive en la cabecera de la página, y en un formulario
 * largo —el horario de la semana, la ficha del negocio— hay que volver a
 * subir para pulsarlo después de tocar el domingo o el código postal. Con
 * cambios pendientes, esta barra se queda fija justo encima de la barra de
 * secciones. En pantalla grande no hace falta: la cabecera se ve.
 */
export function BarraGuardar({ visible, children }: { visible: boolean; children: ReactNode }) {
  if (!visible) return null
  return (
    <div className="fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-cabecera border-t border-line bg-cream/95 px-4 py-2.5 shadow-[0_-2px_12px_rgba(46,33,25,.06)] backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">{children}</div>
    </div>
  )
}

/* ── Campos ───────────────────────────────────────────────────
 * 44 px de alto y radio de 8 px. El borde se marca al enfocar, además del
 * anillo del navegador: en un formulario largo hay que ver dónde estás sin
 * tener que buscarlo.
 */

const fieldBase =
  'w-full rounded-lg border border-line bg-surface px-3.5 text-body text-ink ' +
  'placeholder:text-subtle transition-colors duration-200 ' +
  'hover:border-line-strong focus:border-brand focus:outline-none ' +
  'disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted'

export function Input({
  className,
  invalid,
  ref,
  ...props
}: ComponentPropsWithoutRef<'input'> & { invalid?: boolean; ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      {...props}
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cx(fieldBase, 'h-11', invalid && 'border-danger', className)}
    />
  )
}

/**
 * Un campo de contraseña con un botón para verla mientras se escribe.
 *
 * Al cambiarla, o al escribirla dos veces para confirmarla, no hay forma de
 * saber si se ha tecleado bien hasta que el formulario la rechaza —o peor,
 * hasta que no se puede entrar la próxima vez—. El ojo no sustituye la
 * validación, pero evita la mitad de esos casos: el que se equivocó pudo
 * haberlo visto antes de enviar.
 */
export function PasswordInput({
  className,
  invalid,
  ...props
}: ComponentPropsWithoutRef<'input'> & { invalid?: boolean }) {
  const { t } = useIdioma()
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        aria-invalid={invalid || undefined}
        className={cx(fieldBase, 'h-11 pr-11', invalid && 'border-danger', className)}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('comun.ocultarContrasena') : t('comun.verContrasena')}
        aria-pressed={visible}
        // tabIndex normal: es un control más del formulario, no un adorno.
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-subtle transition-colors duration-200 hover:text-ink"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-[19px]"
        >
          {visible ? (
            <>
              <path d="M3 3l18 18" />
              <path d="M10.6 10.6a3 3 0 0 0 4.24 4.24" />
              <path d="M9.9 4.24A11 11 0 0 1 12 4c6.5 0 10 7 10 7a13.2 13.2 0 0 1-2.16 3.19M6.6 6.6C4.3 8.1 2 12 2 12s3.5 7 10 7c1.06 0 2.06-.19 3-.51" />
            </>
          ) : (
            <>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  )
}

export function Textarea({
  className,
  invalid,
  ...props
}: ComponentPropsWithoutRef<'textarea'> & { invalid?: boolean }) {
  return (
    <textarea
      {...props}
      aria-invalid={invalid || undefined}
      className={cx(fieldBase, 'min-h-24 py-3', invalid && 'border-danger', className)}
    />
  )
}

export function Select({ className, children, ...props }: ComponentPropsWithoutRef<'select'>) {
  return (
    <select {...props} className={cx(fieldBase, 'h-11 cursor-pointer pr-9', className)}>
      {children}
    </select>
  )
}

/**
 * Cuántas veces se añade algo: − 0 +.
 *
 * Es un contador y no una casilla porque hay extras que se venden por unidad
 * —un arreglo de uña, una copa— y con una casilla quien necesita tres no tiene
 * cómo pedirlos: lo pone en las notas, o lo dice al llegar, y ninguna de las
 * dos cosas está en la cuenta ni en la agenda.
 *
 * Lo usan la pantalla del cliente y el formulario del mostrador, y tienen que
 * contar igual: si el negocio apunta tres y el cliente pide tres, la cita
 * tiene que salir por lo mismo.
 */
export function Contador({
  cantidad,
  nombre,
  onCambiar,
  compacto,
}: {
  cantidad: number
  /** Para el lector de pantalla: «Añadir uno de Arreglo de uña». */
  nombre: string
  onCambiar: (n: number) => void
  /** Más pequeño, para formularios apretados como el del mostrador. */
  compacto?: boolean
}) {
  const { t } = useIdioma()
  const boton = cx(
    'grid place-items-center rounded-lg border border-line-strong bg-surface leading-none text-ink',
    'transition-colors duration-200 hover:border-brand disabled:text-disabled',
    'disabled:hover:border-line-strong',
    compacto ? 'size-9 text-body' : 'size-10 text-subheading',
  )

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        className={boton}
        disabled={cantidad === 0}
        aria-label={t('extras.quitarUno', { nombre })}
        onClick={() => onCambiar(cantidad - 1)}
      >
        −
      </button>
      {/* El número es la respuesta a los botones de al lado: un lector de
          pantalla lo canta al cambiar en vez de dejar a ciegas a quien no lo ve. */}
      <span
        aria-live="polite"
        className={cx('text-center font-semibold tabular-nums', compacto ? 'w-7' : 'w-8 text-body')}
      >
        {cantidad}
      </span>
      <button
        type="button"
        className={boton}
        disabled={cantidad >= MAX_POR_EXTRA}
        aria-label={t('extras.anadirUno', { nombre })}
        onClick={() => onCambiar(cantidad + 1)}
      >
        +
      </button>
    </div>
  )
}

/**
 * Etiqueta + campo + pista o error. Une la etiqueta al control por `htmlFor`,
 * que es lo que permite pulsar el texto para enfocar y lo que lee un lector
 * de pantalla.
 */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-meta font-semibold text-body-2">
        {label}
        {required && <span className="text-brand-text"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="text-meta font-semibold text-danger">{error}</p>
      ) : hint ? (
        <p className="text-meta text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

/**
 * Barra de «volver» de las pantallas de reserva.
 *
 * Existe porque la misma migaja estaba copiada en tres páginas, y en las tres
 * el enlace atrás era el carácter «‹» suelto: un blanco de 4 px de ancho.
 * Aquí es un círculo de 40 px con el nombre al lado, que también se puede
 * pulsar.
 */
export function BackBar({ to, children }: { to: string; children: ReactNode }) {
  const { t } = useIdioma()

  return (
    <div className="border-b border-line">
      <div className="mx-auto flex max-w-[1440px] items-center gap-1 px-4 py-2.5 sm:px-6 lg:px-16">
        <Link
          to={to}
          aria-label={t('comun.volver')}
          className={cx(
            'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
            'text-subheading leading-none text-body-2 transition-colors duration-200',
            'hover:bg-canvas hover:text-ink',
          )}
        >
          <span aria-hidden>‹</span>
        </Link>
        <Link
          to={to}
          className="min-w-0 truncate rounded-lg px-1 py-2 text-body font-medium text-body hover:text-brand"
        >
          {children}
        </Link>
      </div>
    </div>
  )
}

/* ── Contenedores ───────────────────────────────────────────── */

export function Card({
  className,
  padded,
  children,
}: {
  className?: string
  /** Relleno estándar de tarjeta. Sin esto hay que recordarlo en cada uso. */
  padded?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cx('rounded-xl border border-line bg-surface', padded && 'p-5 sm:p-6', className)}
    >
      {children}
    </div>
  )
}

/** Cabecera de pantalla del panel: título, explicación y acciones a la derecha. */
export function PageHeader({
  title,
  hint,
  actions,
}: {
  title: string
  hint?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-heading-sm font-semibold text-ink">{title}</h1>
        {hint && <p className="mt-1 text-body text-muted">{hint}</p>}
      </div>
      {actions && (
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  )
}

/* ── Etiquetas y filtros ────────────────────────────────────── */

type BadgeTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'off'

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'border-line bg-canvas text-body-2',
  brand: 'border-brand bg-brand text-white',
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warn: 'border-amber-200 bg-amber-50 text-amber-800',
  off: 'border-rose-200 bg-rose-50 text-rose-800',
}

/** Etiqueta de estado. No se pulsa: para eso está FilterChip. */
export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  className?: string
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5',
        'text-caption font-semibold whitespace-nowrap',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Chip({ children, active }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex min-h-9 max-sm:min-h-11 items-center rounded-full border px-4 text-meta font-semibold whitespace-nowrap',
        active
          ? 'border-brand bg-brand text-white'
          : 'border-line-strong bg-surface text-body-2 hover:border-brand hover:text-brand',
      )}
    >
      {children}
    </span>
  )
}

/** Filtro pulsable. Píldora de 36 px: se puede acertar con el pulgar. */
export function FilterChip({
  active,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'button'> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...props}
      className={cx(
        'inline-flex min-h-9 max-sm:min-h-11 items-center rounded-full border px-4 text-meta font-semibold',
        'whitespace-nowrap transition-colors duration-200',
        active
          ? 'border-ink bg-ink text-cream'
          : 'border-line-strong bg-surface text-body-2 hover:border-brand hover:text-brand',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Placeholder({ label, className }: { label: string; className?: string }) {
  return <div className={cx('ph rounded-xl', className)}>{label}</div>
}

export function Eyebrow({
  children,
  tone = 'brand',
}: {
  children: ReactNode
  tone?: 'brand' | 'accent'
}) {
  return (
    <p
      className={cx(
        'mb-4 text-meta font-semibold tracking-[0.06em] uppercase',
        tone === 'accent' ? 'text-accent' : 'text-subtle',
      )}
    >
      {children}
    </p>
  )
}

/**
 * La nota del negocio. Sin reseñas NO se enseña «0,0 ★»: un negocio recién
 * entrado no es un negocio malo, y esa cifra lo hunde al lado de los demás.
 * Se dice lo que es — que acaba de llegar.
 */
export function Stars({ rating, count }: { rating: number; count?: number }) {
  const { t, locale } = useIdioma()
  if (!count) return <span className="text-subtle">{t('comun.nuevoEnVeline')}</span>
  return (
    <span className="text-subtle">
      {rating.toLocaleString(locale, { minimumFractionDigits: 1 })} ★ ({count})
    </span>
  )
}

/* ── Estados ────────────────────────────────────────────────── */

export function Spinner({ label }: { label?: string }) {
  const { t } = useIdioma()
  const texto = label ?? t('comun.cargando')
  return (
    <div className="flex items-center gap-3 py-10 text-body text-muted">
      <span className="size-4 animate-spin rounded-full border-2 border-line border-t-brand" />
      {texto}
    </div>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-brand/40 bg-brand/8 px-4 py-3 text-body text-body-2"
    >
      {children}
    </div>
  )
}

/** Confirmación de que algo salió bien. Desaparece sola en quien la use. */
export function SuccessNote({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-body text-emerald-900"
    >
      {children}
    </div>
  )
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed border-ph-border bg-ph-bg/40 px-6 py-12 text-center">
      <p className="font-display text-subheading text-ink">{title}</p>
      {hint && <p className="mx-auto mt-2 max-w-md text-body text-muted">{hint}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

/** Bloque de carga con la forma del contenido, en vez de un giro en el vacío. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-lg bg-line/60', className)} />
}

/**
 * Ficha que sube desde abajo en el móvil y se centra en pantalla grande.
 *
 * Existe porque en una fila estrecha no caben cuatro acciones con sitio para
 * el dedo: en el panel llegaron a quedar a 4 px unas de otras, con «Vino» y
 * «No vino» —que significan lo contrario— pegadas. Sacarlas a una ficha les
 * da alto y separación de verdad, y permite poner lo irreversible aparte.
 *
 * Se cierra de todas las formas que alguien espera en un móvil, porque antes
 * no se cerraba de ninguna: tocar fuera no hacía nada, no había botón, el asa
 * no se arrastraba y la tecla Escape no existe en un teléfono. La única
 * salida era elegir una opción. Ahora: botón de cerrar, tocar el fondo,
 * arrastrar hacia abajo, el botón «atrás» del móvil y Escape.
 *
 * Al abrirse manda el foco dentro y al cerrarse lo devuelve donde estaba: si
 * no, quien navega con teclado se queda detrás de la ficha, pulsando cosas
 * que no ve.
 *
 * Se pinta en <body> y no donde se declara: un antecesor con transform o
 * backdrop-filter —la cabecera pública lleva desenfoque— convierte el
 * `position: fixed` en relativo a él, y la ficha acabaría encajada dentro.
 */
/* Capas abiertas, de abajo arriba. Con una ficha encima de otra —una
   confirmación sobre la ficha de una cita— solo la de arriba debe atender a
   Escape, al «atrás» y al tabulador: si no, una pulsación cerraba las dos. */
const capas: symbol[] = []
const esLaDeArriba = (id: symbol) => capas[capas.length - 1] === id

/* Las entradas que las fichas han metido en el historial, en orden, y las de
   fichas ya cerradas que aún hay que quitar.

   Cerrar dos fichas a la vez —confirmar una cancelación cierra la
   confirmación y la ficha de la cita— hacía que cada una mirase el historial
   antes de que el «atrás» de la otra hubiera ocurrido (es asíncrono): la de
   debajo creía que no estaba arriba y dejaba su entrada colgando, y luego
   había que pulsar «atrás» una vez de más para salir. Ahora los cierres del
   mismo momento se juntan y se retrocede una sola vez, las entradas que
   hagan falta. */
const entradas: string[] = []
const porQuitar = new Set<string>()
let quitarProgramado = false

function quitarEntradasCerradas() {
  quitarProgramado = false
  // Si la de arriba ya no es nuestra, se navegó desde la ficha (o se
  // sustituyó su entrada): retroceder desharía esa navegación. Se olvidan.
  if (window.history.state?.velineFicha !== entradas[entradas.length - 1]) {
    for (const m of porQuitar) entradas.splice(entradas.indexOf(m), 1)
    porQuitar.clear()
    return
  }
  let cuantas = 0
  while (entradas.length && porQuitar.has(entradas[entradas.length - 1]!)) {
    porQuitar.delete(entradas.pop()!)
    cuantas++
  }
  if (cuantas > 0) window.history.go(-cuantas)
}

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Sheet({
  open,
  onClose,
  title,
  children,
  focoInicial,
  rol = 'dialog',
  historial = true,
  lado = 'abajo',
  completa = false,
  puedeCerrar,
}: {
  open: boolean
  onClose: () => void
  title: string
  /**
   * Se consulta ANTES de cerrar (X, fondo, Esc, arrastre, «atrás»). Si devuelve
   * false, la ficha no se mueve: el padre se encarga de preguntar («¿Descartar
   * los cambios?») y de llamar a onClose cuando toque. Antes la ficha se
   * animaba fuera de pantalla y luego avisaba al padre; si el padre no
   * cerraba, se quedaba montada, invisible y con el velo puesto: la interfaz
   * entera bloqueada.
   */
  puedeCerrar?: () => boolean
  children: ReactNode
  /** Dónde empieza el foco. Sin esto, en la ficha entera. Una confirmación lo
      pone en «Cancelar»: así un Intro de más no borra nada. */
  focoInicial?: { current: HTMLElement | null }
  /** alertdialog para las confirmaciones: el lector de pantalla lo anuncia
      como algo que hay que contestar, no como una ficha más. */
  rol?: 'dialog' | 'alertdialog'
  /** Si «atrás» la cierra. Se apaga en la pregunta de descartar cambios: esa
      se contesta justo antes de navegar, y su entrada en el historial se
      quedaría colgando entre la página vieja y la nueva. */
  historial?: boolean
  /**
   * `abajo`: la ficha de siempre (abajo en el móvil, centrada en grande).
   * `derecha`: panel lateral para ver un registro sin perder la lista; en el
   * móvil ocupa la pantalla entera.
   */
  lado?: 'abajo' | 'derecha'
  /** En el móvil, a pantalla completa: para los asistentes, que no caben en
      una ficha a media altura con el teclado abierto. */
  completa?: boolean
}) {
  const { t } = useIdioma()
  const ladoRef = useRef(lado)
  ladoRef.current = lado
  const caja = useRef<HTMLDivElement>(null)
  const fondo = useRef<HTMLDivElement>(null)
  const devolverFoco = useRef<HTMLElement | null>(null)
  const cerrando = useRef(false)

  /* onClose suele ser una flecha escrita en línea, así que cambia en cada
     render del padre. Con ella en las dependencias, los efectos de abajo se
     deshacían y rehacían en cada render: robaban el foco y, ahora que la ficha
     toca el historial, meterían y sacarían entradas sin parar. */
  const alCerrar = useRef(onClose)
  const puedeCerrarRef = useRef(puedeCerrar)
  useEffect(() => {
    alCerrar.current = onClose
    puedeCerrarRef.current = puedeCerrar
  })

  /** Cierra acompañando el gesto: la ficha baja por donde subió. */
  const cerrar = useCallback(() => {
    if (cerrando.current) return
    if (puedeCerrarRef.current && !puedeCerrarRef.current()) return
    const el = caja.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      alCerrar.current()
      return
    }
    cerrando.current = true
    el.style.transition = 'transform 200ms cubic-bezier(.4,0,1,1)'
    el.style.transform = ladoRef.current === 'derecha' ? 'translateX(100%)' : 'translateY(100%)'
    if (fondo.current) {
      fondo.current.style.transition = 'opacity 200ms ease-in'
      fondo.current.style.opacity = '0'
    }
    window.setTimeout(() => alCerrar.current(), 190)
  }, [])

  useEffect(() => {
    if (!open) return
    cerrando.current = false
    devolverFoco.current = document.activeElement as HTMLElement | null
    const yo = Symbol('capa')
    capas.push(yo)
    ;(focoInicial?.current ?? caja.current)?.focus()

    // Con la ficha abierta, el fondo no debe desplazarse por debajo.
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const alPulsarTecla = (e: KeyboardEvent) => {
      if (!esLaDeArriba(yo)) return
      if (e.key === 'Escape') {
        cerrar()
        return
      }
      /* El tabulador da la vuelta dentro de la ficha. Sin esto, con el
         teclado se acababa pulsando cosas de la página de detrás, que el velo
         tapa pero no desactiva. */
      if (e.key === 'Tab' && caja.current) {
        const dentro = [...caja.current.querySelectorAll<HTMLElement>(ENFOCABLES)].filter(
          (el) => el.offsetParent !== null,
        )
        if (dentro.length === 0) {
          e.preventDefault()
          return
        }
        const primero = dentro[0]!
        const ultimo = dentro[dentro.length - 1]!
        const activo = document.activeElement
        if (e.shiftKey && (activo === primero || activo === caja.current)) {
          e.preventDefault()
          ultimo.focus()
        } else if (!e.shiftKey && activo === ultimo) {
          e.preventDefault()
          primero.focus()
        }
      }
    }
    document.addEventListener('keydown', alPulsarTecla)

    /* El botón «atrás» del móvil cierra la ficha en vez de sacarte de la
       página: es lo que hace cualquier app, y quien lo pulsa espera quedarse
       donde estaba. Para eso la ficha abre una entrada en el historial con la
       misma dirección, y «atrás» la consume. Se copia el estado que ya había
       para que el enrutador no pierda la cuenta de sus entradas. */
    const marca = `ficha-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    let cerradaConAtras = false
    const alVolverAtras = () => {
      /* Con dos fichas abiertas, «atrás» quita la entrada de la de arriba y
         deja a la vista la de debajo: esa sigue siendo la entrada actual y no
         se toca. Solo se cierra la ficha cuya entrada ya no está. */
      if (window.history.state?.velineFicha === marca) return
      /* El navegador ya ha quitado la entrada. Si el padre no deja cerrar
         (cambios sin guardar), se vuelve a poner y se queda como estaba. */
      if (puedeCerrarRef.current && !puedeCerrarRef.current()) {
        window.history.pushState({ ...window.history.state, velineFicha: marca }, '')
        return
      }
      cerradaConAtras = true
      // El navegador ya la ha quitado: deja de contarse como nuestra.
      const i = entradas.indexOf(marca)
      if (i >= 0) entradas.splice(i, 1)
      alCerrar.current()
    }
    /* Un instante después y no ya: en desarrollo, React monta, desmonta y
       vuelve a montar cada efecto. El «atrás» del desmontaje llega tarde —es
       asíncrono— y caería después de la segunda entrada, cerrando la ficha
       nada más abrirse. Con la espera, ese primer montaje no llega a tocar el
       historial. */
    let metida = false
    const meter = window.setTimeout(() => {
      if (!historial) return
      window.history.pushState({ ...window.history.state, velineFicha: marca }, '')
      entradas.push(marca)
      metida = true
      window.addEventListener('popstate', alVolverAtras)
    }, 0)

    return () => {
      capas.splice(capas.indexOf(yo), 1)
      document.removeEventListener('keydown', alPulsarTecla)
      window.clearTimeout(meter)
      window.removeEventListener('popstate', alVolverAtras)
      document.body.style.overflow = overflow
      /* Cerrada de cualquier otra forma, su entrada sigue en el historial: se
         quita, o habría que pulsar «atrás» dos veces para salir de la página.
         Se apunta y se quita un instante después, junto con las de las fichas
         que se cierren en este mismo momento (ver quitarEntradasCerradas). */
      if (metida && !cerradaConAtras && entradas.includes(marca)) {
        porQuitar.add(marca)
        if (!quitarProgramado) {
          quitarProgramado = true
          window.setTimeout(quitarEntradasCerradas, 0)
        }
      }
      devolverFoco.current?.focus?.()
    }
    // focoInicial es un ref y historial no cambia en vida de la ficha.
  }, [open, cerrar])

  /* Arrastrar hacia abajo para cerrar: el asa lo promete. Con eventos táctiles
     y no de puntero porque el contenido de la ficha también se desplaza, y un
     arrastre de puntero se cancela en cuanto el navegador decide que el gesto
     es un desplazamiento. Solo arrastra si la ficha está arriba del todo: si
     no, el gesto es para leer lo de abajo. */
  useEffect(() => {
    const el = caja.current
    // Arrastrar hacia abajo solo tiene sentido en la ficha que sube desde abajo.
    if (!open || !el || lado === 'derecha') return

    let inicioY = 0
    let inicioT = 0
    let dy = 0
    let posible = false
    let arrastrando = false

    const alTocar = (e: TouchEvent) => {
      /* Lo que se desplaza por su cuenta (la rueda de la duración) se queda
         con el gesto: si no, arrastrarla hacia abajo cerraba la ficha. */
      const propio = (e.target as Element | null)?.closest('[data-gesto-propio]')
      posible = el.scrollTop <= 0 && !propio
      arrastrando = false
      inicioY = e.touches[0]!.clientY
      inicioT = performance.now()
      dy = 0
    }

    const alMover = (e: TouchEvent) => {
      if (!posible) return
      dy = e.touches[0]!.clientY - inicioY
      if (!arrastrando) {
        // Hacia arriba es desplazar el contenido; unos píxeles hacia abajo son
        // el temblor de un toque, no un arrastre.
        if (dy < 0) {
          posible = false
          return
        }
        if (dy < 8) return
        arrastrando = true
        el.style.transition = 'none'
        if (fondo.current) fondo.current.style.transition = 'none'
      }
      e.preventDefault()
      const y = Math.max(0, dy)
      el.style.transform = `translateY(${y}px)`
      if (fondo.current) {
        fondo.current.style.opacity = String(1 - Math.min(1, y / el.offsetHeight))
      }
    }

    const alSoltar = () => {
      if (!arrastrando) return
      arrastrando = false
      posible = false
      const velocidad = dy / Math.max(1, performance.now() - inicioT)
      // Se cierra si se ha bajado un cuarto de la ficha, o con un tirón rápido.
      if (dy > el.offsetHeight * 0.25 || (velocidad > 0.5 && dy > 40)) {
        cerrar()
        return
      }
      el.style.transition = 'transform 200ms cubic-bezier(.22,1,.36,1)'
      el.style.transform = ''
      if (fondo.current) {
        fondo.current.style.transition = 'opacity 200ms ease-out'
        fondo.current.style.opacity = ''
      }
    }

    el.addEventListener('touchstart', alTocar, { passive: true })
    el.addEventListener('touchmove', alMover, { passive: false })
    el.addEventListener('touchend', alSoltar)
    el.addEventListener('touchcancel', alSoltar)
    return () => {
      el.removeEventListener('touchstart', alTocar)
      el.removeEventListener('touchmove', alMover)
      el.removeEventListener('touchend', alSoltar)
      el.removeEventListener('touchcancel', alSoltar)
    }
  }, [open, cerrar, lado])

  if (!open) return null

  return createPortal(
    <div
      className={cx(
        'fixed inset-0 z-capa flex',
        lado === 'derecha'
          ? 'items-stretch justify-end'
          : 'items-end justify-center sm:items-center',
      )}
      role="presentation"
    >
      {/* El fondo oscuro cierra al tocarlo. Antes el aviso estaba en el
          contenedor y comprobaba que el toque cayera en él, pero lo que recibe
          el toque es esta capa, que va encima: tocar fuera no hacía nada.
          touch-none: en iOS, arrastrar sobre el fondo desplazaba la página de
          debajo aunque estuviera bloqueada. */}
      <div
        ref={fondo}
        aria-hidden
        onClick={cerrar}
        className="absolute inset-0 touch-none bg-ink/45 motion-safe:animate-[veline-fade_180ms_ease-out]"
      />
      <div
        ref={caja}
        role={rol}
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx(
          'relative w-full bg-surface shadow-overlay outline-none',
          'overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]',
          lado === 'derecha'
            ? cx(
                'h-[100dvh] sm:max-w-[480px] sm:rounded-l-2xl sm:px-6 sm:pb-6',
                'motion-safe:animate-[veline-lateral_240ms_cubic-bezier(.22,1,.36,1)]',
              )
            : cx(
                'max-w-lg rounded-t-2xl sm:mx-4 sm:max-h-[88dvh] sm:rounded-2xl sm:px-6 sm:pb-6',
                completa
                  ? 'max-h-[88dvh] max-sm:h-[100dvh] max-sm:max-h-none max-sm:rounded-none'
                  : 'max-h-[88dvh]',
                'motion-safe:animate-[veline-sheet_220ms_cubic-bezier(.22,1,.36,1)]',
              ),
        )}
      >
        {/* Cabecera pegada arriba: el asa, que ahora sí se arrastra, y un
            botón de cerrar a la vista. Sin él, en el móvil —donde no hay
            tecla Escape— la única salida era tocar una de las opciones. */}
        <div className="sticky top-0 z-elevado -mx-5 flex h-12 items-center justify-center bg-surface sm:-mx-6">
          {lado === 'abajo' && !completa && (
            <span aria-hidden className="h-1 w-10 rounded-full bg-line-strong sm:hidden" />
          )}
          <button
            type="button"
            onClick={cerrar}
            aria-label={t('comun.cerrar')}
            className="absolute top-0.5 right-1.5 grid size-11 place-items-center rounded-full text-subheading leading-none text-muted transition-colors duration-200 hover:bg-canvas hover:text-ink"
          >
            <span aria-hidden>×</span>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
