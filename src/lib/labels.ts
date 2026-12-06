import type { Database } from '@/types/database'

type E = Database['public']['Enums']
export type RolUsuario = E['rol_usuario']
export type RolMiembro = E['rol_miembro']
export type EstadoAuditoria = E['estado_auditoria']
export type FuenteDato = E['fuente_dato']
export type TipoActivo = E['tipo_activo']
export type NivelCriticidad = E['nivel_criticidad']
export type ValorRespuesta = E['valor_respuesta']
export type EstadoHallazgo = E['estado_hallazgo']
export type NivelRiesgo = E['nivel_riesgo']
export type TratamientoRiesgo = E['tratamiento_riesgo']
export type EstadoRiesgo = E['estado_riesgo']
export type EstadoAccion = E['estado_accion']

export const ROL_USUARIO: Record<RolUsuario, string> = {
  admin: 'Administrador',
  auditor: 'Auditor',
  consulta: 'Consulta',
}

export const ROL_MIEMBRO: Record<RolMiembro, string> = {
  lider: 'Líder',
  auditor: 'Auditor',
  lector: 'Lector',
}

export const ESTADO_AUDITORIA: Record<EstadoAuditoria, string> = {
  planificacion: 'Planificación',
  en_proceso: 'En proceso',
  en_revision: 'En revisión',
  finalizada: 'Finalizada',
}

export const FUENTE_DATO: Record<FuenteDato, { label: string; ayuda: string }> = {
  reportado: { label: 'Reportado', ayuda: 'Información proporcionada por la empresa, sin evidencia verificada.' },
  comprobado: { label: 'Comprobado', ayuda: 'Verificado por el auditor con evidencia.' },
  demostracion: { label: 'Demostración', ayuda: 'Dato ficticio para demostrar el sistema. No es un resultado real.' },
}

export const TIPO_ACTIVO: Record<TipoActivo, string> = {
  servidor: 'Servidor',
  computadora: 'Computadora',
  impresora: 'Impresora',
  red: 'Red',
  seguridad: 'Seguridad',
  software: 'Software',
  otro: 'Otro',
}

export const CRITICIDAD: Record<NivelCriticidad, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
  critica: 'Crítica',
}

export const RESPUESTA: Record<ValorRespuesta, string> = {
  cumple: 'Cumple',
  no_cumple: 'No cumple',
  en_proceso: 'En proceso',
  no_aplica: 'No aplica',
}

export const ESTADO_HALLAZGO: Record<EstadoHallazgo, string> = {
  borrador: 'Pendiente de validación',
  validado: 'Validado',
  en_tratamiento: 'En tratamiento',
  cerrado: 'Cerrado',
}

export const NIVEL_RIESGO: Record<NivelRiesgo, string> = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
  critico: 'Crítico',
}

/** Colores de la paleta de estado. Nunca se usan solos: siempre con etiqueta de texto. */
export const COLOR_RIESGO: Record<NivelRiesgo, string> = {
  bajo: '#0aac23',
  medio: '#fbb315',
  alto: '#f18a59',
  critico: '#dc3c3d',
}

export const NIVELES_RIESGO: NivelRiesgo[] = ['critico', 'alto', 'medio', 'bajo']

export const TRATAMIENTO: Record<TratamientoRiesgo, string> = {
  mitigar: 'Mitigar',
  transferir: 'Transferir',
  aceptar: 'Aceptar',
  evitar: 'Evitar',
}

export const ESTADO_RIESGO: Record<EstadoRiesgo, string> = {
  pendiente_validacion: 'Pendiente de validación',
  validado: 'Validado',
  en_tratamiento: 'En tratamiento',
  cerrado: 'Cerrado',
}

export const ESTADO_ACCION: Record<EstadoAccion, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  completada: 'Completada',
  cancelada: 'Cancelada',
}

export type TipoOrganizacion = E['tipo_organizacion']

export const TIPO_ORGANIZACION: Record<TipoOrganizacion, { label: string; ayuda: string }> = {
  pyme: { label: 'Pyme', ayuda: 'Pequeña o mediana empresa con TI básica o tercerizada.' },
  educativa: { label: 'Institución educativa', ayuda: 'Escuela, colegio o universidad: datos de estudiantes, laboratorios y plataformas.' },
  establecida: { label: 'Empresa establecida', ayuda: 'Organización mediana o grande con área de TI formal.' },
}

export const TIPO_EVIDENCIA: Record<string, string> = {
  fotografia: 'Fotografía',
  documento: 'Documento',
  captura: 'Captura de pantalla',
  entrevista: 'Entrevista / acta',
  registro: 'Registro del sistema',
  otro: 'Otro',
}
