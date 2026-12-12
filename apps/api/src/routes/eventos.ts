import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import {
  DISPOSITIVOS_WEB,
  EVENTOS_WEB,
  ORIGENES_WEB,
  madridDateKey,
  type EventoWeb,
} from '@veline/shared'
import { prisma } from '../prisma.js'
import { canManagePlatform } from '../auth/permissions.js'
import { requireUser } from '../auth/sessions.js'

/**
 * El contador anónimo de visitas: qué pasos da la gente en la web.
 *
 * No se guarda la IP, ni el navegador, ni nada que identifique a una persona:
 * solo el paso, de dónde llegó y si era móvil u ordenador. Por eso no hace
 * falta cookie ni aviso. Los robots se descartan por su navegador declarado.
 */

const cuerpo = z.object({
  tipo: z.enum(EVENTOS_WEB),
  origen: z.enum(ORIGENES_WEB),
  dispositivo: z.enum(DISPOSITIVOS_WEB),
})

const ROBOT =
  /bot|crawl|spider|curl|wget|python|scan|facebookexternalhit|meta-external|go-http|headless|preview|monitor|uptime|java|okhttp|axios|httpclient|libwww/i

export async function eventosRoutes(app: FastifyInstance) {
  app.post('/api/eventos', async (req, reply) => {
    const parsed = cuerpo.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'Evento no válido' })
    if (ROBOT.test(String(req.headers['user-agent'] ?? ''))) return reply.code(204).send()
    await prisma.eventoWeb.create({ data: parsed.data })
    return reply.code(204).send()
  })

  /** Para la pantalla «Visitas» de la plataforma. Solo superadmin. */
  app.get('/api/admin/visitas', async (req, reply) => {
    const user = await requireUser(req, reply)
    if (!user) return
    if (!canManagePlatform(user)) return reply.code(403).send({ error: 'Solo superadmin' })

    const { dias } = z
      .object({ dias: z.coerce.number().int().min(1).max(90).default(14) })
      .parse(req.query)
    const desde = new Date(Date.now() - dias * 86_400_000)

    const filas = await prisma.eventoWeb.findMany({
      where: { createdAt: { gte: desde } },
      select: { createdAt: true, tipo: true, origen: true, dispositivo: true },
    })

    const porDia = new Map<string, Record<string, number>>()
    const totales: Record<string, number> = {}
    const portadaOrigen: Record<string, number> = {}
    const portadaDispositivo: Record<string, number> = {}
    for (const f of filas) {
      const dia = madridDateKey(f.createdAt)
      const fila = porDia.get(dia) ?? {}
      fila[f.tipo] = (fila[f.tipo] ?? 0) + 1
      porDia.set(dia, fila)
      totales[f.tipo] = (totales[f.tipo] ?? 0) + 1
      if ((f.tipo as EventoWeb) === 'portada') {
        portadaOrigen[f.origen] = (portadaOrigen[f.origen] ?? 0) + 1
        portadaDispositivo[f.dispositivo] = (portadaDispositivo[f.dispositivo] ?? 0) + 1
      }
    }

    return {
      dias,
      totales,
      porDia: [...porDia.entries()]
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([fecha, n]) => ({ fecha, n })),
      portadaOrigen,
      portadaDispositivo,
    }
  })
}
