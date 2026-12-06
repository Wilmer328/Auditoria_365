// Prueba de integración de seguridad (RLS) contra Supabase local.
// Ejecutar con: node tests/rls.test.mjs   (requiere `npx supabase start`)
import { createClient } from '@supabase/supabase-js';

const URL = 'http://127.0.0.1:54321';
const KEY = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'; // clave pública local
let fallos = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✔' : '✘'} ${msg}`); if (!cond) fallos++; };

async function login(email, pass) {
  const c = createClient(URL, KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: pass });
  if (error) throw new Error(`${email}: ${error.message}`);
  return c;
}

const anon = createClient(URL, KEY, { auth: { persistSession: false } });
const admin = await login('admin@autoaudit.local', 'Admin12345');
const auditor = await login('auditor@autoaudit.local', 'Auditor12345');
const consulta = await login('consulta@autoaudit.local', 'Consulta12345');

// Anónimo
const a1 = await anon.from('auditorias').select('id');
ok((a1.data ?? []).length === 0, 'Anónimo no ve auditorías');

// Datos demo
const { data: auds } = await admin.from('auditorias').select('id, codigo, es_demo');
ok(auds.length === 1 && auds[0].es_demo, `Admin ve la auditoría demo (${auds[0]?.codigo})`);
const aud = auds[0].id;

const { data: cump } = await admin.from('v_cumplimiento_auditoria').select('*').eq('auditoria_id', aud).single();
ok(cump.evaluadas === 5 && cump.cumple === 3 && Number(cump.pct) === 60, `Cumplimiento 3/5 = ${cump.pct}%`);

const { data: hall } = await admin.from('hallazgos').select('codigo, estado, origen').order('numero');
ok(hall.length === 2, `Motor generó 2 hallazgos (${hall.map(h => h.codigo + ':' + h.estado).join(', ')})`);
const { data: rs } = await admin.from('riesgos').select('codigo, puntaje, nivel, estado').order('numero');
ok(rs[0].puntaje === 12 && rs[0].nivel === 'alto', `Riesgo cuentas compartidas P4×I3 = ${rs[0].puntaje} (${rs[0].nivel})`);

// Consulta: puede leer, no puede escribir
const c1 = await consulta.from('auditorias').select('id');
ok(c1.data.length === 1, 'Consulta ve la auditoría donde es miembro');
const c2 = await consulta.from('activos').insert({ auditoria_id: aud, tipo: 'otro', nombre: 'X' });
ok(!!c2.error, 'Consulta NO puede crear activos');
const c3 = await consulta.from('auditorias').insert({ empresa_id: (await admin.from('empresas').select('id').single()).data.id, titulo: 'X' });
ok(!!c3.error, 'Consulta NO puede crear auditorías');
const c4 = await consulta.from('perfiles').update({ rol: 'admin' }).eq('id', '00000000-0000-4000-a000-000000000003');
ok(!!c4.error, 'Consulta NO puede auto-asignarse rol admin');

// Auditor: edita su auditoría, motor de sugerencias, historial
const { data: preg } = await auditor.from('preguntas').select('id').eq('auditoria_id', aud).ilike('texto', '%pruebas periódicas de restauración%').single();
const inicio = new Date(Date.now() - 250).toISOString()
const u1 = await auditor.from('preguntas').update({ respuesta: 'no_cumple', observacion: 'Prueba' }).eq('id', preg.id).select();
ok(!u1.error && u1.data.length === 1, 'Auditor responde una pregunta');
const { data: sug } = await auditor.from('hallazgos').select('codigo, estado').eq('pregunta_id', preg.id);
ok(sug.length === 1 && sug[0].estado === 'borrador', `"No cumple" crea hallazgo borrador ${sug[0]?.codigo}`);
await auditor.from('preguntas').update({ respuesta: 'cumple' }).eq('id', preg.id);
const { data: sug2 } = await auditor.from('hallazgos').select('id').eq('pregunta_id', preg.id);
ok(sug2.length === 0, 'Cambiar a "Cumple" elimina el borrador no validado');
const { data: hist } = await auditor.from('respuestas_historial').select('valor_anterior, valor_nuevo, usuario_id').eq('pregunta_id', preg.id).gte('fecha', inicio);
ok(hist.length === 2 && hist[0].usuario_id === '00000000-0000-4000-a000-000000000002', 'Historial registra 2 cambios con el usuario');
await auditor.from('preguntas').update({ respuesta: null, observacion: null }).eq('id', preg.id);

// Auditor crea su propia auditoría (queda como líder); consulta no la ve
const emp = (await auditor.from('empresas').select('id').single()).data.id;
const n1 = await auditor.from('auditorias').insert({ empresa_id: emp, titulo: 'Auditoría privada de prueba' }).select().single();
ok(!n1.error, `Auditor crea auditoría ${n1.data?.codigo}`);
const c5 = await consulta.from('auditorias').select('id').eq('id', n1.data.id);
ok(c5.data.length === 0, 'Consulta NO ve auditorías ajenas');
const d1 = await auditor.from('auditorias').delete().eq('id', n1.data.id).select();
ok(d1.data.length === 0, 'Auditor NO puede borrar auditorías');
const d2 = await admin.from('auditorias').delete().eq('id', n1.data.id).select();
ok(d2.data.length === 1, 'Admin sí puede borrar auditorías');

// Bitácora
const { data: bit } = await consulta.from('bitacora').select('id').limit(1);
ok(bit.length === 1, 'Bitácora visible para miembros');
const b2 = await admin.from('bitacora').delete().gt('id', 0).select();
ok((b2.data ?? []).length === 0, 'Nadie puede borrar la bitácora (ni admin)');

// Storage
const path = `${aud}/prueba.txt`;
const s1 = await consulta.storage.from('evidencias').upload(path, new Blob(['x'], { type: 'text/plain' }));
ok(!!s1.error, 'Consulta NO puede subir archivos');
const s2 = await auditor.storage.from('evidencias').upload(path, new Blob(['x'], { type: 'text/plain' }), { upsert: true });
ok(!s2.error, 'Auditor sube archivo de evidencia');
const s3 = await consulta.storage.from('evidencias').createSignedUrl(path, 60);
ok(!s3.error, 'Consulta obtiene URL firmada para ver el archivo');
await auditor.storage.from('evidencias').remove([path]);

// Plantillas base protegidas (también por API directa)
const { data: base } = await admin.from('plantillas').select('id, nombre').eq('codigo', 'pyme').single();
const pl1 = await admin.from('plantillas').update({ nombre: 'Cambio indebido' }).eq('id', base.id).select();
ok(!!pl1.error && /no se pueden modificar/.test(pl1.error.message), 'Ni el admin puede modificar una plantilla base');
const pl2 = await auditor.from('plantilla_preguntas').delete().eq('plantilla_id', base.id).select();
ok(!!pl2.error, 'Nadie puede borrar preguntas de una plantilla base');
const pl3 = await consulta.rpc('duplicar_plantilla', { p_origen: base.id, p_nombre: 'Copia de consulta' });
ok(!!pl3.error, 'Consulta NO puede duplicar plantillas');
const pl4 = await auditor.rpc('duplicar_plantilla', { p_origen: base.id, p_nombre: `Copia RLS ${Date.now()}` });
const { count: nCopia } = await auditor.from('plantilla_preguntas').select('id', { count: 'exact', head: true }).eq('plantilla_id', pl4.data);
ok(!pl4.error && nCopia === 22, `Auditor duplica la plantilla Pyme (${nCopia} preguntas)`);
const pl5 = await auditor.from('plantillas').delete().eq('id', pl4.data).select();
ok(pl5.data?.length === 1, 'Auditor puede borrar su copia');

// Carga de la auditoría de demostración (botón de admin en producción)
const dm1 = await auditor.rpc('crear_auditoria_demo', {});
ok(!!dm1.error, 'Auditor NO puede cargar la demostración');
const dm2 = await admin.rpc('crear_auditoria_demo', {});
const { count: nPreg } = await admin.from('preguntas').select('id', { count: 'exact', head: true }).eq('auditoria_id', dm2.data);
const { data: dmAud } = await admin.from('auditorias').select('es_demo').eq('id', dm2.data).single();
ok(!dm2.error && dmAud?.es_demo && nPreg === 33, `Admin carga la demostración (${nPreg} preguntas, marcada como demo)`);
await admin.from('auditorias').delete().eq('id', dm2.data);

console.log(fallos ? `\n${fallos} prueba(s) fallaron` : '\nTodas las pruebas pasaron');
process.exit(fallos ? 1 : 0);
