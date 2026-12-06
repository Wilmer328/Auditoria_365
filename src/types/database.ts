
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "acciones_tratamiento": {
                  Row: {
                    "accion": string,"auditoria_id": string,"avance": number,"created_at": string,"estado": Database["public"]['Enums']["estado_accion"],"fecha_limite": string | null,"id": string,"notas": string | null,"responsable": string | null,"riesgo_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"auditoria_id": string,"avance"?: number,"created_at"?: string,"estado"?: Database["public"]['Enums']["estado_accion"],"fecha_limite"?: string | null,"id"?: string,"notas"?: string | null,"responsable"?: string | null,"riesgo_id": string,"updated_at"?: string
                  }
                  Update: {
                    "accion"?: string,"auditoria_id"?: string,"avance"?: number,"created_at"?: string,"estado"?: Database["public"]['Enums']["estado_accion"],"fecha_limite"?: string | null,"id"?: string,"notas"?: string | null,"responsable"?: string | null,"riesgo_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "acciones_tratamiento_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "acciones_tratamiento_riesgo_id_fkey"
      columns: ["riesgo_id"]
isOneToOne: false
      referencedRelation: "riesgos"
      referencedColumns: ["id"]
    }
                  ]
                },"activos": {
                  Row: {
                    "auditoria_id": string,"cantidad": number | null,"caracterizado": boolean,"creado_por": string | null,"created_at": string,"criticidad": Database["public"]['Enums']["nivel_criticidad"] | null,"descripcion": string | null,"fuente_dato": Database["public"]['Enums']["fuente_dato"],"funcion": string | null,"id": string,"nombre": string,"responsable": string | null,"tipo": Database["public"]['Enums']["tipo_activo"],"ubicacion": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"cantidad"?: number | null,"caracterizado"?: boolean,"creado_por"?: string | null,"created_at"?: string,"criticidad"?: Database["public"]['Enums']["nivel_criticidad"] | null,"descripcion"?: string | null,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"funcion"?: string | null,"id"?: string,"nombre": string,"responsable"?: string | null,"tipo": Database["public"]['Enums']["tipo_activo"],"ubicacion"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "auditoria_id"?: string,"cantidad"?: number | null,"caracterizado"?: boolean,"creado_por"?: string | null,"created_at"?: string,"criticidad"?: Database["public"]['Enums']["nivel_criticidad"] | null,"descripcion"?: string | null,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"funcion"?: string | null,"id"?: string,"nombre"?: string,"responsable"?: string | null,"tipo"?: Database["public"]['Enums']["tipo_activo"],"ubicacion"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activos_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activos_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"auditoria_miembros": {
                  Row: {
                    "auditoria_id": string,"created_at": string,"rol_en_auditoria": Database["public"]['Enums']["rol_miembro"],"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"created_at"?: string,"rol_en_auditoria"?: Database["public"]['Enums']["rol_miembro"],"usuario_id": string
                  }
                  Update: {
                    "auditoria_id"?: string,"created_at"?: string,"rol_en_auditoria"?: Database["public"]['Enums']["rol_miembro"],"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditoria_miembros_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditoria_miembros_usuario_id_fkey"
      columns: ["usuario_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"auditorias": {
                  Row: {
                    "alcance": string | null,"areas": string | null,"auditor_responsable": string | null,"codigo": string | null,"conclusiones": string | null,"creado_por": string | null,"created_at": string,"empresa_id": string,"es_demo": boolean,"estado": Database["public"]['Enums']["estado_auditoria"],"fecha_fin": string | null,"fecha_inicio": string | null,"id": string,"metodologia": string,"objetivos": string | null,"personal_auditado": string | null,"planta_id": string | null,"resumen_ejecutivo": string | null,"titulo": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alcance"?: string | null,"areas"?: string | null,"auditor_responsable"?: string | null,"codigo"?: string | null,"conclusiones"?: string | null,"creado_por"?: string | null,"created_at"?: string,"empresa_id": string,"es_demo"?: boolean,"estado"?: Database["public"]['Enums']["estado_auditoria"],"fecha_fin"?: string | null,"fecha_inicio"?: string | null,"id"?: string,"metodologia"?: string,"objetivos"?: string | null,"personal_auditado"?: string | null,"planta_id"?: string | null,"resumen_ejecutivo"?: string | null,"titulo": string,"updated_at"?: string
                  }
                  Update: {
                    "alcance"?: string | null,"areas"?: string | null,"auditor_responsable"?: string | null,"codigo"?: string | null,"conclusiones"?: string | null,"creado_por"?: string | null,"created_at"?: string,"empresa_id"?: string,"es_demo"?: boolean,"estado"?: Database["public"]['Enums']["estado_auditoria"],"fecha_fin"?: string | null,"fecha_inicio"?: string | null,"id"?: string,"metodologia"?: string,"objetivos"?: string | null,"personal_auditado"?: string | null,"planta_id"?: string | null,"resumen_ejecutivo"?: string | null,"titulo"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "auditorias_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditorias_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "auditorias_planta_id_fkey"
      columns: ["planta_id"]
isOneToOne: false
      referencedRelation: "plantas"
      referencedColumns: ["id"]
    }
                  ]
                },"bitacora": {
                  Row: {
                    "accion": string,"antes": Json | null,"auditoria_id": string | null,"despues": Json | null,"fecha": string,"id": number,"registro_id": string | null,"tabla": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"antes"?: Json | null,"auditoria_id"?: string | null,"despues"?: Json | null,"fecha"?: string,"id"?: number,"registro_id"?: string | null,"tabla": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "accion"?: string,"antes"?: Json | null,"auditoria_id"?: string | null,"despues"?: Json | null,"fecha"?: string,"id"?: number,"registro_id"?: string | null,"tabla"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"campanas_phishing": {
                  Row: {
                    "auditoria_id": string,"clics": number,"created_at": string,"enviados": number,"fecha": string,"fuente_dato": Database["public"]['Enums']["fuente_dato"],"id": string,"nombre": string,"participantes": number,"plataforma": string | null,"referencia_autorizacion": string | null,"reportados": number,"resultados": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"clics"?: number,"created_at"?: string,"enviados"?: number,"fecha": string,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"id"?: string,"nombre": string,"participantes"?: number,"plataforma"?: string | null,"referencia_autorizacion"?: string | null,"reportados"?: number,"resultados"?: string | null
                  }
                  Update: {
                    "auditoria_id"?: string,"clics"?: number,"created_at"?: string,"enviados"?: number,"fecha"?: string,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"id"?: string,"nombre"?: string,"participantes"?: number,"plataforma"?: string | null,"referencia_autorizacion"?: string | null,"reportados"?: number,"resultados"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "campanas_phishing_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    }
                  ]
                },"categorias": {
                  Row: {
                    "descripcion": string | null,"id": string,"nombre": string,"orden": number
                  }
                  ComputedFields: never
                  Insert: {
                    "descripcion"?: string | null,"id"?: string,"nombre": string,"orden"?: number
                  }
                  Update: {
                    "descripcion"?: string | null,"id"?: string,"nombre"?: string,"orden"?: number
                  }
                  Relationships: [
                    
                  ]
                },"control_mapeos": {
                  Row: {
                    "cobit_id": string,"iso_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cobit_id": string,"iso_id": string
                  }
                  Update: {
                    "cobit_id"?: string,"iso_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "control_mapeos_cobit_id_fkey"
      columns: ["cobit_id"]
isOneToOne: false
      referencedRelation: "controles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "control_mapeos_iso_id_fkey"
      columns: ["iso_id"]
isOneToOne: false
      referencedRelation: "controles"
      referencedColumns: ["id"]
    }
                  ]
                },"controles": {
                  Row: {
                    "codigo": string,"id": string,"marco": string,"tema": string,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"id"?: string,"marco": string,"tema": string,"titulo": string
                  }
                  Update: {
                    "codigo"?: string,"id"?: string,"marco"?: string,"tema"?: string,"titulo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cumplimiento_snapshots": {
                  Row: {
                    "auditoria_id": string,"cumple": number,"evaluadas": number,"fecha": string,"pct": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"cumple": number,"evaluadas": number,"fecha": string,"pct"?: number | null
                  }
                  Update: {
                    "auditoria_id"?: string,"cumple"?: number,"evaluadas"?: number,"fecha"?: string,"pct"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cumplimiento_snapshots_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    }
                  ]
                },"empresas": {
                  Row: {
                    "creado_por": string | null,"created_at": string,"id": string,"nombre": string,"notas": string | null,"pais": string | null,"sector": string | null,"tipo_organizacion": Database["public"]['Enums']["tipo_organizacion"]
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_por"?: string | null,"created_at"?: string,"id"?: string,"nombre": string,"notas"?: string | null,"pais"?: string | null,"sector"?: string | null,"tipo_organizacion"?: Database["public"]['Enums']["tipo_organizacion"]
                  }
                  Update: {
                    "creado_por"?: string | null,"created_at"?: string,"id"?: string,"nombre"?: string,"notas"?: string | null,"pais"?: string | null,"sector"?: string | null,"tipo_organizacion"?: Database["public"]['Enums']["tipo_organizacion"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "empresas_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"evidencia_hallazgos": {
                  Row: {
                    "evidencia_id": string,"hallazgo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "evidencia_id": string,"hallazgo_id": string
                  }
                  Update: {
                    "evidencia_id"?: string,"hallazgo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidencia_hallazgos_evidencia_id_fkey"
      columns: ["evidencia_id"]
isOneToOne: false
      referencedRelation: "evidencias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidencia_hallazgos_hallazgo_id_fkey"
      columns: ["hallazgo_id"]
isOneToOne: false
      referencedRelation: "hallazgos"
      referencedColumns: ["id"]
    }
                  ]
                },"evidencia_preguntas": {
                  Row: {
                    "evidencia_id": string,"pregunta_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "evidencia_id": string,"pregunta_id": string
                  }
                  Update: {
                    "evidencia_id"?: string,"pregunta_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidencia_preguntas_evidencia_id_fkey"
      columns: ["evidencia_id"]
isOneToOne: false
      referencedRelation: "evidencias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidencia_preguntas_pregunta_id_fkey"
      columns: ["pregunta_id"]
isOneToOne: false
      referencedRelation: "preguntas"
      referencedColumns: ["id"]
    }
                  ]
                },"evidencias": {
                  Row: {
                    "archivo_nombre": string | null,"archivo_path": string | null,"archivo_tamano": number | null,"archivo_tipo": string | null,"auditoria_id": string,"codigo": string,"control_id": string | null,"created_at": string,"descripcion": string | null,"fecha_obtencion": string,"fuente_dato": Database["public"]['Enums']["fuente_dato"],"id": string,"numero": number,"responsable": string | null,"subida_por": string | null,"tipo": string,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archivo_nombre"?: string | null,"archivo_path"?: string | null,"archivo_tamano"?: number | null,"archivo_tipo"?: string | null,"auditoria_id": string,"codigo"?: string,"control_id"?: string | null,"created_at"?: string,"descripcion"?: string | null,"fecha_obtencion"?: string,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"id"?: string,"numero"?: number,"responsable"?: string | null,"subida_por"?: string | null,"tipo"?: string,"titulo": string
                  }
                  Update: {
                    "archivo_nombre"?: string | null,"archivo_path"?: string | null,"archivo_tamano"?: number | null,"archivo_tipo"?: string | null,"auditoria_id"?: string,"codigo"?: string,"control_id"?: string | null,"created_at"?: string,"descripcion"?: string | null,"fecha_obtencion"?: string,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"id"?: string,"numero"?: number,"responsable"?: string | null,"subida_por"?: string | null,"tipo"?: string,"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidencias_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidencias_control_id_fkey"
      columns: ["control_id"]
isOneToOne: false
      referencedRelation: "controles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidencias_subida_por_fkey"
      columns: ["subida_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hallazgos": {
                  Row: {
                    "auditoria_id": string,"causa": string | null,"codigo": string,"condicion": string | null,"control_id": string | null,"creado_por": string | null,"created_at": string,"criterio": string | null,"efecto": string | null,"estado": Database["public"]['Enums']["estado_hallazgo"],"fuente_dato": Database["public"]['Enums']["fuente_dato"],"id": string,"numero": number,"origen": Database["public"]['Enums']["origen_registro"],"pregunta_id": string | null,"recomendacion": string | null,"responsable": string | null,"titulo": string,"updated_at": string,"validado_en": string | null,"validado_por": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"causa"?: string | null,"codigo"?: string,"condicion"?: string | null,"control_id"?: string | null,"creado_por"?: string | null,"created_at"?: string,"criterio"?: string | null,"efecto"?: string | null,"estado"?: Database["public"]['Enums']["estado_hallazgo"],"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"id"?: string,"numero"?: number,"origen"?: Database["public"]['Enums']["origen_registro"],"pregunta_id"?: string | null,"recomendacion"?: string | null,"responsable"?: string | null,"titulo": string,"updated_at"?: string,"validado_en"?: string | null,"validado_por"?: string | null
                  }
                  Update: {
                    "auditoria_id"?: string,"causa"?: string | null,"codigo"?: string,"condicion"?: string | null,"control_id"?: string | null,"creado_por"?: string | null,"created_at"?: string,"criterio"?: string | null,"efecto"?: string | null,"estado"?: Database["public"]['Enums']["estado_hallazgo"],"fuente_dato"?: Database["public"]['Enums']["fuente_dato"],"id"?: string,"numero"?: number,"origen"?: Database["public"]['Enums']["origen_registro"],"pregunta_id"?: string | null,"recomendacion"?: string | null,"responsable"?: string | null,"titulo"?: string,"updated_at"?: string,"validado_en"?: string | null,"validado_por"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "hallazgos_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hallazgos_control_id_fkey"
      columns: ["control_id"]
isOneToOne: false
      referencedRelation: "controles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hallazgos_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hallazgos_pregunta_id_fkey"
      columns: ["pregunta_id"]
isOneToOne: true
      referencedRelation: "preguntas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hallazgos_validado_por_fkey"
      columns: ["validado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"informes_generados": {
                  Row: {
                    "auditoria_id": string,"created_at": string,"formato": string,"generado_por": string | null,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"created_at"?: string,"formato": string,"generado_por"?: string | null,"id"?: string
                  }
                  Update: {
                    "auditoria_id"?: string,"created_at"?: string,"formato"?: string,"generado_por"?: string | null,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "informes_generados_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "informes_generados_generado_por_fkey"
      columns: ["generado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"parametros": {
                  Row: {
                    "actualizado_en": string,"id": number,"peso_en_proceso": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"id"?: number,"peso_en_proceso"?: number
                  }
                  Update: {
                    "actualizado_en"?: string,"id"?: number,"peso_en_proceso"?: number
                  }
                  Relationships: [
                    
                  ]
                },"perfiles": {
                  Row: {
                    "activo": boolean,"created_at": string,"email": string | null,"id": string,"nombre": string,"rol": Database["public"]['Enums']["rol_usuario"]
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"email"?: string | null,"id": string,"nombre": string,"rol"?: Database["public"]['Enums']["rol_usuario"]
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"email"?: string | null,"id"?: string,"nombre"?: string,"rol"?: Database["public"]['Enums']["rol_usuario"]
                  }
                  Relationships: [
                    
                  ]
                },"plantas": {
                  Row: {
                    "created_at": string,"empresa_id": string,"id": string,"nombre": string,"notas": string | null,"ubicacion": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"empresa_id": string,"id"?: string,"nombre": string,"notas"?: string | null,"ubicacion"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"empresa_id"?: string,"id"?: string,"nombre"?: string,"notas"?: string | null,"ubicacion"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plantas_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"plantilla_preguntas": {
                  Row: {
                    "amenaza": string | null,"categoria_id": string,"control_id": string | null,"guia": string | null,"hallazgo_titulo": string | null,"id": string,"imp_sugerido": number | null,"orden": number,"plantilla_id": string,"prob_sugerida": number | null,"recomendacion": string | null,"texto": string,"vulnerabilidad": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amenaza"?: string | null,"categoria_id": string,"control_id"?: string | null,"guia"?: string | null,"hallazgo_titulo"?: string | null,"id"?: string,"imp_sugerido"?: number | null,"orden"?: number,"plantilla_id": string,"prob_sugerida"?: number | null,"recomendacion"?: string | null,"texto": string,"vulnerabilidad"?: string | null
                  }
                  Update: {
                    "amenaza"?: string | null,"categoria_id"?: string,"control_id"?: string | null,"guia"?: string | null,"hallazgo_titulo"?: string | null,"id"?: string,"imp_sugerido"?: number | null,"orden"?: number,"plantilla_id"?: string,"prob_sugerida"?: number | null,"recomendacion"?: string | null,"texto"?: string,"vulnerabilidad"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plantilla_preguntas_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plantilla_preguntas_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "v_cumplimiento_categoria"
      referencedColumns: ["categoria_id"]
    },{
      foreignKeyName: "plantilla_preguntas_control_id_fkey"
      columns: ["control_id"]
isOneToOne: false
      referencedRelation: "controles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plantilla_preguntas_plantilla_id_fkey"
      columns: ["plantilla_id"]
isOneToOne: false
      referencedRelation: "plantillas"
      referencedColumns: ["id"]
    }
                  ]
                },"plantillas": {
                  Row: {
                    "codigo": string | null,"created_at": string,"descripcion": string | null,"id": string,"nombre": string,"sistema": boolean,"tipo_organizacion": Database["public"]['Enums']["tipo_organizacion"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo"?: string | null,"created_at"?: string,"descripcion"?: string | null,"id"?: string,"nombre": string,"sistema"?: boolean,"tipo_organizacion"?: Database["public"]['Enums']["tipo_organizacion"] | null
                  }
                  Update: {
                    "codigo"?: string | null,"created_at"?: string,"descripcion"?: string | null,"id"?: string,"nombre"?: string,"sistema"?: boolean,"tipo_organizacion"?: Database["public"]['Enums']["tipo_organizacion"] | null
                  }
                  Relationships: [
                    
                  ]
                },"preguntas": {
                  Row: {
                    "amenaza": string | null,"auditoria_id": string,"categoria_id": string,"control_id": string | null,"created_at": string,"fuente_dato": Database["public"]['Enums']["fuente_dato"] | null,"guia": string | null,"hallazgo_titulo": string | null,"id": string,"imp_sugerido": number | null,"observacion": string | null,"orden": number,"prob_sugerida": number | null,"recomendacion": string | null,"respondido_en": string | null,"respondido_por": string | null,"respuesta": Database["public"]['Enums']["valor_respuesta"] | null,"texto": string,"vulnerabilidad": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amenaza"?: string | null,"auditoria_id": string,"categoria_id": string,"control_id"?: string | null,"created_at"?: string,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"] | null,"guia"?: string | null,"hallazgo_titulo"?: string | null,"id"?: string,"imp_sugerido"?: number | null,"observacion"?: string | null,"orden"?: number,"prob_sugerida"?: number | null,"recomendacion"?: string | null,"respondido_en"?: string | null,"respondido_por"?: string | null,"respuesta"?: Database["public"]['Enums']["valor_respuesta"] | null,"texto": string,"vulnerabilidad"?: string | null
                  }
                  Update: {
                    "amenaza"?: string | null,"auditoria_id"?: string,"categoria_id"?: string,"control_id"?: string | null,"created_at"?: string,"fuente_dato"?: Database["public"]['Enums']["fuente_dato"] | null,"guia"?: string | null,"hallazgo_titulo"?: string | null,"id"?: string,"imp_sugerido"?: number | null,"observacion"?: string | null,"orden"?: number,"prob_sugerida"?: number | null,"recomendacion"?: string | null,"respondido_en"?: string | null,"respondido_por"?: string | null,"respuesta"?: Database["public"]['Enums']["valor_respuesta"] | null,"texto"?: string,"vulnerabilidad"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "preguntas_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "preguntas_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "preguntas_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "v_cumplimiento_categoria"
      referencedColumns: ["categoria_id"]
    },{
      foreignKeyName: "preguntas_control_id_fkey"
      columns: ["control_id"]
isOneToOne: false
      referencedRelation: "controles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "preguntas_respondido_por_fkey"
      columns: ["respondido_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"respuestas_historial": {
                  Row: {
                    "auditoria_id": string,"fecha": string,"id": number,"observacion_anterior": string | null,"observacion_nueva": string | null,"pregunta_id": string,"usuario_id": string | null,"valor_anterior": Database["public"]['Enums']["valor_respuesta"] | null,"valor_nuevo": Database["public"]['Enums']["valor_respuesta"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auditoria_id": string,"fecha"?: string,"id"?: number,"observacion_anterior"?: string | null,"observacion_nueva"?: string | null,"pregunta_id": string,"usuario_id"?: string | null,"valor_anterior"?: Database["public"]['Enums']["valor_respuesta"] | null,"valor_nuevo"?: Database["public"]['Enums']["valor_respuesta"] | null
                  }
                  Update: {
                    "auditoria_id"?: string,"fecha"?: string,"id"?: number,"observacion_anterior"?: string | null,"observacion_nueva"?: string | null,"pregunta_id"?: string,"usuario_id"?: string | null,"valor_anterior"?: Database["public"]['Enums']["valor_respuesta"] | null,"valor_nuevo"?: Database["public"]['Enums']["valor_respuesta"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "respuestas_historial_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "respuestas_historial_pregunta_id_fkey"
      columns: ["pregunta_id"]
isOneToOne: false
      referencedRelation: "preguntas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "respuestas_historial_usuario_id_fkey"
      columns: ["usuario_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"riesgos": {
                  Row: {
                    "activo_id": string | null,"amenaza": string | null,"auditoria_id": string,"codigo": string,"creado_por": string | null,"created_at": string,"descripcion": string | null,"estado": Database["public"]['Enums']["estado_riesgo"],"hallazgo_id": string | null,"id": string,"imp_sugerido": number | null,"impacto": number,"nivel": Database["public"]['Enums']["nivel_riesgo"] | null,"nivel_sugerido": Database["public"]['Enums']["nivel_riesgo"] | null,"numero": number,"origen": Database["public"]['Enums']["origen_registro"],"prob_sugerida": number | null,"probabilidad": number,"puntaje": number | null,"responsable": string | null,"titulo": string,"tratamiento": Database["public"]['Enums']["tratamiento_riesgo"],"updated_at": string,"validado_en": string | null,"validado_por": string | null,"vulnerabilidad": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activo_id"?: string | null,"amenaza"?: string | null,"auditoria_id": string,"codigo"?: string,"creado_por"?: string | null,"created_at"?: string,"descripcion"?: string | null,"estado"?: Database["public"]['Enums']["estado_riesgo"],"hallazgo_id"?: string | null,"id"?: string,"imp_sugerido"?: number | null,"impacto": number,"nivel"?: never,"nivel_sugerido"?: never,"numero"?: number,"origen"?: Database["public"]['Enums']["origen_registro"],"prob_sugerida"?: number | null,"probabilidad": number,"puntaje"?: never,"responsable"?: string | null,"titulo": string,"tratamiento"?: Database["public"]['Enums']["tratamiento_riesgo"],"updated_at"?: string,"validado_en"?: string | null,"validado_por"?: string | null,"vulnerabilidad"?: string | null
                  }
                  Update: {
                    "activo_id"?: string | null,"amenaza"?: string | null,"auditoria_id"?: string,"codigo"?: string,"creado_por"?: string | null,"created_at"?: string,"descripcion"?: string | null,"estado"?: Database["public"]['Enums']["estado_riesgo"],"hallazgo_id"?: string | null,"id"?: string,"imp_sugerido"?: number | null,"impacto"?: number,"nivel"?: never,"nivel_sugerido"?: never,"numero"?: number,"origen"?: Database["public"]['Enums']["origen_registro"],"prob_sugerida"?: number | null,"probabilidad"?: number,"puntaje"?: never,"responsable"?: string | null,"titulo"?: string,"tratamiento"?: Database["public"]['Enums']["tratamiento_riesgo"],"updated_at"?: string,"validado_en"?: string | null,"validado_por"?: string | null,"vulnerabilidad"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "riesgos_activo_id_fkey"
      columns: ["activo_id"]
isOneToOne: false
      referencedRelation: "activos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "riesgos_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "riesgos_creado_por_fkey"
      columns: ["creado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "riesgos_hallazgo_id_fkey"
      columns: ["hallazgo_id"]
isOneToOne: true
      referencedRelation: "hallazgos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "riesgos_validado_por_fkey"
      columns: ["validado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "v_bitacora": {
                  Row: {
                    "accion": string,"antes": Json | null,"auditoria_id": string | null,"despues": Json | null,"fecha": string,"id": number,"registro_id": string | null,"tabla": string,"usuario_email": string | null,"usuario_id": string | null,"usuario_nombre": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_cumplimiento_auditoria": {
                  Row: {
                    "auditoria_id": string,"cumple": number | null,"en_proceso": number | null,"evaluadas": number | null,"no_aplica": number | null,"no_cumple": number | null,"pct": number | null,"sin_responder": number | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "preguntas_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    }
                  ]
                },"v_cumplimiento_categoria": {
                  Row: {
                    "auditoria_id": string,"categoria": string,"categoria_id": string,"cumple": number | null,"en_proceso": number | null,"evaluadas": number | null,"no_aplica": number | null,"no_cumple": number | null,"orden": number,"pct": number | null,"sin_responder": number | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "preguntas_auditoria_id_fkey"
      columns: ["auditoria_id"]
isOneToOne: false
      referencedRelation: "auditorias"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "aplicar_plantilla":
{ Args: { "p_auditoria": string,"p_plantilla": string }; Returns: number
                           },
"auditoria_desde_ruta":
{ Args: { "ruta": string }; Returns: string
                           },
"calcular_cumplimiento":
{ Args: { "aud": string }; Returns: {
              "cumple": number,"evaluadas": number,"pct": number
            }[]
                           },
"crear_auditoria_demo":
{ Args: { "p_propietario"?: string }; Returns: string
                           },
"duplicar_plantilla":
{ Args: { "p_nombre": string,"p_origen": string }; Returns: string
                           },
"es_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"es_lider":
{ Args: { "aud": string }; Returns: boolean
                           },
"nivel_desde_puntaje":
{ Args: { "p": number }; Returns: Database["public"]['Enums']["nivel_riesgo"]
                           },
"puede_editar":
{ Args: { "aud": string }; Returns: boolean
                           },
"puede_ver":
{ Args: { "aud": string }; Returns: boolean
                           },
"rol_actual":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["rol_usuario"]
                           }
          }
          Enums: {
            "estado_accion": "pendiente"|"en_progreso"|"completada"|"cancelada","estado_auditoria": "planificacion"|"en_proceso"|"en_revision"|"finalizada","estado_hallazgo": "borrador"|"validado"|"en_tratamiento"|"cerrado","estado_riesgo": "pendiente_validacion"|"validado"|"en_tratamiento"|"cerrado","fuente_dato": "reportado"|"comprobado"|"demostracion","nivel_criticidad": "baja"|"media"|"alta"|"critica","nivel_riesgo": "bajo"|"medio"|"alto"|"critico","origen_registro": "manual"|"sugerido","rol_miembro": "lider"|"auditor"|"lector","rol_usuario": "admin"|"auditor"|"consulta","tipo_activo": "servidor"|"computadora"|"impresora"|"red"|"seguridad"|"software"|"otro","tipo_organizacion": "educativa"|"pyme"|"establecida","tratamiento_riesgo": "mitigar"|"transferir"|"aceptar"|"evitar","valor_respuesta": "cumple"|"no_cumple"|"en_proceso"|"no_aplica"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "estado_accion": ["pendiente", "en_progreso", "completada", "cancelada"],"estado_auditoria": ["planificacion", "en_proceso", "en_revision", "finalizada"],"estado_hallazgo": ["borrador", "validado", "en_tratamiento", "cerrado"],"estado_riesgo": ["pendiente_validacion", "validado", "en_tratamiento", "cerrado"],"fuente_dato": ["reportado", "comprobado", "demostracion"],"nivel_criticidad": ["baja", "media", "alta", "critica"],"nivel_riesgo": ["bajo", "medio", "alto", "critico"],"origen_registro": ["manual", "sugerido"],"rol_miembro": ["lider", "auditor", "lector"],"rol_usuario": ["admin", "auditor", "consulta"],"tipo_activo": ["servidor", "computadora", "impresora", "red", "seguridad", "software", "otro"],"tipo_organizacion": ["educativa", "pyme", "establecida"],"tratamiento_riesgo": ["mitigar", "transferir", "aceptar", "evitar"],"valor_respuesta": ["cumple", "no_cumple", "en_proceso", "no_aplica"]
          }
        }
} as const
