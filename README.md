# TEC Schedule Generator

Extensión de Microsoft Edge para integrar un generador de combinaciones de horario directamente en el sistema de matrícula del Instituto Tecnológico de Costa Rica (TEC).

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






