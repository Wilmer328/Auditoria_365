-- =============================================================================
-- AutoAudit 365 · Migración 3: Seguridad (Row Level Security y Storage)
--
--   admin    → acceso total.
--   auditor  → lee y escribe solo en auditorías donde es miembro (líder/auditor).
--   consulta → solo lectura en auditorías donde es miembro.
-- Las rutas protegidas del frontend son solo experiencia de usuario:
-- estas políticas son las que realmente protegen los datos.
-- =============================================================================

-- Activar RLS en todas las tablas del esquema público
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Usuarios anónimos no acceden a nada
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- ---------- perfiles ----------
create policy perfiles_select on public.perfiles for select to authenticated using (true);
create policy perfiles_update on public.perfiles for update to authenticated
  using (id = auth.uid() or public.es_admin())
  with check (id = auth.uid() or public.es_admin());

-- ---------- parámetros ----------
create policy parametros_select on public.parametros for select to authenticated using (true);
create policy parametros_update on public.parametros for update to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- ---------- catálogos de solo lectura para todos, edición restringida ----------
create policy empresas_select on public.empresas for select to authenticated using (true);
create policy empresas_insert on public.empresas for insert to authenticated
  with check (public.rol_actual() in ('admin', 'auditor'));
create policy empresas_update on public.empresas for update to authenticated
  using (public.rol_actual() in ('admin', 'auditor'));
create policy empresas_delete on public.empresas for delete to authenticated using (public.es_admin());

create policy plantas_select on public.plantas for select to authenticated using (true);
create policy plantas_insert on public.plantas for insert to authenticated
  with check (public.rol_actual() in ('admin', 'auditor'));
create policy plantas_update on public.plantas for update to authenticated
  using (public.rol_actual() in ('admin', 'auditor'));
create policy plantas_delete on public.plantas for delete to authenticated using (public.es_admin());

create policy controles_select on public.controles for select to authenticated using (true);
create policy controles_admin on public.controles for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create policy control_mapeos_select on public.control_mapeos for select to authenticated using (true);
create policy control_mapeos_admin on public.control_mapeos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

create policy categorias_select on public.categorias for select to authenticated using (true);
create policy categorias_write on public.categorias for all to authenticated
  using (public.rol_actual() in ('admin', 'auditor'))
  with check (public.rol_actual() in ('admin', 'auditor'));

create policy plantillas_select on public.plantillas for select to authenticated using (true);
create policy plantillas_write on public.plantillas for all to authenticated
  using (public.rol_actual() in ('admin', 'auditor'))
  with check (public.rol_actual() in ('admin', 'auditor'));

create policy plantilla_preguntas_select on public.plantilla_preguntas for select to authenticated using (true);
create policy plantilla_preguntas_write on public.plantilla_preguntas for all to authenticated
  using (public.rol_actual() in ('admin', 'auditor'))
  with check (public.rol_actual() in ('admin', 'auditor'));

-- ---------- auditorías ----------
create policy auditorias_select on public.auditorias for select to authenticated
  using (public.puede_ver(id) or creado_por = auth.uid());
create policy auditorias_insert on public.auditorias for insert to authenticated
  with check (public.rol_actual() in ('admin', 'auditor') and creado_por = auth.uid());
create policy auditorias_update on public.auditorias for update to authenticated
  using (public.puede_editar(id)) with check (public.puede_editar(id));
create policy auditorias_delete on public.auditorias for delete to authenticated
  using (public.es_admin());

create policy miembros_select on public.auditoria_miembros for select to authenticated
  using (public.puede_ver(auditoria_id));
create policy miembros_insert on public.auditoria_miembros for insert to authenticated
  with check (public.es_lider(auditoria_id));
create policy miembros_update on public.auditoria_miembros for update to authenticated
  using (public.es_lider(auditoria_id)) with check (public.es_lider(auditoria_id));
create policy miembros_delete on public.auditoria_miembros for delete to authenticated
  using (public.es_lider(auditoria_id));

-- ---------- tablas que pertenecen a una auditoría ----------
do $$
declare t text;
begin
  foreach t in array array[
    'activos', 'preguntas', 'evidencias', 'hallazgos', 'riesgos',
    'acciones_tratamiento', 'campanas_phishing'
  ] loop
    execute format('create policy %1$s_select on public.%1$I for select to authenticated
                      using (public.puede_ver(auditoria_id))', t);
    execute format('create policy %1$s_insert on public.%1$I for insert to authenticated
                      with check (public.puede_editar(auditoria_id))', t);
    execute format('create policy %1$s_update on public.%1$I for update to authenticated
                      using (public.puede_editar(auditoria_id)) with check (public.puede_editar(auditoria_id))', t);
    execute format('create policy %1$s_delete on public.%1$I for delete to authenticated
                      using (public.puede_editar(auditoria_id))', t);
  end loop;
end $$;

-- Solo lectura (las escriben los triggers)
create policy historial_select on public.respuestas_historial for select to authenticated
  using (public.puede_ver(auditoria_id));
create policy snapshots_select on public.cumplimiento_snapshots for select to authenticated
  using (public.puede_ver(auditoria_id));

-- Cualquier miembro (incluido "consulta") puede generar informes; queda registrado.
create policy informes_select on public.informes_generados for select to authenticated
  using (public.puede_ver(auditoria_id));
create policy informes_insert on public.informes_generados for insert to authenticated
  with check (public.puede_ver(auditoria_id) and generado_por = auth.uid());

-- Vínculos de evidencias
create policy ev_preg_select on public.evidencia_preguntas for select to authenticated
  using (exists (select 1 from public.evidencias e where e.id = evidencia_id and public.puede_ver(e.auditoria_id)));
create policy ev_preg_write on public.evidencia_preguntas for all to authenticated
  using (exists (select 1 from public.evidencias e where e.id = evidencia_id and public.puede_editar(e.auditoria_id)))
  with check (exists (
    select 1 from public.evidencias e join public.preguntas p on p.auditoria_id = e.auditoria_id
    where e.id = evidencia_id and p.id = pregunta_id and public.puede_editar(e.auditoria_id)));

create policy ev_hall_select on public.evidencia_hallazgos for select to authenticated
  using (exists (select 1 from public.evidencias e where e.id = evidencia_id and public.puede_ver(e.auditoria_id)));
create policy ev_hall_write on public.evidencia_hallazgos for all to authenticated
  using (exists (select 1 from public.evidencias e where e.id = evidencia_id and public.puede_editar(e.auditoria_id)))
  with check (exists (
    select 1 from public.evidencias e join public.hallazgos h on h.auditoria_id = e.auditoria_id
    where e.id = evidencia_id and h.id = hallazgo_id and public.puede_editar(e.auditoria_id)));

-- Bitácora: nadie puede insertar, modificar ni borrar desde la API.
create policy bitacora_select on public.bitacora for select to authenticated
  using (public.es_admin() or (auditoria_id is not null and public.puede_ver(auditoria_id)));

-- Las funciones de cálculo y la plantilla son invocables por usuarios autenticados
revoke execute on function public.aplicar_plantilla(uuid, uuid) from public, anon;
revoke execute on function public.calcular_cumplimiento(uuid) from public, anon;

-- =============================================================================
-- Storage: bucket privado de evidencias. Ruta: {auditoria_id}/{archivo}
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidencias', 'evidencias', false, 10485760,
  array[
    'image/png', 'image/jpeg', 'image/webp', 'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword', 'application/vnd.ms-excel', 'text/plain', 'text/csv'
  ]
)
on conflict (id) do nothing;

create or replace function public.auditoria_desde_ruta(ruta text)
returns uuid
language sql immutable
set search_path = ''
as $$
  select case
    when split_part(ruta, '/', 1) ~ '^[0-9a-fA-F-]{36}$' then split_part(ruta, '/', 1)::uuid
  end
$$;

create policy evidencias_archivos_select on storage.objects for select to authenticated
  using (bucket_id = 'evidencias' and public.puede_ver(public.auditoria_desde_ruta(name)));
create policy evidencias_archivos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'evidencias' and public.puede_editar(public.auditoria_desde_ruta(name)));
create policy evidencias_archivos_update on storage.objects for update to authenticated
  using (bucket_id = 'evidencias' and public.puede_editar(public.auditoria_desde_ruta(name)));
create policy evidencias_archivos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'evidencias' and public.puede_editar(public.auditoria_desde_ruta(name)));
