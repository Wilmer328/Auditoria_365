-- =============================================================================
-- AutoAudit 365 · Migración 9: Gestión de plantillas
-- - Las plantillas base quedan protegidas ("del sistema"): para personalizarlas se duplican.
-- - Función para duplicar una plantilla con todas sus preguntas.
-- - Los cambios en plantillas, preguntas de plantilla y categorías quedan en la bitácora.
-- =============================================================================

alter table public.plantillas add column sistema boolean not null default false;
update public.plantillas set sistema = true where codigo in ('planta', 'pyme', 'educativa', 'establecida');

-- Solo bloquea a usuarios de la aplicación (auth.uid() no nulo); las migraciones y el seed no se ven afectados.
create or replace function public.proteger_plantilla_sistema()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_sistema boolean;
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;

  if tg_table_name = 'plantillas' then
    if (tg_op <> 'INSERT' and old.sistema) or (tg_op <> 'DELETE' and new.sistema) then
      raise exception 'Las plantillas base del sistema no se pueden modificar. Duplíquela para personalizarla.';
    end if;
  else
    select bool_or(p.sistema) into v_sistema
    from public.plantillas p
    where p.id in (
      case when tg_op <> 'DELETE' then new.plantilla_id end,
      case when tg_op <> 'INSERT' then old.plantilla_id end
    );
    if coalesce(v_sistema, false) then
      raise exception 'Las preguntas de una plantilla base no se pueden modificar. Duplique la plantilla para personalizarla.';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger trg_plantillas_proteger
  before insert or update or delete on public.plantillas
  for each row execute function public.proteger_plantilla_sistema();

create trigger trg_plantilla_preguntas_proteger
  before insert or update or delete on public.plantilla_preguntas
  for each row execute function public.proteger_plantilla_sistema();

-- Duplicar (respeta RLS: solo admin y auditor pueden escribir plantillas)
create or replace function public.duplicar_plantilla(p_origen uuid, p_nombre text)
returns uuid
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.plantillas (nombre, descripcion, tipo_organizacion)
  select trim(p_nombre), descripcion, tipo_organizacion
  from public.plantillas where id = p_origen
  returning id into v_id;

  if v_id is null then
    raise exception 'Plantilla no encontrada';
  end if;

  insert into public.plantilla_preguntas
    (plantilla_id, categoria_id, control_id, texto, guia, orden, hallazgo_titulo, recomendacion,
     amenaza, vulnerabilidad, prob_sugerida, imp_sugerido)
  select v_id, categoria_id, control_id, texto, guia, orden, hallazgo_titulo, recomendacion,
         amenaza, vulnerabilidad, prob_sugerida, imp_sugerido
  from public.plantilla_preguntas where plantilla_id = p_origen;

  return v_id;
end;
$$;

revoke execute on function public.duplicar_plantilla(uuid, text) from public, anon;
grant execute on function public.duplicar_plantilla(uuid, text) to authenticated;

-- Bitácora
create trigger trg_plantillas_bitacora after insert or update or delete on public.plantillas
  for each row execute function public.registrar_bitacora();
create trigger trg_plantilla_preguntas_bitacora after insert or update or delete on public.plantilla_preguntas
  for each row execute function public.registrar_bitacora();
create trigger trg_categorias_bitacora after insert or update or delete on public.categorias
  for each row execute function public.registrar_bitacora();
