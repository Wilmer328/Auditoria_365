-- =============================================================================
-- AutoAudit 365 · Migración 4: Vistas de cálculo
-- security_invoker = true → las vistas respetan las políticas RLS del usuario.
-- =============================================================================

create or replace view public.v_cumplimiento_auditoria
with (security_invoker = true) as
select
  p.auditoria_id,
  count(*)::int                                              as total,
  count(*) filter (where p.respuesta = 'cumple')::int        as cumple,
  count(*) filter (where p.respuesta = 'no_cumple')::int     as no_cumple,
  count(*) filter (where p.respuesta = 'en_proceso')::int    as en_proceso,
  count(*) filter (where p.respuesta = 'no_aplica')::int     as no_aplica,
  count(*) filter (where p.respuesta is null)::int           as sin_responder,
  count(*) filter (where p.respuesta in ('cumple', 'no_cumple', 'en_proceso'))::int as evaluadas,
  round(100.0 * (count(*) filter (where p.respuesta = 'cumple')
        + par.peso_en_proceso * count(*) filter (where p.respuesta = 'en_proceso'))
        / nullif(count(*) filter (where p.respuesta in ('cumple', 'no_cumple', 'en_proceso')), 0), 1) as pct
from public.preguntas p
cross join public.parametros par
group by p.auditoria_id, par.peso_en_proceso;

create or replace view public.v_cumplimiento_categoria
with (security_invoker = true) as
select
  p.auditoria_id,
  c.id                                                       as categoria_id,
  c.nombre                                                   as categoria,
  c.orden,
  count(*)::int                                              as total,
  count(*) filter (where p.respuesta = 'cumple')::int        as cumple,
  count(*) filter (where p.respuesta = 'no_cumple')::int     as no_cumple,
  count(*) filter (where p.respuesta = 'en_proceso')::int    as en_proceso,
  count(*) filter (where p.respuesta = 'no_aplica')::int     as no_aplica,
  count(*) filter (where p.respuesta is null)::int           as sin_responder,
  count(*) filter (where p.respuesta in ('cumple', 'no_cumple', 'en_proceso'))::int as evaluadas,
  round(100.0 * (count(*) filter (where p.respuesta = 'cumple')
        + par.peso_en_proceso * count(*) filter (where p.respuesta = 'en_proceso'))
        / nullif(count(*) filter (where p.respuesta in ('cumple', 'no_cumple', 'en_proceso')), 0), 1) as pct
from public.preguntas p
join public.categorias c on c.id = p.categoria_id
cross join public.parametros par
group by p.auditoria_id, c.id, c.nombre, c.orden, par.peso_en_proceso;

-- Bitácora con el nombre del usuario
create or replace view public.v_bitacora
with (security_invoker = true) as
select b.*, pr.nombre as usuario_nombre, pr.email as usuario_email
from public.bitacora b
left join public.perfiles pr on pr.id = b.usuario_id;

grant select on public.v_cumplimiento_auditoria, public.v_cumplimiento_categoria, public.v_bitacora to authenticated;
revoke all on public.v_cumplimiento_auditoria, public.v_cumplimiento_categoria, public.v_bitacora from anon;
