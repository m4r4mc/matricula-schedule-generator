# TEC Schedule Generator

Extensión de Microsoft Edge para integrar un generador de combinaciones de horario directamente en el sistema de matrícula del Instituto Tecnológico de Costa Rica (TEC).

> Estado: estructura inicial. La integración con los elementos reales de Control U todavía no está implementada porque requiere inspeccionar el HTML que aparece durante un periodo de matrícula activo.

## Objetivo

Mientras el estudiante consulta los cursos y despliega los grupos disponibles en Control U, la extensión agrega un control de interés (prioridad de 1 a 10) a cada grupo individual. El estudiante puede marcar grupos de distintos cursos y después solicitar todas las combinaciones compatibles, ordenadas según sus preferencias.

La extensión no matricula cursos, no confirma grupos y no modifica las operaciones originales del sistema. Su función es leer la información visible, guardar las preferencias localmente y generar alternativas para que el estudiante tome la decisión.

## Experiencia esperada

1. El estudiante inicia sesión normalmente en Control U.
2. Abre un curso para desplegar sus grupos.
3. Junto a cada grupo aparece un selector de prioridad de 1 a 10 y una opción para excluirlo.
4. La prioridad pertenece al grupo, no solamente al curso. Por ejemplo, los grupos de un mismo curso pueden tener prioridades distintas.
5. La extensión conserva las selecciones mientras el estudiante navega por la página.
6. El estudiante abre el generador y solicita las combinaciones.
7. El motor descarta combinaciones con choques de horario y ordena las restantes según la puntuación de preferencia.
8. El resultado se puede consultar como horario visual y exportar a Excel o HTML.

## Estructura

```text
tec-matricula-schedule-generator/
├── manifest.json
├── README.md
├── content/
│   ├── content.js
│   ├── content.css
│   └── observer.js
├── scheduler/
│   ├── scheduler.js
│   ├── conflicts.js
│   ├── priorities.js
│   └── constants.js
├── exporters/
│   ├── excel.js
│   └── html.js
└── assets/
    └── icons/
```

### `manifest.json`
Define la extensión Manifest V3, sus permisos y las páginas del TEC donde puede ejecutarse.

### `content/content.js`
Punto de integración con Control U. Será responsable de identificar cursos y grupos, insertar los controles de prioridad y mantener sincronizadas las selecciones.

### `content/observer.js`
Observa cambios dinámicos en la página. Se espera que Control U cargue o despliegue grupos después de la carga inicial; `MutationObserver` permitirá detectar esos elementos y procesarlos sin duplicar controles.

### `content/content.css`
Estilos de los controles agregados por la extensión. Deben integrarse visualmente sin ocultar ni desplazar de forma problemática los controles originales.

### `scheduler/constants.js`
Configuración compartida: días de la semana, convenciones de horas y reglas horarias confirmadas para los cursos del TEC. No se deben inventar bloques; se migrarán desde el proyecto original y se validarán.

### `scheduler/conflicts.js`
Funciones puras para determinar si dos grupos se traslapan. Debe contemplar día, hora de inicio y hora de finalización, así como los casos de límites contiguos (por ejemplo, una clase que termina exactamente cuando inicia otra).

### `scheduler/priorities.js`
Calcula la puntuación de una combinación utilizando las prioridades asignadas a los grupos. La fórmula final debe definirse explícitamente y probarse.

### `scheduler/scheduler.js`
Genera combinaciones de grupos. Debe evitar seleccionar dos grupos del mismo curso en una misma combinación, comprobar conflictos y permitir ordenar las alternativas por preferencia.

### `exporters/excel.js`
Genera un archivo Excel con las combinaciones y los datos de cada grupo. La biblioteca de exportación se decidirá al implementar esta etapa.

### `exporters/html.js`
Genera una página HTML descargable con calendarios semanales y comparación de combinaciones.

## Modelo de datos propuesto

Los datos extraídos de Control U se normalizarán a un formato independiente del HTML original. Ejemplo ilustrativo:

```js
{
  courseId: "MA-0000",
  courseName: "Nombre del curso",
  groupId: "01",
  priority: 8,
  selected: true,
  meetings: [
    {
      day: "Lunes",
      start: "07:30",
      end: "09:20"
    }
  ]
}
```

Un grupo puede tener más de una reunión semanal. El identificador debe distinguir grupos aunque tengan el mismo nombre de curso. La extracción real se adaptará al HTML que entregue Control U.

## Reglas funcionales que se deben respetar

- La prioridad se asigna por grupo individual.
- Un grupo excluido no participa en las combinaciones.
- Una combinación no puede contener dos grupos del mismo curso, salvo que el diseño futuro contemple explícitamente cursos repetidos por componente.
- No se permiten choques horarios.
- Los horarios deben manejarse con un formato consistente (por ejemplo, minutos desde medianoche internamente).
- La generación debe soportar cursos de distintas duraciones y múltiples sesiones semanales.
- El ordenamiento debe ser determinista: ante la misma entrada, debe producir el mismo orden.
- La extensión no debe pulsar botones de matrícula ni enviar solicitudes para matricular.

## Seguridad y privacidad

- No solicitar ni almacenar usuario, contraseña, PIN ni tokens de sesión.
- No enviar datos de matrícula a servidores externos.
- Guardar preferencias localmente mediante `chrome.storage` (API compatible con extensiones Edge basadas en Chromium).
- Leer únicamente la información necesaria que el estudiante ya ve en la página.
- No interferir con las acciones originales de Control U.

## Desarrollo

### Cargar en Edge

1. Abrir `edge://extensions/`.
2. Activar **Modo de desarrollador**.
3. Seleccionar **Cargar descomprimida**.
4. Elegir la carpeta raíz del proyecto.
5. Abrir la página de matrícula del TEC.

La estructura inicial todavía no agrega controles funcionales; esa integración se desarrollará cuando se pueda inspeccionar el DOM real de Control U.

### Pruebas

El desarrollo debe probarse primero con datos ficticios locales para validar el algoritmo. Después se integrará con el HTML real de matrícula. No se debe depender de que haya un periodo de matrícula activo para desarrollar el motor.

## Plan de trabajo

1. **Inspección de Control U:** obtener el HTML de un curso desplegado y de una fila de grupo. Identificar cómo se representan código, nombre, grupo, días, horas y modalidad.
2. **Captura de grupos:** implementar selectores de prioridad por grupo y observación de contenido dinámico.
3. **Persistencia:** guardar y recuperar prioridades localmente usando identificadores estables.
4. **Migración del motor:** trasladar las reglas y algoritmos útiles del proyecto Python existente a JavaScript, con pruebas.
5. **Generación y puntuación:** producir combinaciones sin choques y ordenarlas por preferencias.
6. **Resultados:** construir vista semanal y comparación de alternativas.
7. **Exportación:** crear Excel y HTML descargables.
8. **Pruebas de integración:** validar con grupos reales y distintos escenarios de matrícula.

## Relación con el proyecto anterior

El proyecto anterior `excel-schedule-marker-tec` es la referencia funcional para el algoritmo y las reglas de horarios. No se copia `app.py` ni la interfaz Streamlit. Se revisarán y migrarán selectivamente las funciones de:
- constantes y bloques horarios;
- normalización de horarios;
- detección de traslapes;
- generación de combinaciones;
- puntuación u ordenamiento por preferencias;
- exportación, si la lógica puede reutilizarse.

No se debe asumir que todos esos módulos existen con esos nombres exactos: se inspeccionará el repositorio original antes de migrar.

## Limitaciones conocidas

- La estructura HTML exacta de Control U no está confirmada en este punto.
- Los nombres de campos y selectores DOM son provisionales hasta observar una matrícula activa.
- La exportación Excel/HTML y el generador aún no están implementados.
- La extensión no reemplaza el sistema oficial de matrícula ni garantiza cupos disponibles.
