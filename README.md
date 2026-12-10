# AutoAudit 365

Plataforma web para automatizar actividades repetitivas de una auditoría informática
(ISO/IEC 27001:2022 complementada con COBIT 2019). Proyecto académico · CEUTEC Honduras.

> Los datos de la auditoría de Empire Electronics incluidos en el sistema son **de demostración**.
> Cada dato indica su origen: **Reportado** (informado por la empresa, sin verificar),
> **Comprobado** (verificado con evidencia) o **Demostración** (ficticio).

**Documentación:** [Manual de usuario](docs/MANUAL_USUARIO.md) (cómo se usa con cada rol) ·
[Guía de despliegue](docs/DESPLIEGUE.md) (Supabase Cloud + Vercel).

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, Lucide, Recharts |
| Datos y formularios | TanStack Query, React Hook Form, Zod |
| Backend | Supabase: PostgreSQL, Auth, Storage, Row Level Security |
| Pruebas | Vitest (motor de cálculo), prueba de integración RLS, Playwright (capturas) |

## Requisitos

- Node.js 20 o superior
- Docker Desktop (para Supabase local)

## Ejecutar en local

```bash
npm install
npm run db:start      # levanta Supabase local, aplica migraciones y datos demo
npm run dev           # http://localhost:5173
```

Usuarios de prueba (solo en local):

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@autoaudit.local | Admin12345 |
| Auditor | auditor@autoaudit.local | Auditor12345 |
| Consulta | consulta@autoaudit.local | Consulta12345 |

Supabase Studio (explorar la base de datos): http://127.0.0.1:54323

## Pruebas

```bash
npm test              # pruebas unitarias del motor (cumplimiento, riesgos, indicadores)
npm run test:rls      # pruebas de seguridad contra Supabase local (requiere db:start)
npm run test:e2e      # flujo completo del auditor en el navegador (requiere db:start y dev)
npm run test:informes # hallazgos, riesgos, tratamiento e informes PDF/Word (requiere db:start y dev)
npm run test:modulos  # activos, phishing, bitácora, usuarios, plantillas e integraciones (requiere db:start y dev)
```

## Comandos de base de datos

| Comando | Uso |
|---|---|
| `npm run db:start` / `db:stop` | Iniciar / detener Supabase local |
| `npm run db:reset` | Recrear la base de datos desde cero (migraciones + seed) |
| `npm run db:types` | Regenerar `src/types/database.ts` tras cambiar el esquema |

## Estructura

```
supabase/migrations/   Esquema, triggers, RLS, vistas, catálogo ISO/COBIT y función demo
supabase/seed.sql      Usuarios de prueba (solo local)
src/app/               Router y layout (sidebar, barra superior)
src/components/        Componentes de interfaz reutilizables
src/features/          Un módulo por carpeta (auth, auditorias, dashboard, …)
src/lib/engine/        Motor de cálculo puro y probado (cumplimiento, riesgo, indicadores)
tests/                 Prueba de RLS y script de capturas
```

## Tipos de organización y plantillas

| Plantilla | Tipo | Enfoque |
|---|---|---|
| Pyme · Controles esenciales | Pyme | Controles básicos y proporcionales |
| Institución educativa | Educativa | Datos de estudiantes, laboratorios, LMS, red estudiantil |
| Empresa establecida · ISO 27001:2022 | Establecida | Cobertura amplia del Anexo A |
| ISO 27001:2022 · Planta de producción | Establecida | Manufactura y líneas de producción |

Al crear una auditoría se recomienda la plantilla según el tipo de organización. También se puede iniciar vacío e importar un Excel propio.

## Checklist en Excel

Checklist → **Excel**: exportar (con respuestas), importar o descargar el formato vacío. Al importar, las preguntas con el mismo ID o texto actualizan su respuesta y observación; las demás se agregan. Las respuestas «No cumple» generan hallazgos y riesgos en borrador.

## Informes PDF y Word

Menú **Informes**: elija las opciones y pulse *Descargar PDF* o *Descargar Word*. El documento se genera en el
navegador con los datos vigentes de la auditoría activa y cada emisión queda registrada (tabla `informes_generados` y bitácora).

- Secciones: portada, datos generales, objetivos, alcance, metodología (fórmulas y escala), resumen ejecutivo,
  resultados del checklist con gráfico, hallazgos (condición/criterio/causa/efecto), matriz y registro de riesgos,
  recomendaciones, plan de tratamiento, campañas de phishing (si hay), conclusiones y **firmas y aprobación**;
  anexos opcionales del checklist completo y del registro de evidencias, y anexo del catálogo de controles referenciados.
- **Firmas**: bloque del equipo auditor (líderes y auditores del equipo de la auditoría) y 3 filas para el personal de la
  organización (nombre y cargo opcionales en la pantalla de Informes; lo vacío queda para llenar a mano).
- **Códigos con descripción**: cada control se muestra como `código – descripción` (p. ej. `A.5.16 – Gestión de
  identidades`) y cada hallazgo indica su objetivo COBIT 2019 relacionado.
- Por defecto **solo se incluye lo validado**. Si se incluyen borradores, se marcan y la portada lo advierte.
- Si el resumen ejecutivo o las conclusiones no se redactaron (detalle de la auditoría), se genera un texto
  automático **señalado como tal** para que el auditor lo revise.
- Las auditorías de demostración llevan marca de agua (PDF) y aviso en encabezado y pie (PDF y Word).

## Módulos complementarios

- **Activos**: inventario del alcance. Un activo solo se marca *caracterizado* si su función fue identificada por el
  auditor; el resto aparece como "Pendiente de caracterización" (también en el informe).
- **Simulación de phishing**: registro de campañas ejecutadas con una herramienta externa. La app no envía correos.
  Las campañas no ficticias exigen referencia de autorización y los totales nunca mezclan datos de demostración.
- **Usuarios y roles** (solo admin): alta de cuentas con contraseña temporal, cambio de rol y desactivación. Se usa el
  registro público de Supabase con la clave pública (sin claves secretas); siempre queda al menos un admin activo.
- **Bitácora**: registro automático de cambios (quién, cuándo, antes → después), con filtros y exportación a Excel.
- **Plantillas**: las 4 plantillas base están protegidas; se duplican para adaptarlas.
- **Integraciones**: página informativa. No hay conexiones configuradas ni simuladas.

## Despliegue en la nube

Guía paso a paso (Supabase Cloud + Vercel): [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).
Para probar localmente la versión compilada con las cabeceras de seguridad de producción: `npm run build` y `npm run preview`.

## Reglas de cálculo

- **Cumplimiento** = (Cumple + peso × En proceso) ÷ (Cumple + No cumple + En proceso).
  Se excluyen "No aplica" y las preguntas sin responder. El peso de "En proceso" es 0 por defecto (tabla `parametros`).
- **Riesgo** = Probabilidad × Impacto (1–5): 1–4 Bajo · 5–9 Medio · 10–15 Alto · 16–25 Crítico.
- **Motor de sugerencias**: una respuesta "No cumple" crea un hallazgo en borrador y un riesgo
  "pendiente de validación". El auditor los valida o ajusta; nada sugerido llega al informe sin revisión.

## Seguridad

- En el frontend solo se usa la clave pública de Supabase. **Nunca** coloque la clave `service_role` en `.env.local`.
- Los permisos se aplican en la base de datos mediante RLS: admin (todo), auditor (sus auditorías), consulta (solo lectura).
- La bitácora y el historial de respuestas los escriben triggers; nadie puede modificarlos ni borrarlos desde la API.
