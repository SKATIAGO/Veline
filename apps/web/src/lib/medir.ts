import { type DispositivoWeb, type EventoWeb, type OrigenWeb } from '@veline/shared'

/**
 * El contador anónimo de visitas: anota que se ha dado un paso (abrir la
 * portada, pulsar el botón, entrar al alta...).
 *
 * No manda nada que identifique a nadie: ni cookie, ni IP guardada, ni un
 * identificador propio. Solo el paso, de dónde se llegó y si es móvil. Cada
 * paso se anota una vez por pestaña, para que recargar o volver atrás no lo
 * cuente dos veces; la marca vive solo en esa pestaña y no se envía.
 *
 * Nunca debe estorbar: si falla, no pasa nada.
 */

const origen = (): OrigenWeb => {
  const ref = document.referrer
  if (!ref) return 'directo'
  let host = ''
  try {
    host = new URL(ref).hostname
  } catch {
    return 'otro'
  }
  if (host === location.hostname || host.endsWith(`.${location.hostname}`)) return 'directo'
  if (/(^|\.)instagram\.com$/.test(host)) return 'instagram'
  if (/(^|\.)(facebook|fb)\.com$/.test(host)) return 'facebook'
  if (/(^|\.)google\./.test(host)) return 'google'
  return 'otro'
}

const dispositivo = (): DispositivoWeb =>
  window.matchMedia('(max-width: 767px)').matches ? 'movil' : 'ordenador'

/** De dónde llegó la visita: se fija en la primera pantalla y se recuerda en la pestaña. */
const CLAVE_ORIGEN = 'veline:med-origen'
const origenDeLaVisita = (): OrigenWeb => {
  try {
    const guardado = sessionStorage.getItem(CLAVE_ORIGEN)
    if (guardado) return guardado as OrigenWeb
    const nuevo = origen()
    sessionStorage.setItem(CLAVE_ORIGEN, nuevo)
    return nuevo
  } catch {
    return origen()
  }
}

export function medir(tipo: EventoWeb) {
  try {
    const marca = `veline:med-${tipo}`
    if (sessionStorage.getItem(marca)) return
    sessionStorage.setItem(marca, '1')
  } catch {
    /* Sin almacenamiento se anota igual: mejor repetir que perderlo. */
  }
  try {
    void fetch('/api/eventos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo, origen: origenDeLaVisita(), dispositivo: dispositivo() }),
      keepalive: true,
    }).catch(() => {})
  } catch {
    /* igual */
  }
}
