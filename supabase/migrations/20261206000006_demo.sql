-- =============================================================================
-- AutoAudit 365 · Migración 6: Auditoría de demostración (Empire Electronics)
--
-- Crea una auditoría marcada es_demo = true. Solo usa los hechos informados por
-- el equipo auditor; todo lo demás queda sin responder o "pendiente".
--   * fuente 'reportado'     → información proporcionada por la empresa, sin evidencia verificada.
--   * fuente 'demostracion'  → datos ficticios para mostrar el funcionamiento (p. ej. phishing).
-- Puede ejecutarla un administrador desde la app o el seed local.
-- =============================================================================

create or replace function public.crear_auditoria_demo(p_propietario uuid default null)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_owner     uuid := coalesce(auth.uid(), p_propietario);
  v_empresa   uuid;
  v_planta    uuid;
  v_aud       uuid;
  v_plantilla uuid;
  v_preg      uuid;
  v_hall      uuid;
  v_riesgo    uuid;
  v_evid      uuid;
begin
  if auth.uid() is not null and not public.es_admin() then
    raise exception 'Solo un administrador puede cargar los datos de demostración';
  end if;
  if v_owner is null then
    raise exception 'Se requiere un usuario propietario';
  end if;

  insert into public.empresas (nombre, sector, notas, creado_por)
  values ('Empire Electronics', 'Manufactura de componentes electrónicos',
          'Empresa seleccionada para el proyecto académico de Auditoría Informática (CEUTEC Honduras).', v_owner)
  on conflict (nombre) do update set nombre = excluded.nombre
  returning id into v_empresa;

  insert into public.plantas (empresa_id, nombre, ubicacion, notas)
  values (v_empresa, 'Planta de producción', null, 'Ubicación exacta por confirmar.')
  on conflict (empresa_id, nombre) do update set nombre = excluded.nombre
  returning id into v_planta;

  insert into public.auditorias
    (empresa_id, planta_id, titulo, areas, objetivos, alcance, metodologia,
     auditor_responsable, personal_auditado, fecha_inicio, estado, es_demo, creado_por)
  values
    (v_empresa, v_planta,
     'Auditoría de seguridad informática · Planta de producción',
     'Infraestructura tecnológica, control de accesos, respaldos, soporte técnico y seguridad de red',
     E'1. Evaluar los controles de seguridad de la información aplicados en la planta.\n'
     '2. Identificar y clasificar los riesgos tecnológicos que afectan la operación.\n'
     '3. Emitir recomendaciones alineadas con ISO/IEC 27001:2022 y COBIT 2019.',
     'Una planta de producción de Empire Electronics: servidor local, aproximadamente 150 computadoras, '
     'impresoras, red local, firewall y solución antimalware.',
     'ISO/IEC 27001:2022 (Anexo A) como marco principal, complementada con COBIT 2019 '
     '(APO12, APO13, DSS02, DSS04, DSS05, BAI09). Técnicas: entrevistas, observación, revisión documental y checklist.',
     'Equipo auditor CEUTEC',
     'Hiran (gerente), Ana (coordinadora), ingeniero de redes',
     current_date, 'en_proceso', true, v_owner)
  returning id into v_aud;

  -- Activos (información reportada)
  insert into public.activos
    (auditoria_id, tipo, nombre, descripcion, cantidad, funcion, caracterizado, fuente_dato, creado_por)
  values
    (v_aud, 'servidor', 'Servidor local', 'Servidor ubicado en la planta.', 1,
     'Pendiente de caracterización', false, 'reportado', v_owner),
    (v_aud, 'computadora', 'Computadoras de la planta', 'Incluye equipos de líneas de producción y administrativos.', 150,
     null, false, 'reportado', v_owner),
    (v_aud, 'impresora', 'Impresoras', 'Cantidad y modelos por inventariar.', null,
     null, false, 'reportado', v_owner),
    (v_aud, 'red', 'Red local (LAN)', 'Topología y segmentación por documentar.', null,
     null, false, 'reportado', v_owner),
    (v_aud, 'seguridad', 'Firewall perimetral', 'Marca, modelo y reglas por verificar.', null,
     'Protección perimetral de la red', false, 'reportado', v_owner),
    (v_aud, 'seguridad', 'CrowdStrike (antimalware)', 'Cobertura sobre el total de equipos por verificar en consola.', null,
     'Protección antimalware de endpoints', false, 'reportado', v_owner);

  -- Checklist a partir de la plantilla base
  select id into v_plantilla from public.plantillas where nombre = 'ISO 27001:2022 · Planta de producción';
  insert into public.preguntas
    (auditoria_id, categoria_id, control_id, texto, guia, orden, hallazgo_titulo,
     recomendacion, amenaza, vulnerabilidad, prob_sugerida, imp_sugerido)
  select v_aud, pp.categoria_id, pp.control_id, pp.texto, pp.guia, pp.orden, pp.hallazgo_titulo,
         pp.recomendacion, pp.amenaza, pp.vulnerabilidad, pp.prob_sugerida, pp.imp_sugerido
  from public.plantilla_preguntas pp
  where pp.plantilla_id = v_plantilla;

  -- Respuestas basadas únicamente en lo reportado
  update public.preguntas set respuesta = 'no_cumple', fuente_dato = 'reportado', respondido_por = v_owner,
    observacion = 'Se identificó el uso de cuentas compartidas de Windows en equipos de las líneas de producción.'
  where auditoria_id = v_aud and texto like '¿Cada usuario utiliza una cuenta individual%'
  returning id into v_preg;

  update public.preguntas set respuesta = 'no_cumple', fuente_dato = 'reportado', respondido_por = v_owner,
    observacion = 'Las solicitudes de soporte se reciben por WhatsApp y correo electrónico. Se contempla implementar un sistema de tickets en 2027.'
  where auditoria_id = v_aud and texto like '¿Las solicitudes de soporte e incidentes%';

  update public.preguntas set respuesta = 'cumple', fuente_dato = 'reportado', respondido_por = v_owner,
    observacion = 'Se reporta el uso de CrowdStrike. Pendiente verificar en consola la cobertura sobre el total de equipos.'
  where auditoria_id = v_aud and texto like '¿Todos los equipos cuentan con una solución antimalware%';

  update public.preguntas set respuesta = 'cumple', fuente_dato = 'reportado', respondido_por = v_owner,
    observacion = 'Se reporta la existencia de firewall. Pendiente verificar marca, administración y reglas.'
  where auditoria_id = v_aud and texto like '¿La red cuenta con un firewall perimetral%';

  update public.preguntas set respuesta = 'cumple', fuente_dato = 'reportado', respondido_por = v_owner,
    observacion = 'Se reportan respaldos diarios. Pendiente obtener registros de ejecución como evidencia.'
  where auditoria_id = v_aud and texto like '¿Se realizan copias de seguridad periódicas%';

  update public.preguntas set observacion = 'La función exacta del servidor local está pendiente de caracterización.',
    respondido_por = v_owner
  where auditoria_id = v_aud and texto like '¿Cada servidor tiene documentada su función%';

  -- Validar el hallazgo de cuentas compartidas (ejemplo de revisión humana)
  select id into v_hall from public.hallazgos where pregunta_id = v_preg;
  update public.hallazgos set
    estado = 'validado',
    causa = 'Los equipos de las líneas de producción operan con cuentas genéricas de Windows compartidas entre operadores.',
    efecto = 'Dificultad para identificar individualmente qué operador realizó una actividad; pérdida de trazabilidad y dificultades en la investigación de incidentes.',
    responsable = 'Por definir'
  where id = v_hall;
  update public.hallazgos set validado_por = v_owner, validado_en = now() where id = v_hall;

  select id into v_riesgo from public.riesgos where hallazgo_id = v_hall;
  update public.riesgos set
    estado = 'validado',
    descripcion = 'Dificultad para identificar individualmente qué operador realizó una actividad en los equipos de producción.',
    responsable = 'Por definir'
  where id = v_riesgo;
  update public.riesgos set validado_por = v_owner, validado_en = now() where id = v_riesgo;

  insert into public.acciones_tratamiento (riesgo_id, accion, responsable, estado)
  values (v_riesgo, 'Definir e implementar un mecanismo de identificación individual de operadores en los equipos de producción.',
          'Por definir', 'pendiente');

  -- Evidencia (registro sin archivo adjunto)
  insert into public.evidencias
    (auditoria_id, titulo, descripcion, tipo, responsable, fuente_dato, control_id, subida_por)
  values
    (v_aud, 'Notas de levantamiento de información',
     'Información proporcionada por el personal de la planta durante la visita de auditoría. Adjuntar el acta o notas firmadas.',
     'entrevista', 'Equipo auditor', 'reportado',
     (select id from public.controles where marco = 'ISO27001:2022' and codigo = 'A.5.16'), v_owner)
  returning id into v_evid;
  insert into public.evidencia_preguntas (evidencia_id, pregunta_id) values (v_evid, v_preg);
  insert into public.evidencia_hallazgos (evidencia_id, hallazgo_id) values (v_evid, v_hall);

  -- Campaña de phishing: DATOS FICTICIOS
  insert into public.campanas_phishing
    (auditoria_id, nombre, fecha, plataforma, participantes, enviados, clics, reportados, resultados,
     referencia_autorizacion, fuente_dato)
  values
    (v_aud, 'Campaña de demostración (datos ficticios)', current_date, 'No aplica (demostración)',
     40, 40, 9, 6,
     'Datos ficticios para demostrar el módulo. No corresponde a ninguna campaña realizada en Empire Electronics.',
     'Sin autorización: no se ejecutó ninguna campaña real.', 'demostracion');

  return v_aud;
end;
$$;

revoke execute on function public.crear_auditoria_demo(uuid) from public, anon;
grant execute on function public.crear_auditoria_demo(uuid) to authenticated;
