# Despliegue de AutoAudit 365 en la nube

Esta guía publica la aplicación usando dos servicios con plan gratuito:

- **Supabase Cloud**: base de datos, autenticación y almacenamiento de evidencias.
- **Vercel**: aloja la aplicación web (archivos estáticos generados con `npm run build`).

Tiempo estimado: 30–45 minutos.

> **Regla de seguridad.** En el frontend y en Vercel solo se usa la **clave pública** de Supabase
> (`sb_publishable_…`, antes llamada *anon key*). La clave secreta (`sb_secret_…` / *service_role*)
> **nunca** se copia al proyecto, a Vercel ni a GitHub.

---

## 1. Crear el proyecto en Supabase

1. Entre a <https://supabase.com/dashboard> y cree una cuenta (o use la de su equipo).
2. **New project**:
   - *Name*: `autoaudit-365`
   - *Database password*: genere una contraseña fuerte y guárdela en un gestor de contraseñas.
   - *Region*: la más cercana a los usuarios (para Honduras, una región de Estados Unidos, p. ej. *East US*).
3. Espere a que el proyecto termine de crearse.
4. Anote dos datos en **Project Settings → API Keys** (o *Data API*):
   - **Project URL**: `https://<referencia>.supabase.co`
   - **Publishable key**: `sb_publishable_…`
5. Anote también la **referencia del proyecto** (*Project ID*), que aparece en la URL del panel.

## 2. Subir la estructura de la base de datos

Desde la carpeta del proyecto, en una terminal:

```bash
npx supabase login                               # abre el navegador para autorizar la CLI
npx supabase link --project-ref <referencia>     # pide la contraseña de la base de datos
npx supabase db push --remote                    # aplica las migraciones al proyecto en la nube
```

> **Importante:** con la CLI 3.x, `db push` sin `--remote` actúa sobre la base **local**. Use siempre
> `--remote` para la nube.

`db push --remote` crea las tablas, las políticas de seguridad (RLS), las funciones, la bitácora, el bucket
privado `evidencias` y el catálogo (controles ISO/COBIT, categorías y las 4 plantillas base).

> **No use `--include-seed`.** El archivo `supabase/seed.sql` crea usuarios de prueba con contraseñas
> públicas (`Admin12345`, etc.) y es solo para desarrollo local.

Compruebe en el panel:

- **Table Editor**: existen las tablas `auditorias`, `preguntas`, `hallazgos`…
- **Storage**: existe el bucket `evidencias` marcado como privado.
- **Advisors → Security Advisor**: no debe aparecer ninguna tabla sin RLS.

## 3. Configurar la autenticación

En **Authentication** del panel de Supabase:

| Dónde | Valor | Motivo |
|---|---|---|
| URL Configuration → *Site URL* | La URL de Vercel (paso 6). Puede volver a este punto al terminar. | Enlaces de los correos de Supabase |
| URL Configuration → *Redirect URLs* | La misma URL de Vercel | Ídem |
| Sign In / Providers → Email → *Minimum password length* | `8` | Igual que en local |
| Sign In / Providers → Email → *Password requirements* | Letras y dígitos | Igual que en local |
| Sign In / Providers → Email → *Confirm email* | **Desactivado** (ver nota) | Las cuentas las crea el administrador |

**Sobre la confirmación por correo.** El servidor de correo incluido en Supabase tiene un límite de
envío muy bajo y está pensado solo para pruebas. Como en AutoAudit 365 las cuentas las crea el
administrador con una contraseña temporal, se recomienda **desactivar** *Confirm email*. Si la
organización quiere confirmación por correo, primero debe configurar su propio servidor SMTP en
*Authentication → Emails → SMTP Settings*.

## 4. Crear la cuenta de administrador

El **primer usuario** que se registra en el sistema se convierte en administrador; los siguientes
entran como *Consulta*. Por eso, cree su cuenta de inmediato y antes de compartir la URL:

1. En el panel: **Authentication → Users → Add user → Create new user**.
2. Indique su correo y una contraseña fuerte, y marque **Auto Confirm User**.
3. Verifique en **Table Editor → perfiles** que su usuario tiene `rol = admin`.

> El registro público de Supabase queda habilitado porque el administrador lo usa para crear cuentas
> desde la app (sin clave secreta). Cualquier cuenta creada por otra vía entra como *Consulta*, sin
> auditorías asignadas, y por lo tanto no ve ningún dato hasta que un administrador se las asigne.

## 5. Publicar la aplicación en Vercel

### Opción A (recomendada): desde GitHub

1. Cree un repositorio **privado** en GitHub y suba el proyecto:
   ```bash
   git init
   git add .
   git commit -m "AutoAudit 365"
   git branch -M main
   git remote add origin https://github.com/<usuario>/autoaudit-365.git
   git push -u origin main
   ```
   El archivo `.gitignore` ya excluye `.env.local`, `node_modules` y `dist`. Antes de subir, revise con
   `git status` que **no** aparezca ningún archivo `.env`.
2. En <https://vercel.com/new> importe el repositorio. Vercel detecta Vite y lee `vercel.json`.
3. En **Environment Variables** agregue:
   - `VITE_SUPABASE_URL` = Project URL del paso 1
   - `VITE_SUPABASE_ANON_KEY` = Publishable key del paso 1
4. **Deploy**. Al terminar obtendrá una URL como `https://autoaudit-365.vercel.app`.

### Opción B: desde la terminal, sin GitHub

```bash
npx vercel login
npx vercel                      # primera vez: crea el proyecto
npx vercel env add VITE_SUPABASE_URL
npx vercel env add VITE_SUPABASE_ANON_KEY
npx vercel --prod
```

### Qué aporta `vercel.json`

- Redirige cualquier ruta (`/riesgos`, `/informes`…) a la aplicación, para que recargar la página no dé error 404.
- Añade cabeceras de seguridad: política de contenido (CSP), protección contra *clickjacking*,
  `nosniff` y HSTS. La CSP permite `wasm-unsafe-eval` porque el generador de PDF usa WebAssembly.

Estas mismas cabeceras se aplican en local con `npm run build` seguido de `npm run preview`, y así se
probó la versión compilada.

## 6. Ajustes finales

1. Vuelva a Supabase → **Authentication → URL Configuration** y ponga la URL de Vercel como *Site URL*
   y en *Redirect URLs*.
2. Entre a la URL de Vercel con la cuenta de administrador.
3. **Auditorías → Cargar demostración** crea la auditoría de ejemplo de Empire Electronics, marcada
   como *Demostración*. Hágalo solo si la va a presentar; se puede eliminar después.
4. **Usuarios y roles → Nuevo usuario** para crear las cuentas del equipo (Auditor o Consulta).
   Cada persona debe cambiar su contraseña temporal en *menú de usuario → Cambiar contraseña*.
5. En el detalle de cada auditoría, asigne a cada persona al equipo con su rol (líder, auditor o lector).

## 7. Verificación después del despliegue

- [ ] Iniciar sesión como administrador, auditor y consulta.
- [ ] El usuario Consulta no ve botones de edición, ni la sección Usuarios.
- [ ] Responder una pregunta con «No cumple» genera un hallazgo pendiente de validación.
- [ ] Subir una evidencia (imagen o PDF) y abrirla.
- [ ] Exportar e importar el checklist en Excel.
- [ ] Descargar el informe en PDF y en Word.
- [ ] La Bitácora muestra las acciones anteriores.
- [ ] Recargar la página estando en `/riesgos` no da error.
- [ ] En las herramientas del navegador (F12 → Consola) no aparecen errores de *Content Security Policy*.

## 8. Operación y límites del plan gratuito

- **Pausa por inactividad**: Supabase pausa los proyectos gratuitos que pasan varios días sin uso.
  Entre al panel unos días antes de la presentación y reactívelo si fuera necesario.
- **Copias de seguridad**: el plan gratuito no ofrece restauración a un punto en el tiempo. Para
  guardar una copia manual:
  ```bash
  npx supabase db dump --remote -f respaldo-esquema.sql
  npx supabase db dump --remote --data-only -f respaldo-datos.sql
  ```
  Los archivos de evidencia se descargan desde *Storage*. Guarde las copias fuera del repositorio:
  contienen datos de la auditoría.
- **Cambios futuros en la base de datos**: cree una migración nueva en `supabase/migrations`,
  pruébela en local (`npm run db:reset`) y luego ejecute `npx supabase db push --remote`.
- **Restablecer contraseñas**: sin SMTP propio no hay correo de recuperación. Un administrador puede
  desactivar la cuenta afectada y crear una nueva, o restablecerla desde el panel de Supabase
  (*Authentication → Users*).
- **Pruebas automáticas**: `npm run test:rls` y las pruebas e2e están configuradas para el entorno
  local; no las ejecute contra la base de datos en la nube (crean y borran datos).
