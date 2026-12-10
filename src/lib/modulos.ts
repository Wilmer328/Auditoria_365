/**
 * Carga diferida de módulos tolerante a nuevas publicaciones.
 *
 * Cuando se publica una versión nueva, los archivos de la anterior dejan de existir. Una pestaña abierta desde antes
 * pide el archivo viejo y falla ("Failed to fetch dynamically imported module"). En ese caso se recarga la página una
 * vez para obtener la versión vigente; si vuelve a fallar enseguida no se recarga otra vez (evita bucles) y se informa.
 */
const CLAVE = 'autoaudit-recarga-version'
const ESPERA_MS = 30_000

export const MENSAJE_VERSION_NUEVA =
  'Se publicó una versión nueva de la aplicación. La página se está recargando; vuelva a intentarlo en unos segundos.'

export function esErrorDeVersion(e: unknown) {
  const m = e instanceof Error ? e.message : String(e)
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(m)
}

/** Recarga la página una sola vez por ventana de 30 s. Devuelve false si ya se intentó hace poco. */
export function recargarPorVersionNueva() {
  try {
    const ultima = Number(sessionStorage.getItem(CLAVE) ?? 0)
    if (Date.now() - ultima < ESPERA_MS) return false
    sessionStorage.setItem(CLAVE, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}

export async function importar<T>(cargar: () => Promise<T>): Promise<T> {
  try {
    return await cargar()
  } catch (e) {
    if (esErrorDeVersion(e)) {
      if (recargarPorVersionNueva()) throw new Error(MENSAJE_VERSION_NUEVA)
      throw new Error('No se pudo cargar un componente de la aplicación. Recargue la página (Ctrl + F5) e inténtelo de nuevo.')
    }
    throw e
  }
}
