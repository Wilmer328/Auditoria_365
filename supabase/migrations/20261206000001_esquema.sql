-- =============================================================================
-- AutoAudit 365 · Migración 1: Esquema base
-- Tablas, tipos enumerados y restricciones de integridad.
-- =============================================================================

-- ---------- Tipos enumerados ----------
create type public.rol_usuario        as enum ('admin', 'auditor', 'consulta');
create type public.rol_miembro        as enum ('lider', 'auditor', 'lector');
create type public.estado_auditoria   as enum ('planificacion', 'en_proceso', 'en_revision', 'finalizada');
create type public.fuente_dato        as enum ('reportado', 'comprobado', 'demostracion');
create type public.tipo_activo        as enum ('servidor', 'computadora', 'impresora', 'red', 'seguridad', 'software', 'otro');
create type public.nivel_criticidad   as enum ('baja', 'media', 'alta', 'critica');
create type public.valor_respuesta    as enum ('cumple', 'no_cumple', 'en_proceso', 'no_aplica');
create type public.estado_hallazgo    as enum ('borrador', 'validado', 'en_tratamiento', 'cerrado');
create type public.nivel_riesgo       as enum ('bajo', 'medio', 'alto', 'critico');
create type public.tratamiento_riesgo as enum ('mitigar', 'transferir', 'aceptar', 'evitar');
create type public.estado_riesgo      as enum ('pendiente_validacion', 'validado', 'en_tratamiento', 'cerrado');
create type public.estado_accion      as enum ('pendiente', 'en_progreso', 'completada', 'cancelada');
create type public.origen_registro    as enum ('manual', 'sugerido');

-- ---------- Nivel de riesgo a partir del puntaje (matriz 5x5) ----------
create or replace function public.nivel_desde_puntaje(p integer)
returns public.nivel_riesgo
language sql immutable
set search_path = ''
as $$
  select case
    when p is null then null
    when p >= 16 then 'critico'::public.nivel_riesgo
    when p >= 10 then 'alto'::public.nivel_riesgo
    when p >= 5  then 'medio'::public.nivel_riesgo
    else 'bajo'::public.nivel_riesgo
  end
$$;

-- ---------- Parámetros globales (una sola fila) ----------
create table public.parametros (
  id               integer primary key default 1 check (id = 1),
  peso_en_proceso  numeric(3,2) not null default 0 check (peso_en_proceso between 0 and 1),
  actualizado_en   timestamptz not null default now()
);
insert into public.parametros (id) values (1);

-- ---------- Usuarios ----------
create table public.perfiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nombre      text not null,
  email       text,
  rol         public.rol_usuario not null default 'consulta',
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Empresas y plantas ----------
create table public.empresas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null unique,
  sector      text,
  pais        text,
  notas       text,
  creado_por  uuid references public.perfiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

create table public.plantas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  nombre      text not null,
  ubicacion   text,
  notas       text,
  created_at  timestamptz not null default now(),
  unique (empresa_id, nombre)
);

-- ---------- Auditorías ----------
create sequence public.seq_auditorias;

create table public.auditorias (
  id                   uuid primary key default gen_random_uuid(),
  codigo               text unique,
  empresa_id           uuid not null references public.empresas (id) on delete restrict,
  planta_id            uuid references public.plantas (id) on delete set null,
  titulo               text not null,
  areas                text,
  objetivos            text,
  alcance              text,
  metodologia          text not null default 'ISO/IEC 27001:2022 (Anexo A) complementada con COBIT 2019.',
  auditor_responsable  text,
  personal_auditado    text,
  fecha_inicio         date,
  fecha_fin            date,
  estado               public.estado_auditoria not null default 'planificacion',
  es_demo              boolean not null default false,
  resumen_ejecutivo    text,
  conclusiones         text,
  creado_por           uuid references public.perfiles (id) on delete set null default auth.uid(),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (fecha_fin is null or fecha_inicio is null or fecha_fin >= fecha_inicio)
);

create table public.auditoria_miembros (
  auditoria_id      uuid not null references public.auditorias (id) on delete cascade,
  usuario_id        uuid not null references public.perfiles (id) on delete cascade,
  rol_en_auditoria  public.rol_miembro not null default 'auditor',
  created_at        timestamptz not null default now(),
  primary key (auditoria_id, usuario_id)
);

-- ---------- Activos tecnológicos ----------
create table public.activos (
  id                      uuid primary key default gen_random_uuid(),
  auditoria_id            uuid not null references public.auditorias (id) on delete cascade,
  tipo                    public.tipo_activo not null,
  nombre                  text not null,
  descripcion             text,
  cantidad                integer check (cantidad is null or cantidad >= 0),
  ubicacion               text,
  funcion                 text,
  responsable             text,
  criticidad              public.nivel_criticidad,
  caracterizado           boolean not null default false,
  fuente_dato             public.fuente_dato not null default 'reportado',
  creado_por              uuid references public.perfiles (id) on delete set null default auth.uid(),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- ---------- Marcos de referencia ----------
create table public.controles (
  id      uuid primary key default gen_random_uuid(),
  marco   text not null check (marco in ('ISO27001:2022', 'COBIT2019')),
  codigo  text not null,
  titulo  text not null,
  tema    text not null,
  unique (marco, codigo)
);

create table public.control_mapeos (
  iso_id    uuid not null references public.controles (id) on delete cascade,
  cobit_id  uuid not null references public.controles (id) on delete cascade,
  primary key (iso_id, cobit_id)
);

-- ---------- Cuestionarios ----------
create table public.categorias (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null unique,
  descripcion  text,
  orden        integer not null default 0
);

create table public.plantillas (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null unique,
  descripcion  text,
  created_at   timestamptz not null default now()
);

-- Columnas comunes de una pregunta (plantilla o auditoría)
create table public.plantilla_preguntas (
  id               uuid primary key default gen_random_uuid(),
  plantilla_id     uuid not null references public.plantillas (id) on delete cascade,
  categoria_id     uuid not null references public.categorias (id) on delete restrict,
  control_id       uuid references public.controles (id) on delete set null,
  texto            text not null,
  guia             text,
  orden            integer not null default 0,
  hallazgo_titulo  text,
  recomendacion    text,
  amenaza          text,
  vulnerabilidad   text,
  prob_sugerida    integer check (prob_sugerida between 1 and 5),
  imp_sugerido     integer check (imp_sugerido between 1 and 5)
);

-- Preguntas de una auditoría concreta (copiadas de una plantilla o creadas a mano)
-- e incluyen la respuesta del auditor.
create table public.preguntas (
  id               uuid primary key default gen_random_uuid(),
  auditoria_id     uuid not null references public.auditorias (id) on delete cascade,
  categoria_id     uuid not null references public.categorias (id) on delete restrict,
  control_id       uuid references public.controles (id) on delete set null,
  texto            text not null,
  guia             text,
  orden            integer not null default 0,
  hallazgo_titulo  text,
  recomendacion    text,
  amenaza          text,
  vulnerabilidad   text,
  prob_sugerida    integer check (prob_sugerida between 1 and 5),
  imp_sugerido     integer check (imp_sugerido between 1 and 5),
  respuesta        public.valor_respuesta,
  observacion      text,
  fuente_dato      public.fuente_dato,
  respondido_por   uuid references public.perfiles (id) on delete set null,
  respondido_en    timestamptz,
  created_at       timestamptz not null default now()
);

create table public.respuestas_historial (
  id                    bigserial primary key,
  pregunta_id           uuid not null references public.preguntas (id) on delete cascade,
  auditoria_id          uuid not null references public.auditorias (id) on delete cascade,
  valor_anterior        public.valor_respuesta,
  valor_nuevo           public.valor_respuesta,
  observacion_anterior  text,
  observacion_nueva     text,
  usuario_id            uuid references public.perfiles (id) on delete set null,
  fecha                 timestamptz not null default now()
);

-- ---------- Hallazgos y riesgos ----------
create table public.hallazgos (
  id             uuid primary key default gen_random_uuid(),
  auditoria_id   uuid not null references public.auditorias (id) on delete cascade,
  numero         integer not null,
  codigo         text not null,
  titulo         text not null,
  condicion      text,   -- lo que se encontró
  criterio       text,   -- lo que debería ser (control/norma)
  causa          text,
  efecto         text,
  control_id     uuid references public.controles (id) on delete set null,
  pregunta_id    uuid unique references public.preguntas (id) on delete set null,
  recomendacion  text,
  responsable    text,
  estado         public.estado_hallazgo not null default 'borrador',
  origen         public.origen_registro not null default 'manual',
  fuente_dato    public.fuente_dato not null default 'reportado',
  creado_por     uuid references public.perfiles (id) on delete set null default auth.uid(),
  validado_por   uuid references public.perfiles (id) on delete set null,
  validado_en    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (auditoria_id, numero)
);

create table public.riesgos (
  id              uuid primary key default gen_random_uuid(),
  auditoria_id    uuid not null references public.auditorias (id) on delete cascade,
  numero          integer not null,
  codigo          text not null,
  hallazgo_id     uuid unique references public.hallazgos (id) on delete set null,
  activo_id       uuid references public.activos (id) on delete set null,
  titulo          text not null,
  descripcion     text,
  amenaza         text,
  vulnerabilidad  text,
  prob_sugerida   integer check (prob_sugerida between 1 and 5),
  imp_sugerido    integer check (imp_sugerido between 1 and 5),
  probabilidad    integer not null check (probabilidad between 1 and 5),
  impacto         integer not null check (impacto between 1 and 5),
  puntaje         integer generated always as (probabilidad * impacto) stored,
  nivel           public.nivel_riesgo generated always as (public.nivel_desde_puntaje(probabilidad * impacto)) stored,
  nivel_sugerido  public.nivel_riesgo generated always as (public.nivel_desde_puntaje(prob_sugerida * imp_sugerido)) stored,
  tratamiento     public.tratamiento_riesgo not null default 'mitigar',
  responsable     text,
  estado          public.estado_riesgo not null default 'pendiente_validacion',
  origen          public.origen_registro not null default 'manual',
  creado_por      uuid references public.perfiles (id) on delete set null default auth.uid(),
  validado_por    uuid references public.perfiles (id) on delete set null,
  validado_en     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (auditoria_id, numero)
);

create table public.acciones_tratamiento (
  id            uuid primary key default gen_random_uuid(),
  auditoria_id  uuid not null references public.auditorias (id) on delete cascade,
  riesgo_id     uuid not null references public.riesgos (id) on delete cascade,
  accion        text not null,
  responsable   text,
  fecha_limite  date,
  estado        public.estado_accion not null default 'pendiente',
  avance        integer not null default 0 check (avance between 0 and 100),
  notas         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- Evidencias ----------
create table public.evidencias (
  id               uuid primary key default gen_random_uuid(),
  auditoria_id     uuid not null references public.auditorias (id) on delete cascade,
  numero           integer not null,
  codigo           text not null,
  titulo           text not null,
  descripcion      text,
  tipo             text not null default 'documento'
                   check (tipo in ('fotografia', 'documento', 'captura', 'entrevista', 'registro', 'otro')),
  archivo_path     text,
  archivo_nombre   text,
  archivo_tipo     text,
  archivo_tamano   integer,
  fecha_obtencion  date not null default current_date,
  responsable      text,
  fuente_dato      public.fuente_dato not null default 'comprobado',
  control_id       uuid references public.controles (id) on delete set null,
  subida_por       uuid references public.perfiles (id) on delete set null default auth.uid(),
  created_at       timestamptz not null default now(),
  unique (auditoria_id, numero)
);

create table public.evidencia_preguntas (
  evidencia_id  uuid not null references public.evidencias (id) on delete cascade,
  pregunta_id   uuid not null references public.preguntas (id) on delete cascade,
  primary key (evidencia_id, pregunta_id)
);

create table public.evidencia_hallazgos (
  evidencia_id  uuid not null references public.evidencias (id) on delete cascade,
  hallazgo_id   uuid not null references public.hallazgos (id) on delete cascade,
  primary key (evidencia_id, hallazgo_id)
);

-- ---------- Simulación de phishing (registro de campañas autorizadas) ----------
create table public.campanas_phishing (
  id                       uuid primary key default gen_random_uuid(),
  auditoria_id             uuid not null references public.auditorias (id) on delete cascade,
  nombre                   text not null,
  fecha                    date not null,
  plataforma               text,
  participantes            integer not null default 0 check (participantes >= 0),
  enviados                 integer not null default 0 check (enviados >= 0),
  clics                    integer not null default 0 check (clics >= 0),
  reportados               integer not null default 0 check (reportados >= 0),
  resultados               text,
  referencia_autorizacion  text,
  fuente_dato              public.fuente_dato not null default 'demostracion',
  created_at               timestamptz not null default now(),
  check (clics <= enviados and reportados <= enviados)
);

-- ---------- Informes y evolución ----------
create table public.informes_generados (
  id            uuid primary key default gen_random_uuid(),
  auditoria_id  uuid not null references public.auditorias (id) on delete cascade,
  formato       text not null check (formato in ('pdf', 'docx')),
  generado_por  uuid references public.perfiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now()
);

create table public.cumplimiento_snapshots (
  auditoria_id  uuid not null references public.auditorias (id) on delete cascade,
  fecha         date not null,
  pct           numeric(5,1),
  evaluadas     integer not null,
  cumple        integer not null,
  primary key (auditoria_id, fecha)
);

-- ---------- Bitácora (solo inserción, escrita por triggers) ----------
create table public.bitacora (
  id            bigserial primary key,
  tabla         text not null,
  registro_id   text,
  auditoria_id  uuid,
  accion        text not null,
  antes         jsonb,
  despues       jsonb,
  usuario_id    uuid,
  fecha         timestamptz not null default now()
);

-- ---------- Índices ----------
create index on public.plantas (empresa_id);
create index on public.auditoria_miembros (usuario_id);
create index on public.activos (auditoria_id);
create index on public.preguntas (auditoria_id);
create index on public.respuestas_historial (pregunta_id);
create index on public.hallazgos (auditoria_id);
create index on public.riesgos (auditoria_id);
create index on public.acciones_tratamiento (riesgo_id);
create index on public.evidencias (auditoria_id);
create index on public.campanas_phishing (auditoria_id);
create index on public.bitacora (auditoria_id, fecha desc);
create index on public.bitacora (fecha desc);
