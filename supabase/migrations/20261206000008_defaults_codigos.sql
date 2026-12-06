-- =============================================================================
-- AutoAudit 365 · Migración 8: valores por defecto para columnas generadas por trigger
-- numero/codigo se asignan en trg_*_numero; el default permite insertar sin enviarlos.
-- =============================================================================
alter table public.hallazgos  alter column numero set default 0, alter column codigo set default '';
alter table public.riesgos    alter column numero set default 0, alter column codigo set default '';
alter table public.evidencias alter column numero set default 0, alter column codigo set default '';
