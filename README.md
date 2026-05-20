# Gantt Visualizer

Visualizador local e interactivo para cronogramas Gantt.

Permite cargar una semilla simple de tareas, verlas agrupadas por fase y modulo, revisar hitos, filtrar por estado y editar el seguimiento directamente en el navegador con persistencia en `localStorage`.

## Que es

`gantt-visualizer` es una app frontend pensada para explorar y editar un cronograma Gantt sin depender de backend. Trae un ejemplo precargado para entender rapido la estructura de datos y poder adaptarla a otro proyecto.

## Instalacion

Requisitos:

- Node.js 20+ o Bun

Con npm:

```bash
npm install
```

Con Bun:

```bash
bun install
```

## Como correrlo

```bash
npm run dev
```

O con Bun:

```bash
bun run dev
```

La app queda disponible en la URL local que muestre Vite.

## Estructura de datos del Gantt

El ejemplo editable vive en `src/data/gantt-seed.ts`.

Cada item usa esta forma:

```ts
{
  id: "launch-release",
  titulo: "Lanzamiento interno",
  fase: "Launch",
  modulo: "Hitos",
  entregable: "Release publicado",
  estado: "planificado", // planificado | en_curso | completado
  inicio: 6,
  inicioSemana: 4,
  fin: 6,
  finSemana: 4,
  progreso: 0,
  esHito: true,
  detalle: "Marca la salida de la primera version utilizable para el equipo.",
  nota: "Sin fecha confirmada todavia.",
}
```

Campos importantes:

- `fase`: agrupacion principal del cronograma.
- `modulo`: subgrupo dentro de una fase.
- `estado`: estado visual de la tarea.
- `inicio` y `fin`: mes numerico dentro del timeline definido por la app.
- `inicioSemana` y `finSemana`: semana dentro del mes, de `1` a `4`.
- `esHito`: si es `true`, se muestra como hito puntual.
- `nota`: texto editable desde la UI.

## Como editar el ejemplo

1. Abrí `src/data/gantt-seed.ts`.
2. Cambiá, agregá o quitá items del arreglo `ganttSeed`.
3. Si querés volver al ejemplo original en el navegador, usá el boton `Restaurar semilla`.
4. Si ya editaste datos desde la UI y querés limpiar ese estado, restaurá la semilla para borrar lo guardado en `localStorage`.

## Estructura principal

- `src/data/gantt-seed.ts`: ejemplo precargado.
- `src/lib/gantt-utils.ts`: normalizacion, filtros y utilidades del timeline.
- `src/components/GanttChart.tsx`: tabla principal del Gantt.
- `src/components/GanttOverview.tsx`: resumen por fases.
- `src/components/TaskEditor.tsx`: panel lateral para editar seguimiento.
- `src/routes/index.tsx`: composicion de la pantalla principal.

## Notas

- La persistencia es local al navegador mediante `localStorage`.
- El repo no incluye `node_modules` ni historial previo, asi que queda listo como proyecto independiente.
