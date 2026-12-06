-- =============================================================================
-- AutoAudit 365 · Migración 2: Funciones y triggers
-- Permisos auxiliares, códigos automáticos, historial, bitácora y
-- motor de sugerencias (No cumple → borrador de hallazgo + riesgo).
-- =============================================================================

-- ---------- Funciones auxiliares de permisos ----------
create or replace function public.rol_actual()
returns public.rol_usuario
language sql stable security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = auth.uid() and activo
$$;

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() = 'admin', false)
$$;

create or replace function public.puede_ver(aud uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.es_admin() or exists (
    select 1
    from public.auditoria_miembros m
    join public.perfiles p on p.id = m.usuario_id
    where m.auditoria_id = aud and m.usuario_id = auth.uid() and p.activo
  )
$$;

create or replace function public.puede_editar(aud uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.es_admin() or exists (
    select 1
    from public.auditoria_miembros m
    join public.perfiles p on p.id = m.usuario_id
    where m.auditoria_id = aud
      and m.usuario_id = auth.uid()
      and p.activo
      and p.rol in ('admin', 'auditor')
      and m.rol_en_auditoria in ('lider', 'auditor')
  )
$$;

create or replace function public.es_lider(aud uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.es_admin() or exists (
    select 1
    from public.auditoria_miembros m
    join public.perfiles p on p.id = m.usuario_id
    where m.auditoria_id = aud
      and m.usuario_id = auth.uid()
      and p.activo
      and p.rol in ('admin', 'auditor')
      and m.rol_en_auditoria = 'lider'
  )
$$;

-- ---------- Perfil automático al registrarse ----------
-- El primer usuario del sistema se convierte en administrador; el resto entra como "consulta"
-- y un administrador le asigna rol y auditorías.
create or replace function public.crear_perfil_usuario()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, email, rol)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    new.email,
    case when exists (select 1 from public.perfiles where rol = 'admin')
         then 'consulta'::public.rol_usuario
         else 'admin'::public.rol_usuario end
  );
  return new;
end;
$$;

create trigger trg_auth_crear_perfil
  after insert on auth.users
  for each row execute function public.crear_perfil_usuario();

-- Solo un administrador puede cambiar roles o desactivar usuarios,
-- y nunca puede quedar el sistema sin administradores activos.
create or replace function public.proteger_perfil()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (new.rol is distinct from old.rol or new.activo is distinct from old.activo
      or new.email is distinct from old.email or new.id is distinct from old.id) then
    if auth.uid() is not null and not public.es_admin() then
      raise exception 'Solo un administrador puede modificar roles o el estado de usuarios';
    end if;
    if old.rol = 'admin' and old.activo and (new.rol <> 'admin' or not new.activo)
       and (select count(*) from public.perfiles where rol = 'admin' and activo) <= 1 then
      raise exception 'Debe existir al menos un administrador activo';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_perfiles_proteger
  before update on public.perfiles
  for each row execute function public.proteger_perfil();

-- ---------- updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_auditorias_upd before update on public.auditorias for each row execute function public.set_updated_at();
create trigger trg_activos_upd before update on public.activos for each row execute function public.set_updated_at();
create trigger trg_hallazgos_upd before update on public.hallazgos for each row execute function public.set_updated_at();
create trigger trg_riesgos_upd before update on public.riesgos for each row execute function public.set_updated_at();
create trigger trg_acciones_upd before update on public.acciones_tratamiento for each row execute function public.set_updated_at();

-- ---------- Códigos automáticos ----------
create or replace function public.asignar_codigo_auditoria()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.codigo is null or new.codigo = '' then
    new.codigo := 'AUD-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.seq_auditorias')::text, 3, '0');
  end if;
  return new;
end;
$$;

create trigger trg_auditorias_codigo
  before insert on public.auditorias
  for each row execute function public.asignar_codigo_auditoria();

-- Numeración correlativa por auditoría: H-001, R-001, E-001 (prefijo en TG_ARGV[0])
create or replace function public.asignar_numero_por_auditoria()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(tg_table_name || new.auditoria_id::text));
  execute format('select coalesce(max(numero), 0) + 1 from public.%I where auditoria_id = $1', tg_table_name)
    into new.numero using new.auditoria_id;
  new.codigo := tg_argv[0] || '-' || lpad(new.numero::text, 3, '0');
  return new;
end;
$$;

create trigger trg_hallazgos_numero before insert on public.hallazgos
  for each row execute function public.asignar_numero_por_auditoria('H');
create trigger trg_riesgos_numero before insert on public.riesgos
  for each row execute function public.asignar_numero_por_auditoria('R');
create trigger trg_evidencias_numero before insert on public.evidencias
  for each row execute function public.asignar_numero_por_auditoria('E');

-- ---------- El creador de una auditoría queda como líder ----------
create or replace function public.agregar_creador_como_lider()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.creado_por is not null then
    insert into public.auditoria_miembros (auditoria_id, usuario_id, rol_en_auditoria)
    values (new.id, new.creado_por, 'lider')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger trg_auditorias_lider
  after insert on public.auditorias
  for each row execute function public.agregar_creador_como_lider();

-- ---------- Acciones de tratamiento heredan la auditoría del riesgo ----------
create or replace function public.accion_heredar_auditoria()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  select auditoria_id into new.auditoria_id from public.riesgos where id = new.riesgo_id;
  return new;
end;
$$;

create trigger trg_acciones_auditoria
  before insert or update of riesgo_id on public.acciones_tratamiento
  for each row execute function public.accion_heredar_auditoria();

-- ---------- Validación humana: quién y cuándo ----------
create or replace function public.registrar_validacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'hallazgos' then
    if old.estado = 'borrador' and new.estado <> 'borrador' then
      new.validado_por := auth.uid();
      new.validado_en := now();
    elsif new.estado = 'borrador' then
      new.validado_por := null;
      new.validado_en := null;
    end if;
  else
    if old.estado = 'pendiente_validacion' and new.estado <> 'pendiente_validacion' then
      new.validado_por := auth.uid();
      new.validado_en := now();
    elsif new.estado = 'pendiente_validacion' then
      new.validado_por := null;
      new.validado_en := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_hallazgos_validacion before update of estado on public.hallazgos
  for each row execute function public.registrar_validacion();
create trigger trg_riesgos_validacion before update of estado on public.riesgos
  for each row execute function public.registrar_validacion();

-- ---------- Respuestas: autor, historial y motor de sugerencias ----------
create or replace function public.preguntas_marcar_respuesta()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.respuesta is distinct from old.respuesta
     or new.observacion is distinct from old.observacion then
    if new.respuesta is not null or new.observacion is not null then
      new.respondido_por := coalesce(auth.uid(), new.respondido_por);
      new.respondido_en := now();
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_preguntas_marcar
  before insert or update on public.preguntas
  for each row execute function public.preguntas_marcar_respuesta();

create or replace function public.preguntas_historial()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.respuesta is distinct from old.respuesta or new.observacion is distinct from old.observacion then
    insert into public.respuestas_historial
      (pregunta_id, auditoria_id, valor_anterior, valor_nuevo, observacion_anterior, observacion_nueva, usuario_id)
    values
      (new.id, new.auditoria_id, old.respuesta, new.respuesta, old.observacion, new.observacion, auth.uid());
  end if;
  return null;
end;
$$;

create trigger trg_preguntas_historial
  after update on public.preguntas
  for each row execute function public.preguntas_historial();

-- Motor de sugerencias:
--  * Respuesta pasa a "No cumple"  → crea hallazgo (borrador) y riesgo (pendiente de validación)
--    con la probabilidad/impacto sugeridos por la pregunta.
--  * Respuesta deja de ser "No cumple" → elimina solo lo que sigue en borrador
--    (lo ya validado por el auditor se conserva).
create or replace function public.motor_sugerencias()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_hallazgo uuid;
  v_control  record;
  v_titulo   text;
begin
  if new.respuesta = 'no_cumple'
     and (tg_op = 'INSERT' or old.respuesta is distinct from 'no_cumple') then

    if exists (select 1 from public.hallazgos where pregunta_id = new.id) then
      return null;
    end if;

    select codigo, titulo, marco into v_control from public.controles where id = new.control_id;
    v_titulo := coalesce(new.hallazgo_titulo, 'Incumplimiento: ' || left(new.texto, 120));

    insert into public.hallazgos
      (auditoria_id, titulo, condicion, criterio, control_id, pregunta_id,
       recomendacion, estado, origen, fuente_dato, creado_por)
    values
      (new.auditoria_id,
       v_titulo,
       coalesce(nullif(new.observacion, ''), 'Respuesta "No cumple" registrada en el checklist: ' || new.texto),
       case when v_control.codigo is not null
            then 'ISO/IEC 27001:2022 · ' || v_control.codigo || ' ' || v_control.titulo
       end,
       new.control_id, new.id,
       new.recomendacion, 'borrador', 'sugerido',
       coalesce(new.fuente_dato, 'reportado'),
       coalesce(auth.uid(), new.respondido_por))
    returning id into v_hallazgo;

    insert into public.riesgos
      (auditoria_id, hallazgo_id, titulo, descripcion, amenaza, vulnerabilidad,
       prob_sugerida, imp_sugerido, probabilidad, impacto, estado, origen, creado_por)
    values
      (new.auditoria_id, v_hallazgo, v_titulo,
       'Riesgo derivado del hallazgo sugerido automáticamente a partir del checklist.',
       new.amenaza, new.vulnerabilidad,
       coalesce(new.prob_sugerida, 3), coalesce(new.imp_sugerido, 3),
       coalesce(new.prob_sugerida, 3), coalesce(new.imp_sugerido, 3),
       'pendiente_validacion', 'sugerido',
       coalesce(auth.uid(), new.respondido_por));

  elsif tg_op = 'UPDATE' and old.respuesta = 'no_cumple' and new.respuesta is distinct from 'no_cumple' then
    delete from public.riesgos r
     using public.hallazgos h
     where r.hallazgo_id = h.id and h.pregunta_id = new.id
       and h.estado = 'borrador' and r.estado = 'pendiente_validacion';
    delete from public.hallazgos where pregunta_id = new.id and estado = 'borrador';
  end if;
  return null;
end;
$$;

create trigger trg_preguntas_motor
  after insert or update of respuesta on public.preguntas
  for each row execute function public.motor_sugerencias();

-- ---------- Cumplimiento y fotografía diaria (evolución) ----------
-- Fórmula: (Cumple + peso × En proceso) / (Cumple + No cumple + En proceso)
-- Se excluyen "No aplica" y las preguntas sin responder.
create or replace function public.calcular_cumplimiento(aud uuid)
returns table (pct numeric, evaluadas integer, cumple integer)
language sql stable security definer
set search_path = ''
as $$
  select
    round(100.0 * (count(*) filter (where p.respuesta = 'cumple')
          + par.peso_en_proceso * count(*) filter (where p.respuesta = 'en_proceso'))
          / nullif(count(*) filter (where p.respuesta in ('cumple', 'no_cumple', 'en_proceso')), 0), 1),
    (count(*) filter (where p.respuesta in ('cumple', 'no_cumple', 'en_proceso')))::integer,
    (count(*) filter (where p.respuesta = 'cumple'))::integer
  from public.preguntas p
  cross join public.parametros par
  where p.auditoria_id = aud
  group by par.peso_en_proceso
$$;

create or replace function public.actualizar_snapshot()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_aud uuid := coalesce(new.auditoria_id, old.auditoria_id);
begin
  -- Durante el borrado en cascada de una auditoría no hay nada que registrar.
  if not exists (select 1 from public.auditorias where id = v_aud) then
    return null;
  end if;
  insert into public.cumplimiento_snapshots (auditoria_id, fecha, pct, evaluadas, cumple)
  select v_aud, current_date, c.pct, c.evaluadas, c.cumple
  from public.calcular_cumplimiento(v_aud) c
  on conflict (auditoria_id, fecha)
  do update set pct = excluded.pct, evaluadas = excluded.evaluadas, cumple = excluded.cumple;
  return null;
end;
$$;

create trigger trg_preguntas_snapshot
  after insert or update of respuesta or delete on public.preguntas
  for each row execute function public.actualizar_snapshot();

-- ---------- Bitácora genérica ----------
create or replace function public.registrar_bitacora()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  r     jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_aud uuid;
  v_id  text;
begin
  v_aud := case when tg_table_name = 'auditorias' then (r ->> 'id')::uuid
                else nullif(r ->> 'auditoria_id', '')::uuid end;
  v_id  := coalesce(r ->> 'id', r ->> 'usuario_id');
  insert into public.bitacora (tabla, registro_id, auditoria_id, accion, antes, despues, usuario_id)
  values (tg_table_name, v_id, v_aud, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end,
          auth.uid());
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'auditorias', 'auditoria_miembros', 'activos', 'preguntas', 'evidencias',
    'hallazgos', 'riesgos', 'acciones_tratamiento', 'campanas_phishing',
    'perfiles', 'informes_generados', 'empresas', 'plantas', 'parametros'
  ] loop
    execute format(
      'create trigger trg_%1$s_bitacora after insert or update or delete on public.%1$I
         for each row execute function public.registrar_bitacora()', t);
  end loop;
end $$;

-- ---------- Aplicar una plantilla de checklist a una auditoría ----------
create or replace function public.aplicar_plantilla(p_auditoria uuid, p_plantilla uuid)
returns integer
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.puede_editar(p_auditoria) then
    raise exception 'No tiene permisos para modificar esta auditoría';
  end if;

  insert into public.preguntas
    (auditoria_id, categoria_id, control_id, texto, guia, orden, hallazgo_titulo,
     recomendacion, amenaza, vulnerabilidad, prob_sugerida, imp_sugerido)
  select p_auditoria, pp.categoria_id, pp.control_id, pp.texto, pp.guia, pp.orden, pp.hallazgo_titulo,
         pp.recomendacion, pp.amenaza, pp.vulnerabilidad, pp.prob_sugerida, pp.imp_sugerido
  from public.plantilla_preguntas pp
  where pp.plantilla_id = p_plantilla
    and not exists (
      select 1 from public.preguntas q where q.auditoria_id = p_auditoria and q.texto = pp.texto
    );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
