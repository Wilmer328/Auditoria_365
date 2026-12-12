# Manual de usuario · AutoAudit 365

AutoAudit 365 es una plataforma para **realizar auditorías de seguridad de la información** basadas en **ISO/IEC 27001:2022**, complementada con **COBIT 2019**. Reúne en un solo lugar:

- el checklist,
- las evidencias,
- los hallazgos,
- los riesgos,
- el plan de tratamiento,
- el informe final en PDF o Word.

> La automatización **no sustituye el criterio profesional del auditor**. La app sugiere hallazgos y niveles de riesgo, pero solo cuentan como resultados cuando un auditor los valida.

---

## 1. Idea general

Cada **auditoría** tiene su **equipo**. Solo los miembros del equipo pueden verla; el administrador ve todas.

El trabajo sigue siempre este orden:

```
Checklist → Hallazgos → Riesgos → Plan de tratamiento → Informe
```

1. Se responden las preguntas del **checklist** y se sube la **evidencia**.
2. Cada respuesta **No cumple** genera un **hallazgo sugerido** (*Pendiente de validación*).
3. Cada hallazgo tiene un **riesgo** calculado como **Probabilidad × Impacto** (escala 1–5).
4. Se define el **tratamiento** del riesgo: acciones, responsable y fecha.
5. Se genera el **informe** en PDF o Word, con la sección de **firmas**.

### Origen de cada dato

Cada respuesta, hallazgo, evidencia y activo indica de dónde viene la información:

| Origen | Significado |
|---|---|
| **Reportado** | Lo informó la empresa; todavía no se ha verificado. |
| **Comprobado** | El auditor lo verificó con evidencia. |
| **Demostración** | Dato ficticio para mostrar el sistema. **No es un resultado real.** |

---

## 2. Roles

| | Administrador | Auditor | Consulta |
|---|:-:|:-:|:-:|
| Ver auditorías | Todas | Las de su equipo | Las de su equipo |
| Crear auditorías | ✅ | ✅ | ❌ |
| Responder el checklist y subir evidencias | ✅ | ✅ | ❌ |
| Editar hallazgos, riesgos, activos y tratamiento | ✅ | ✅ | ❌ |
| Descargar informes PDF y Word | ✅ | ✅ | ✅ |
| Gestionar el equipo de una auditoría | ✅ | Solo si es líder | ❌ |
| Crear usuarios y cambiar roles | ✅ | ❌ | ❌ |
| Cargar la auditoría de demostración | ✅ | ❌ | ❌ |
| Bitácora | Todo el sistema | Sus auditorías | Sus auditorías |

### Papel dentro de una auditoría

Además del rol general, cada persona tiene un papel dentro de cada auditoría:

| Papel | Qué puede hacer |
|---|---|
| **Líder** | Edita la auditoría y gestiona su equipo. Quien crea la auditoría queda como líder. |
| **Auditor** | Edita la auditoría. |
| **Lector** | Solo consulta. |

Una cuenta con rol **Consulta** nunca puede editar, aunque se le asigne el papel de auditor en el equipo.

> **¿Un usuario entra y no ve nada?** Todavía no lo han agregado al equipo de ninguna auditoría. Ver [sección 3.2](#32-armar-el-equipo).

---

## 3. Administrador

### 3.1 Crear cuentas
1. Abra **Usuarios y roles → Nuevo usuario**.
2. Indique el nombre, el correo, una **contraseña temporal** (mínimo 8 caracteres, con letras y números) y el **rol**.
3. Entregue las credenciales en privado. El usuario debe cambiar la contraseña desde el menú de usuario → **Cambiar contraseña**.
4. Para retirar el acceso, desmarque **Activo**. El sistema impide quedarse sin ningún administrador activo.

### 3.2 Armar el equipo
1. Abra **Auditorías** y entre en la auditoría.
2. En la tarjeta **Equipo de la auditoría**, elija el usuario y su papel (Líder, Auditor o Lector).
3. Pulse **Agregar**.

### 3.3 Demostración
**Auditorías → Cargar demostración** crea una auditoría de ejemplo de Empire Electronics marcada como **Demostración**. Solo se puede cargar una vez, y sus informes llevan una marca de agua y un aviso de datos ficticios.

### 3.4 Plantillas y bitácora
- **Plantillas de checklist:** las plantillas base (planta, pyme, educativa, establecida) son de solo lectura. Para adaptarlas, use **Duplicar** y edite la copia.
- **Bitácora:** registra quién cambió qué y cuándo, con el valor anterior y el nuevo. Se puede filtrar y exportar a Excel.

---

## 4. Auditor

### 4.1 Crear la auditoría
1. Abra **Auditorías → Nueva auditoría**.
2. Complete la organización, la sede o planta, el título, el auditor responsable, las fechas, los objetivos y el alcance. El tipo de organización determina qué plantilla de checklist se sugiere.
3. Usted queda como **líder** y puede agregar a su equipo.
4. Elija la **auditoría activa** en el selector de la parte superior. Los módulos trabajan sobre ella.

### 4.2 Responder el checklist
En **Checklist**, cada pregunta muestra el **control ISO/IEC 27001:2022** con su código y su descripción. Para cada pregunta:
- Marque **Cumple**, **No cumple**, **En proceso** o **No aplica**.
- Escriba una **observación**.
- Indique el **origen del dato**: Reportado o Comprobado.
- Abra **Cómo verificar** para ver la guía de la pregunta.

También puede trabajar en Excel: **Exportar checklist**, **Importar desde Excel** o **Descargar formato vacío**.

### 4.3 Cargar los documentos que se evalúan (evidencias)
- **Desde la pregunta:** use el botón de evidencia de cada pregunta del checklist.
- **Desde el módulo Evidencias:** registre la evidencia y vincúlela a preguntas o hallazgos.

Se aceptan fotografías, PDF, Word, Excel y texto, de **hasta 10 MB** por archivo. Cada evidencia recibe un código (E-001, E-002…) que aparece en el informe.

### 4.4 Validar los hallazgos
En **Hallazgos**, los sugeridos aparecen como **Pendiente de validación**. Revise cada uno:
- Complete la **condición**, el **criterio**, la **causa**, el **efecto** y la **recomendación**.
- Vincule las evidencias.
- Valídelo.

Cada hallazgo muestra su control con la descripción, por ejemplo `A.5.16 – Gestión de identidades`.

### 4.5 Riesgos y tratamiento
- **Riesgos:** ajuste la probabilidad y el impacto sugeridos. La matriz 5×5 se actualiza sola.
- **Plan de tratamiento:** registre las acciones, el responsable, la fecha límite y el avance.
- **Activos** y **Simulación de phishing** completan el contexto. La app **no envía correos**: solo registra los resultados de campañas autorizadas.

### 4.6 Generar el informe
En **Informes**:
1. Revise las **advertencias**, por ejemplo preguntas sin responder o hallazgos sin evidencia.
2. Elija qué incluir: borradores, anexo de checklist y anexo de evidencias.
3. En **Firmas del personal de la organización**, escriba, si quiere, el nombre y el cargo de hasta 3 firmantes. Lo que deje en blanco queda como línea para llenar a mano.
4. Pulse **Descargar PDF** o **Descargar Word**.

---

## 5. Consulta

- Puede ver el **Dashboard**, el **Checklist**, las **Evidencias**, los **Hallazgos**, los **Riesgos** y el **Plan de tratamiento** de las auditorías donde fue agregado.
- Puede **descargar los informes** en PDF y Word.
- No puede modificar nada: los botones de edición no aparecen y la base de datos rechaza cualquier cambio.

---

## 6. Contenido del informe

1. Datos generales
2. Objetivos de la auditoría
3. Alcance (incluye los activos)
4. Metodología (cálculo de cumplimiento, escala de riesgos, origen de los datos)
5. Resumen ejecutivo
6. Resultados del checklist (gráfico por categoría)
7. Hallazgos (condición, criterio, causa y efecto, con su **control ISO** y su **objetivo COBIT 2019** relacionados)
8. Evaluación de riesgos (matriz 5×5 y registro)
9. Recomendaciones
10. Plan de tratamiento
11. Concienciación: campañas de phishing (solo si hay campañas registradas)
12. Conclusiones

Los anexos llevan letras consecutivas según cuáles se incluyan:
- **Checklist completo:** cada pregunta con su código de control y su descripción.
- **Registro de evidencias.**
- **Catálogo de controles referenciados:** el código y la descripción de cada control ISO/IEC 27001:2022 y de cada objetivo COBIT 2019 citado en el informe.

**Firmas y aprobación** es la **última página del documento**, después de todos los anexos, con dos bloques:
- **Equipo auditor:** los líderes y auditores del equipo de la auditoría.
- **Personal de la organización:** 3 filas con nombre, cargo, firma y fecha.

> Los títulos de ISO/IEC 27001:2022 son una traducción no oficial y deben verificarse contra la norma licenciada. La correspondencia entre ISO y COBIT 2019 es orientativa. La app usa **COBIT 2019** (por ejemplo `DSS05 – Gestionar los servicios de seguridad`), no la nomenclatura de COBIT 4.1 (como `DS5`).

---

## 7. Preguntas frecuentes

**Olvidé mi contraseña.**
Pídale al administrador que la restablezca. Consulte también la guía de despliegue en [DESPLIEGUE.md](DESPLIEGUE.md).

**¿Por qué el informe dice "Pendiente de validación"?**
Porque se marcó la opción de incluir borradores. Para un informe final, valide los hallazgos y riesgos y desmarque esa opción.

**¿La app se conecta al firewall, al antivirus o al directorio de la empresa?**
No. El módulo **Integraciones** muestra que ninguna integración está configurada y qué evidencia manual reemplaza a cada una.
