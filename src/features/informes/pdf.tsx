import { Document, Font, Image, Page, pdf, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import {
  COLOR_RIESGO, ESTADO_ACCION, ESTADO_HALLAZGO, ESTADO_RIESGO, FUENTE_DATO, NIVEL_RIESGO, RESPUESTA,
  TIPO_EVIDENCIA, TRATAMIENTO, type NivelRiesgo,
} from '@/lib/labels'
import { nivelDesdePuntaje } from '@/lib/engine/riesgo'
import { fecha } from '@/lib/utils'
import type { Grafico } from './graficos'
import { fmt, nivelTexto, type Informe } from './modelo'
import {
  anexos, AVISO_AUTOMATICO, COLUMNAS_ACTIVOS, COLUMNAS_FIRMA, LINEA_FECHA, NOTA_ACTIVOS, AVISO_BORRADORES, AVISO_DEMO, datosGenerales, ESCALA_NIVELES, ESCALAS,
  etiquetaCobit, etiquetaControl, nombreMarco, NOTA_CONTROLES, NOTA_FIRMAS, parrafosMetodologia, periodo, secciones, TEXTO_FIRMAS, TITULO_FIRMAS,
} from './textos'
import { codigosCelda, CONTORNO_MATRIZ, fronteras, RAMPA_MATRIZ, RANGO_NIVEL } from '@/lib/matriz'

// Sin división de palabras con guion (el algoritmo por defecto es para inglés)
Font.registerHyphenationCallback((palabra) => [palabra])

const NAVY = '#0f1e3d'
const TXT = '#1e293b'
const SUAVE = '#64748b'
const LINEA = '#d5dae3'
const ANCHO_UTIL = 495 // A4 (595pt) - márgenes

const s = StyleSheet.create({
  page: { paddingTop: 64, paddingBottom: 56, paddingHorizontal: 50, fontFamily: 'Helvetica', fontSize: 9.5, color: TXT, lineHeight: 1.4 },
  header: { position: 'absolute', top: 24, left: 50, right: 50, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8, color: SUAVE, borderBottomWidth: 0.5, borderBottomColor: LINEA, paddingBottom: 6 },
  footer: { position: 'absolute', bottom: 24, left: 50, right: 50, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8, color: SUAVE, borderTopWidth: 0.5, borderTopColor: LINEA, paddingTop: 6 },
  marca: { position: 'absolute', top: 380, left: -40, width: 680, textAlign: 'center', fontSize: 64, fontFamily: 'Helvetica-Bold', color: '#dc3c3d', opacity: 0.08, transform: 'rotate(-35deg)' },
  h1: { fontSize: 14, fontFamily: 'Helvetica-Bold', color: NAVY, marginTop: 18, marginBottom: 8, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: NAVY },
  h2: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: NAVY, marginTop: 10, marginBottom: 5 },
  p: { marginBottom: 6, textAlign: 'justify' },
  nota: { fontSize: 8.5, color: SUAVE, marginBottom: 6 },
  aviso: { padding: 8, marginBottom: 8, borderLeftWidth: 3, fontSize: 8.5 },
  bold: { fontFamily: 'Helvetica-Bold' },
  tabla: { borderWidth: 0.5, borderColor: LINEA, marginBottom: 8 },
  fila: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: LINEA },
  th: { backgroundColor: '#eef1f6', fontFamily: 'Helvetica-Bold', fontSize: 8.5, padding: 4, color: NAVY },
  td: { padding: 4, fontSize: 8.5 },
  tarjeta: { borderWidth: 0.5, borderColor: LINEA, borderRadius: 3, padding: 8, marginBottom: 8 },
})

// ------------------------------------------------------------ piezas
function Tabla<T>({ cols, filas, clave }: {
  cols: { t: string; w: number; v: (x: T) => ReactNode }[]
  filas: T[]
  clave: (x: T, i: number) => string
}) {
  return (
    <View style={s.tabla}>
      <View style={[s.fila]} fixed>
        {cols.map((c) => <Text key={c.t} style={[s.th, { width: `${c.w}%` }]}>{c.t}</Text>)}
      </View>
      {filas.map((f, i) => (
        <View key={clave(f, i)} style={[s.fila, i === filas.length - 1 ? { borderBottomWidth: 0 } : {}]} wrap={false}>
          {cols.map((c) => {
            const v = c.v(f)
            return typeof v === 'string' || typeof v === 'number'
              ? <Text key={c.t} style={[s.td, { width: `${c.w}%` }]}>{v}</Text>
              : <View key={c.t} style={[s.td, { width: `${c.w}%` }]}>{v}</View>
          })}
        </View>
      ))}
    </View>
  )
}

function Nivel({ n }: { n: NivelRiesgo | null }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: n ? COLOR_RIESGO[n] : '#cbd5e1', marginRight: 4 }} />
      <Text style={{ fontSize: 8.5 }}>{nivelTexto(n)}</Text>
    </View>
  )
}

const Aviso = ({ color, children }: { color: string; children: ReactNode }) => (
  <View style={[s.aviso, { borderLeftColor: color, backgroundColor: color + '14' }]}><Text>{children}</Text></View>
)

const Parrafos = ({ texto }: { texto: string | null }) =>
  texto ? <>{texto.split(/\n+/).map((t, i) => <Text key={i} style={s.p}>{t}</Text>)}</> : <Text style={s.nota}>No registrado.</Text>

const Imagen = ({ g }: { g: Grafico }) => (
  <Image src={g.dataUrl} style={{ width: ANCHO_UTIL, height: (ANCHO_UTIL * g.alto) / g.ancho, marginBottom: 8 }} />
)

function Campo({ l, v }: { l: string; v: string | null }) {
  return (
    <View style={{ marginBottom: 4 }} wrap={false}>
      <Text style={[s.bold, { fontSize: 8.5, color: NAVY }]}>{l}</Text>
      <Text>{v || '—'}</Text>
    </View>
  )
}

/** Tabla de firmas: filas altas con espacio para firmar a mano. */
function TablaFirmas({ titulo, colCargo, filas }: { titulo: string; colCargo: string; filas: { nombre: string; cargo: string }[] }) {
  const W = COLUMNAS_FIRMA
  return (
    <View wrap={false} style={{ marginBottom: 14 }}>
      <Text style={s.h2}>{titulo}</Text>
      <View style={s.tabla}>
        <View style={s.fila}>
          {[['Nombre', W.nombre], [colCargo, W.cargo], ['Firma', W.firma], ['Fecha', W.fecha]].map(([t, w]) => (
            <Text key={t} style={[s.th, { width: `${w}%` }]}>{t}</Text>
          ))}
        </View>
        {filas.map((f, i) => (
          <View key={i} style={[s.fila, { height: 44 }, i === filas.length - 1 ? { borderBottomWidth: 0 } : {}]}>
            <Text style={[s.td, { width: `${W.nombre}%`, paddingTop: 16 }]}>{f.nombre}</Text>
            <Text style={[s.td, { width: `${W.cargo}%`, paddingTop: 16 }]}>{f.cargo}</Text>
            <View style={{ width: `${W.firma}%`, borderLeftWidth: 0.5, borderRightWidth: 0.5, borderColor: LINEA }} />
            <Text style={[s.td, { width: `${W.fecha}%`, paddingTop: 16, color: SUAVE }]}>{LINEA_FECHA}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const CeldaControl = ({ c }: { c: { codigo: string; titulo: string } | null }) =>
  c ? <><Text style={s.bold}>{c.codigo}</Text><Text style={{ fontSize: 7.5, color: SUAVE }}>{c.titulo}</Text></> : <Text>—</Text>

/** Matriz 5×5 con escala de un solo tono, contorno entre zonas de nivel y códigos de riesgo en cada celda. */
function Matriz({ m, codigos }: { m: number[][]; codigos: string[][][] }) {
  const celda = 66
  const alto = 46
  const linea = 1.6
  const fina = 0.5
  const tenue = '#d9c3c7'
  return (
    <View style={{ marginBottom: 10 }} wrap={false}>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ justifyContent: 'center', width: 14 }}>
          <Text style={{ fontSize: 7.5, color: SUAVE, transform: 'rotate(-90deg)', width: 70, marginLeft: -28, fontFamily: 'Helvetica-Bold' }}>PROBABILIDAD</Text>
        </View>
        <View>
          {[5, 4, 3, 2, 1].map((p) => (
            <View key={p} style={{ flexDirection: 'row' }}>
              <Text style={{ width: 70, fontSize: 7.5, color: SUAVE, paddingTop: 18, textAlign: 'right', paddingRight: 6 }}>{ESCALAS.probabilidad[p - 1].label} · {p}</Text>
              {[1, 2, 3, 4, 5].map((i) => {
                const nivel = nivelDesdePuntaje(p * i)
                const f = fronteras(p, i)
                const lista = codigos[p - 1][i - 1]
                const { visibles, resto } = codigosCelda(lista, 3)
                return (
                  <View key={i} style={{
                    width: celda, height: alto, backgroundColor: RAMPA_MATRIZ[nivel], padding: 2,
                    borderTopWidth: p === 5 ? fina : f.arriba ? linea : fina, borderTopColor: f.arriba ? CONTORNO_MATRIZ : tenue,
                    borderRightWidth: i === 5 ? fina : f.derecha ? linea : fina, borderRightColor: f.derecha ? CONTORNO_MATRIZ : tenue,
                    borderBottomWidth: p === 1 ? fina : 0, borderBottomColor: tenue,
                    borderLeftWidth: i === 1 ? fina : 0, borderLeftColor: tenue,
                  }}>
                    <Text style={{ fontSize: 6, color: '#475569' }}>{p * i}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', flexGrow: 1 }}>
                      {visibles.map((c) => (
                        <Text key={c} style={{ fontSize: 6.5, fontFamily: 'Helvetica-Bold', backgroundColor: '#ffffff', borderWidth: 0.4, borderColor: '#94a3b8', paddingHorizontal: 2, paddingVertical: 0.5, margin: 1 }}>{c}</Text>
                      ))}
                      {resto > 0 && <Text style={{ fontSize: 6.5, fontFamily: 'Helvetica-Bold', margin: 1 }}>+{resto}</Text>}
                    </View>
                  </View>
                )
              })}
            </View>
          ))}
          <View style={{ flexDirection: 'row', marginLeft: 70 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Text key={i} style={{ width: celda, fontSize: 7.5, color: SUAVE, textAlign: 'center', paddingTop: 3 }}>{i} · {ESCALAS.impacto[i - 1].label}</Text>
            ))}
          </View>
          <Text style={{ marginLeft: 70, fontSize: 7.5, color: SUAVE, textAlign: 'center', width: celda * 5, marginTop: 2, fontFamily: 'Helvetica-Bold' }}>IMPACTO</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10, marginLeft: 84, width: celda * 5, borderWidth: 0.8, borderColor: CONTORNO_MATRIZ }}>
        {ESCALA_NIVELES.map((e, idx) => (
          <View key={e.nivel} style={{ flex: 1, backgroundColor: RAMPA_MATRIZ[e.nivel], paddingVertical: 3, borderLeftWidth: idx ? linea : 0, borderLeftColor: CONTORNO_MATRIZ }}>
            <Text style={{ fontSize: 7.5, textAlign: 'center', fontFamily: 'Helvetica-Bold' }}>{NIVEL_RIESGO[e.nivel]}</Text>
            <Text style={{ fontSize: 7, textAlign: 'center' }}>{RANGO_NIVEL[e.nivel]}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontSize: 7, color: SUAVE, marginTop: 3, marginLeft: 84 }}>
        Cada celda muestra los códigos de los riesgos abiertos y, en la esquina, el puntaje P × I. Las líneas gruesas separan los niveles.{m.flat().some((n) => n > 3) ? ' "+n": riesgos adicionales en la celda.' : ''}
      </Text>
    </View>
  )
}

// ------------------------------------------------------------ documento
function InformePdf({ inf, graficos }: { inf: Informe; graficos: { cumplimiento: Grafico; riesgos: Grafico } }) {
  const m = inf.meta
  const S = Object.fromEntries(secciones(inf).map((x) => [x.id, x.titulo])) as Record<string, string>
  const A = anexos(inf)
  const c = inf.cumplimiento.conteo
  const Marca = () => (m.esDemo ? <Text style={s.marca} fixed>DEMOSTRACIÓN</Text> : null)
  const Marco = () => (
    <>
      <View style={s.header} fixed>
        <Text>AutoAudit 365 · Informe de auditoría {m.codigo}</Text>
        <Text>{m.empresa}</Text>
      </View>
      <View style={s.footer} fixed>
        <Text>{m.esDemo ? 'Documento de demostración — datos ficticios' : 'Documento confidencial'}</Text>
        <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
      </View>
      <Marca />
    </>
  )

  return (
    <Document title={`Informe ${m.codigo} — ${m.titulo}`} author={m.generadoPor} creator="AutoAudit 365" producer="AutoAudit 365" language="es">
      {/* ---------------- Portada */}
      <Page size="A4" style={[s.page, { paddingTop: 0, paddingHorizontal: 0 }]}>
        <View style={{ backgroundColor: NAVY, paddingHorizontal: 50, paddingTop: 70, paddingBottom: 40 }}>
          <Text style={{ color: '#93c5fd', fontSize: 10, letterSpacing: 2 }}>AUTOAUDIT 365</Text>
          <Text style={{ color: '#ffffff', fontSize: 26, fontFamily: 'Helvetica-Bold', marginTop: 18, lineHeight: 1.2 }}>Informe de auditoría de seguridad de la información</Text>
          <Text style={{ color: '#cbd5e1', fontSize: 13, marginTop: 10 }}>{m.titulo}</Text>
        </View>
        <View style={{ paddingHorizontal: 50, paddingTop: 30 }}>
          {m.esDemo && <Aviso color="#dc3c3d">{AVISO_DEMO}</Aviso>}
          {m.incluyeBorradores && <Aviso color="#fbb315">{AVISO_BORRADORES}</Aviso>}
          {[
            ['Organización', m.empresa], ['Tipo', m.tipoOrganizacion], ['Sede', m.sede ?? '—'], ['Código', m.codigo],
            ['Período', periodo(m.fechaInicio, m.fechaFin)], ['Auditor responsable', m.auditor ?? '—'],
            ['Marco de referencia', inf.metodologia], ['Fecha de emisión', fecha(m.fechaEmision)],
          ].map(([l, v]) => (
            <View key={l} style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: LINEA }}>
              <Text style={{ width: 140, color: SUAVE }}>{l}</Text><Text style={{ flex: 1, fontFamily: 'Helvetica-Bold' }}>{v}</Text>
            </View>
          ))}
          <View style={{ marginTop: 30, flexDirection: 'row' }}>
            <View style={{ flex: 1, padding: 12, backgroundColor: '#f1f5f9', marginRight: 8 }}>
              <Text style={{ color: SUAVE, fontSize: 8.5 }}>Cumplimiento general</Text>
              <Text style={{ fontSize: 22, fontFamily: 'Helvetica-Bold', color: NAVY }}>{fmt(inf.cumplimiento.pct)}</Text>
            </View>
            <View style={{ flex: 1, padding: 12, backgroundColor: '#f1f5f9', marginRight: 8 }}>
              <Text style={{ color: SUAVE, fontSize: 8.5 }}>Hallazgos</Text>
              <Text style={{ fontSize: 22, fontFamily: 'Helvetica-Bold', color: NAVY }}>{inf.hallazgos.length}</Text>
            </View>
            <View style={{ flex: 1, padding: 12, backgroundColor: '#f1f5f9' }}>
              <Text style={{ color: SUAVE, fontSize: 8.5 }}>Riesgos altos o críticos</Text>
              <Text style={{ fontSize: 22, fontFamily: 'Helvetica-Bold', color: NAVY }}>{inf.riesgosPorNivel.critico + inf.riesgosPorNivel.alto}</Text>
            </View>
          </View>
        </View>
        <Marca />
      </Page>

      {/* ---------------- Cuerpo */}
      <Page size="A4" style={s.page}>
        <Marco />
        <Text style={s.h1}>{S.datos}</Text>
        <Tabla cols={[{ t: 'Campo', w: 32, v: (x) => x[0] }, { t: 'Valor', w: 68, v: (x) => x[1] }]} filas={datosGenerales(inf)} clave={(x) => x[0]} />

        <Text style={s.h1} minPresenceAhead={60}>{S.objetivos}</Text>
        <Parrafos texto={inf.objetivos} />

        <Text style={s.h1} minPresenceAhead={60}>{S.alcance}</Text>
        <Parrafos texto={inf.alcance} />
        {inf.areas && <><Text style={s.h2}>Áreas evaluadas</Text><Parrafos texto={inf.areas} /></>}
        {inf.activos.length > 0 && (
          <>
            <Text style={s.h2} minPresenceAhead={60}>Activos en el alcance</Text>
            <Tabla cols={COLUMNAS_ACTIVOS} filas={inf.activos} clave={(x, i) => `${i}-${x.nombre}`} />
            {inf.activos.some((x) => !x.caracterizado) && <Text style={s.nota}>{NOTA_ACTIVOS}</Text>}
          </>
        )}

        <Text style={s.h1} minPresenceAhead={60}>{S.metodologia}</Text>
        {parrafosMetodologia(inf).map((t, i) => <Text key={i} style={s.p}>{t}</Text>)}
        <Text style={s.h2}>Escala de niveles de riesgo</Text>
        <Tabla cols={[{ t: 'Nivel', w: 30, v: (x) => <Nivel n={x.nivel} /> }, { t: 'Puntaje (P × I)', w: 70, v: (x) => x.rango }]} filas={ESCALA_NIVELES} clave={(x) => x.nivel} />
        <Text style={s.h2}>Origen de los datos</Text>
        <Text style={s.nota}>Cada respuesta y hallazgo indica el origen de la información:</Text>
        <Tabla cols={[{ t: 'Origen', w: 25, v: (x) => x.label }, { t: 'Significado', w: 75, v: (x) => x.ayuda }]}
          filas={Object.values(FUENTE_DATO)} clave={(x) => x.label} />

        <Text style={s.h1} minPresenceAhead={60}>{S.resumen}</Text>
        {inf.resumen.automatico && <Aviso color="#2563eb">{AVISO_AUTOMATICO}</Aviso>}
        <Parrafos texto={inf.resumen.texto} />

        <Text style={s.h1} minPresenceAhead={120} break>{S.checklist}</Text>
        <Text style={s.p}>
          Cumplimiento general: <Text style={s.bold}>{fmt(inf.cumplimiento.pct)}</Text>. Controles: {c.cumple} cumplen, {c.no_cumple} no cumplen,
          {' '}{c.en_proceso} en proceso, {c.no_aplica} no aplican y {c.sin_responder} sin evaluar.
        </Text>
        <Text style={s.h2}>Cumplimiento por categoría</Text>
        <Imagen g={graficos.cumplimiento} />
        <Tabla
          cols={[
            { t: 'Categoría', w: 40, v: (x) => x.categoria }, { t: 'Cumple', w: 11, v: (x) => String(x.cumple) },
            { t: 'No cumple', w: 12, v: (x) => String(x.no_cumple) }, { t: 'En proceso', w: 12, v: (x) => String(x.en_proceso) },
            { t: 'N/A', w: 10, v: (x) => String(x.no_aplica) }, { t: '%', w: 15, v: (x) => (x.pct === null ? 'Sin evaluar' : fmt(x.pct)) },
          ]}
          filas={inf.cumplimiento.porCategoria} clave={(x) => x.categoria} />

        <Text style={s.h1} minPresenceAhead={120} break>{S.hallazgos}</Text>
        {!inf.hallazgos.length && <Text style={s.nota}>No se registraron hallazgos{m.incluyeBorradores ? '' : ' validados'}.</Text>}
        {inf.hallazgos.map((h) => (
          <View key={h.codigo} style={s.tarjeta}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }} wrap={false}>
              <Text style={[s.bold, { fontSize: 10.5, color: NAVY, flex: 1 }]}>{h.codigo} · {h.titulo}</Text>
              <Nivel n={h.nivel} />
            </View>
            <Text style={s.nota}>
              Estado: {ESTADO_HALLAZGO[h.estado]} · Origen: {FUENTE_DATO[h.fuente_dato].label}
              {h.riesgo ? ` · Riesgo ${h.riesgo} (${h.puntaje})` : ''}
            </Text>
            {h.control && (
              <>
                <Campo l="Control ISO/IEC 27001:2022" v={etiquetaControl(h.control)} />
                <Campo l="Objetivo COBIT 2019 relacionado" v={etiquetaCobit(h.control.cobit)} />
              </>
            )}
            <Campo l="Condición" v={h.condicion} />
            <Campo l="Criterio" v={h.criterio} />
            <Campo l="Causa" v={h.causa} />
            <Campo l="Efecto" v={h.efecto} />
            <Campo l="Recomendación" v={h.recomendacion} />
            <Campo l="Responsable" v={h.responsable} />
            <Campo l="Evidencias" v={h.evidencias.join(', ') || 'Sin evidencias vinculadas'} />
          </View>
        ))}

        <Text style={s.h1} minPresenceAhead={200} break>{S.riesgos}</Text>
        <Text style={s.h2}>Matriz de riesgos (Probabilidad × Impacto)</Text>
        <Matriz m={inf.matriz} codigos={inf.matrizCodigos} />
        <Text style={s.h2}>Distribución por nivel (riesgos abiertos)</Text>
        <Imagen g={graficos.riesgos} />
        <Text style={s.h2}>Registro de riesgos</Text>
        {inf.riesgos.length ? (
          <Tabla
            cols={[
              { t: 'Código', w: 9, v: (x) => x.codigo },
              { t: 'Riesgo', w: 33, v: (x) => <><Text style={s.bold}>{x.titulo}</Text>{x.activo ? <Text style={{ color: SUAVE }}>Activo: {x.activo}</Text> : null}</> },
              { t: 'P × I', w: 9, v: (x) => `${x.probabilidad} × ${x.impacto} = ${x.puntaje}` },
              { t: 'Nivel', w: 12, v: (x) => <Nivel n={x.nivel} /> },
              { t: 'Tratamiento', w: 13, v: (x) => TRATAMIENTO[x.tratamiento] },
              { t: 'Estado', w: 13, v: (x) => ESTADO_RIESGO[x.estado] },
              { t: 'Hallazgo', w: 11, v: (x) => x.hallazgo ?? '—' },
            ]}
            filas={inf.riesgos} clave={(x) => x.codigo} />
        ) : <Text style={s.nota}>No se registraron riesgos.</Text>}

        <Text style={s.h1} minPresenceAhead={80}>{S.recomendaciones}</Text>
        {inf.recomendaciones.length ? (
          <Tabla
            cols={[
              { t: '#', w: 6, v: (x) => String(x.n) }, { t: 'Hallazgo', w: 11, v: (x) => x.hallazgo },
              { t: 'Prioridad', w: 13, v: (x) => <Nivel n={x.nivel} /> }, { t: 'Recomendación', w: 50, v: (x) => x.texto },
              { t: 'Responsable', w: 20, v: (x) => x.responsable ?? '—' },
            ]}
            filas={inf.recomendaciones} clave={(x) => String(x.n)} />
        ) : <Text style={s.nota}>No hay recomendaciones registradas en los hallazgos.</Text>}

        <Text style={s.h1} minPresenceAhead={80}>{S.plan}</Text>
        {inf.plan.length ? (
          <Tabla
            cols={[
              { t: 'Riesgo', w: 10, v: (x) => x.riesgo }, { t: 'Acción', w: 38, v: (x) => x.accion },
              { t: 'Responsable', w: 17, v: (x) => x.responsable ?? '—' }, { t: 'Fecha límite', w: 12, v: (x) => fecha(x.fecha_limite) },
              { t: 'Estado', w: 13, v: (x) => ESTADO_ACCION[x.estado] }, { t: 'Avance', w: 10, v: (x) => `${x.avance}%` },
            ]}
            filas={inf.plan} clave={(x, i) => `${x.riesgo}-${i}`} />
        ) : <Text style={s.nota}>No se registraron acciones de tratamiento.</Text>}

        {inf.campanas.length > 0 && (
          <>
            <Text style={s.h1} minPresenceAhead={80}>{S.concienciacion}</Text>
            <Tabla
              cols={[
                { t: 'Campaña', w: 30, v: (x) => x.nombre }, { t: 'Fecha', w: 12, v: (x) => fecha(x.fecha) },
                { t: 'Enviados', w: 11, v: (x) => String(x.enviados) },
                { t: 'Clics', w: 13, v: (x) => `${x.clics} (${x.enviados ? Math.round((x.clics / x.enviados) * 100) : 0}%)` },
                { t: 'Reportados', w: 14, v: (x) => String(x.reportados) }, { t: 'Origen', w: 20, v: (x) => FUENTE_DATO[x.fuente_dato].label },
              ]}
              filas={inf.campanas} clave={(x, i) => `${x.nombre}-${i}`} />
          </>
        )}

        <Text style={s.h1} minPresenceAhead={80}>{S.conclusiones}</Text>
        {inf.conclusiones.automatico && <Aviso color="#2563eb">{AVISO_AUTOMATICO}</Aviso>}
        <Parrafos texto={inf.conclusiones.texto} />
      </Page>

      {/* ---------------- Anexos */}
      {A.map((an) => (
        <Page key={an.id} size="A4" style={s.page}>
          <Marco />
          <Text style={s.h1}>{an.titulo}</Text>
          {an.id === 'checklist' && inf.anexoChecklist?.map((cat) => (
            <View key={cat.categoria}>
              <Text style={s.h2} minPresenceAhead={80}>{cat.categoria}</Text>
              <Tabla
                cols={[
                  { t: 'Control', w: 17, v: (x) => <CeldaControl c={x.control} /> }, { t: 'Pregunta', w: 35, v: (x) => x.texto },
                  { t: 'Respuesta', w: 11, v: (x) => (x.respuesta ? RESPUESTA[x.respuesta] : 'Sin evaluar') },
                  { t: 'Observación', w: 23, v: (x) => x.observacion ?? '' },
                  { t: 'Origen / evid.', w: 14, v: (x) => [x.fuente_dato ? FUENTE_DATO[x.fuente_dato].label : '', x.evidencias.join(', ')].filter(Boolean).join(' · ') || '—' },
                ]}
                filas={cat.preguntas} clave={(x, i) => `${i}-${x.texto}`} />
            </View>
          ))}
          {an.id === 'evidencias' && (inf.evidencias.length ? (
            <Tabla
              cols={[
                { t: 'Código', w: 9, v: (x) => x.codigo }, { t: 'Título', w: 27, v: (x) => x.titulo },
                { t: 'Tipo', w: 12, v: (x) => TIPO_EVIDENCIA[x.tipo] ?? x.tipo }, { t: 'Fecha', w: 11, v: (x) => fecha(x.fecha_obtencion) },
                { t: 'Origen', w: 12, v: (x) => FUENTE_DATO[x.fuente_dato].label },
                { t: 'Archivo', w: 15, v: (x) => x.archivo_nombre ?? 'Sin archivo' },
                { t: 'Vinculada a', w: 14, v: (x) => x.vinculos.join(', ') || '—' },
              ]}
              filas={inf.evidencias} clave={(x) => x.codigo} />
          ) : <Text style={s.nota}>No se registraron evidencias.</Text>)}
          {an.id === 'controles' && (
            <>
              <Text style={s.nota}>{NOTA_CONTROLES}</Text>
              <Tabla
                cols={[
                  { t: 'Código', w: 12, v: (x) => x.codigo }, { t: 'Marco', w: 20, v: (x) => nombreMarco(x.marco) },
                  { t: 'Descripción', w: 68, v: (x) => x.titulo },
                ]}
                filas={inf.controlesCitados} clave={(x) => `${x.marco}-${x.codigo}`} />
            </>
          )}
        </Page>
      ))}

      {/* ---------------- Firmas: última página del documento */}
      <Page size="A4" style={s.page}>
        <Marco />
        <Text style={s.h1}>{TITULO_FIRMAS}</Text>
        <Text style={s.p}>{TEXTO_FIRMAS}</Text>
        <TablaFirmas titulo="Equipo auditor" colCargo="Papel en la auditoría" filas={inf.firmas.auditores.map((x) => ({ nombre: x.nombre, cargo: x.papel }))} />
        <TablaFirmas titulo={`Personal de ${m.empresa || 'la organización'}`} colCargo="Cargo" filas={inf.firmas.empresa} />
        <Text style={s.nota}>{NOTA_FIRMAS}</Text>
      </Page>
    </Document>
  )
}

export async function generarPdf(inf: Informe, graficos: { cumplimiento: Grafico; riesgos: Grafico }) {
  return pdf(<InformePdf inf={inf} graficos={graficos} />).toBlob()
}
