import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fromDateKey, formatLongDate } from '@veline/shared'
import { api } from '../../lib/api'
import { Card, EmptyState, ErrorNote, PageHeader, Skeleton } from '../../components/ui'
import { Segmentado } from '../../components/Segmentado'
import { useIdioma, type Clave } from '../../i18n/idioma'

/**
 * Los pasos que da la gente en la web, contados sin saber quién es cada una:
 * cuántas abren la portada, cuántas llegan a «Cómo funciona», cuántas pulsan
 * el botón y cuántas terminan el alta. Sirve para ver en qué punto se queda
 * la gente. Solo la plataforma lo ve.
 */

const RECORRIDO = [
  'portada',
  'como_funciona',
  'boton_prueba',
  'alta_vista',
  'alta_donde',
  'alta_cuenta',
  'alta_resumen',
  'alta_enviada',
] as const

const OTRAS = ['precios_vista', 'buscar_vista'] as const
const ORIGENES = ['instagram', 'facebook', 'google', 'directo', 'otro'] as const
const DISPOSITIVOS = ['movil', 'ordenador'] as const
const PERIODOS = [7, 14, 30] as const

export function PanelVisitas() {
  const { t, idioma } = useIdioma()
  const [dias, setDias] = useState<(typeof PERIODOS)[number]>(14)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'visitas', dias],
    queryFn: () => api.adminVisitas(dias),
  })

  const portada = data?.totales.portada ?? 0
  const pct = (n: number) => (portada ? Math.round((n / portada) * 100) : 0)
  const numero = (n: number | undefined) =>
    (n ?? 0).toLocaleString(idioma === 'en' ? 'en-GB' : 'es-ES')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('panel.visitas')} hint={t('vis.pista')} />

      <Segmentado
        label={t('vis.periodo')}
        tamano="sm"
        className="sm:max-w-sm"
        opciones={PERIODOS.map((p) => ({
          id: String(p),
          label: t(`vis.dias${p}` as Clave),
        }))}
        valor={String(dias)}
        onCambiar={(v) => setDias(Number(v) as (typeof PERIODOS)[number])}
      />

      {isLoading ? (
        <Card className="flex flex-col gap-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </Card>
      ) : isError || !data ? (
        <ErrorNote>{t('vis.noCarga')}</ErrorNote>
      ) : portada === 0 && Object.keys(data.totales).length === 0 ? (
        <EmptyState title={t('vis.sinDatos')} />
      ) : (
        <>
          <Card padded className="flex flex-col gap-4">
            <div>
              <h2 className="text-ui font-semibold text-ink">{t('vis.recorrido')}</h2>
              <p className="text-meta text-muted">{t('vis.recorridoPista')}</p>
            </div>
            <ul className="flex flex-col gap-3">
              {RECORRIDO.map((paso) => {
                const n = data.totales[paso] ?? 0
                return (
                  <li key={paso} className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="text-body font-semibold break-words text-ink">
                        {t(`vis.p_${paso}` as Clave)}
                      </span>
                      <span className="text-body tabular-nums text-ink">
                        <strong className="font-semibold">{numero(n)}</strong>
                        {paso !== 'portada' && (
                          <span className="text-muted">
                            {' · '}
                            {t('vis.deLaPortada', { pct: pct(n) })}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-canvas" aria-hidden>
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${Math.min(100, pct(n))}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
            <ul className="flex flex-col gap-1 border-t border-line pt-3">
              <li className="text-meta font-semibold text-muted">{t('vis.otras')}</li>
              {OTRAS.map((p) => (
                <li key={p} className="flex justify-between gap-4 text-body text-ink">
                  <span>{t(`vis.p_${p}` as Clave)}</span>
                  <span className="font-semibold tabular-nums">{numero(data.totales[p])}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-6 sm:grid-cols-2">
            <Card padded className="flex flex-col gap-3">
              <h2 className="text-ui font-semibold text-ink">{t('vis.llegan')}</h2>
              <ul className="flex flex-col gap-1.5">
                {ORIGENES.map((o) => (
                  <li key={o} className="flex justify-between gap-4 text-body text-ink">
                    <span>{t(`vis.o_${o}` as Clave)}</span>
                    <span className="font-semibold tabular-nums">
                      {numero(data.portadaOrigen[o])}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card padded className="flex flex-col gap-3">
              <h2 className="text-ui font-semibold text-ink">{t('vis.dispositivos')}</h2>
              <ul className="flex flex-col gap-1.5">
                {DISPOSITIVOS.map((d) => (
                  <li key={d} className="flex justify-between gap-4 text-body text-ink">
                    <span>{t(`vis.d_${d}` as Clave)}</span>
                    <span className="font-semibold tabular-nums">
                      {numero(data.portadaDispositivo[d])}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <h2 className="px-4 pt-4 text-ui font-semibold text-ink sm:px-5">{t('vis.porDia')}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-body">
                <thead>
                  <tr className="border-b border-line text-meta text-muted">
                    <th className="px-4 py-2 font-semibold sm:px-5">{t('vis.colDia')}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t('vis.colPortada')}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t('vis.colBoton')}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t('vis.colAlta')}</th>
                    <th className="px-4 py-2 text-right font-semibold sm:px-5">
                      {t('vis.colTerminan')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.porDia.map((d) => (
                    <tr key={d.fecha} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-2 text-ink capitalize sm:px-5">
                        {formatLongDate(fromDateKey(d.fecha), idioma)}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{numero(d.n.portada)}</td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {numero(d.n.boton_prueba)}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">
                        {numero(d.n.alta_vista)}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums sm:px-5">
                        {numero(d.n.alta_enviada)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
