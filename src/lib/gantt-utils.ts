import { ganttSeed } from "@/data/gantt-seed";

export type GanttStatus = "planificado" | "en_curso" | "completado";

export type GanttItem = {
  id: string;
  title: string;
  phase: string;
  module: string;
  deliverable: string;
  status: GanttStatus;
  startMonth: number;
  startWeek: number;
  endMonth: number;
  endWeek: number;
  progress: number;
  isMilestone: boolean;
  detail: string;
  note: string;
};

export type GanttSelection =
  | { kind: "task"; id: string }
  | { kind: "phase"; id: string }
  | { kind: "module"; id: string };

export type GanttFilters = {
  phase: string;
  module: string;
  status: string;
};

export type Summary = {
  total: number;
  completed: number;
  inProgress: number;
  milestones: number;
  progress: number;
  startSlot: number;
  endSlot: number;
};

type RawGanttItem = {
  id: string;
  titulo: string;
  fase: string;
  modulo: string;
  entregable: string;
  estado: GanttStatus;
  inicio: number;
  inicioSemana: number;
  fin: number;
  finSemana: number;
  progreso: number;
  esHito: boolean;
  detalle: string;
  nota: string;
};

type StoredGanttItem = Partial<GanttItem> & Partial<RawGanttItem> & {
  id?: string;
};

export const STORAGE_KEY = "gantt-visualizer:v1";
export const WEEKS_PER_MONTH = 4;
export const TIMELINE_MONTHS = [
  { value: 3, label: "Mar" },
  { value: 4, label: "Abr" },
  { value: 5, label: "May" },
  { value: 6, label: "Jun" },
  { value: 7, label: "Jul" },
  { value: 8, label: "Ago" },
  { value: 9, label: "Sep" },
  { value: 10, label: "Oct" },
  { value: 11, label: "Nov" },
] as const;
export const TOTAL_SLOTS = TIMELINE_MONTHS.length * WEEKS_PER_MONTH;

export const STATUS_LABELS: Record<GanttStatus, string> = {
  planificado: "Planificado",
  en_curso: "En curso",
  completado: "Completado",
};

export function cloneItems(items: GanttItem[]) {
  return items.map((item) => ({ ...item }));
}

export function defaultItems() {
  return cloneItems(ganttSeed.map(mapSeedItem));
}

export function loadItemsFromStorage() {
  const base = defaultItems();
  const raw = window.localStorage.getItem(STORAGE_KEY);

  if (!raw) return base;

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return base;

    const savedMap = new Map((parsed as StoredGanttItem[]).map((item) => [item.id, item]));
    return base.map((item) => {
      const saved = savedMap.get(item.id);
      if (!saved) return item;

      const savedStatus = isStatus(saved.status)
        ? saved.status
        : isStatus(saved.estado)
          ? saved.estado
          : item.status;
      const savedProgressValue = Number(saved.progress ?? saved.progreso);
      const savedNote = typeof saved.note === "string"
        ? saved.note
        : typeof saved.nota === "string"
          ? saved.nota
          : item.note;

      return {
        ...item,
        status: savedStatus,
        progress: Number.isFinite(savedProgressValue)
          ? clampProgress(savedProgressValue)
          : item.progress,
        note: savedNote,
      };
    });
  } catch {
    return base;
  }
}

export function persistItems(items: GanttItem[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function resetStoredItems() {
  window.localStorage.removeItem(STORAGE_KEY);
  return defaultItems();
}

export function isStatus(value: unknown): value is GanttStatus {
  return value === "planificado" || value === "en_curso" || value === "completado";
}

export function clampProgress(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function mapSeedItem(item: RawGanttItem): GanttItem {
  return {
    id: item.id,
    title: item.titulo,
    phase: item.fase,
    module: item.modulo,
    deliverable: item.entregable,
    status: item.estado,
    startMonth: item.inicio,
    startWeek: item.inicioSemana,
    endMonth: item.fin,
    endWeek: item.finSemana,
    progress: clampProgress(item.progreso),
    isMilestone: item.esHito,
    detail: item.detalle,
    note: item.nota,
  };
}

function safeSlot(slot: number) {
  return Number.isFinite(slot) && slot > 0 ? slot : 1;
}

function safeProgress(progress: number) {
  return Number.isFinite(progress) ? clampProgress(progress) : 0;
}

export function moduleKey(phase: string, module: string) {
  return `${phase}::${module}`;
}

export function toSlot(monthValue: number, weekValue: number) {
  const monthIndex = TIMELINE_MONTHS.findIndex((month) => month.value === monthValue);
  if (monthIndex < 0 || !Number.isFinite(weekValue)) return 1;
  return monthIndex * WEEKS_PER_MONTH + weekValue;
}

export function weekLabel(slot: number) {
  return `S${((slot - 1) % WEEKS_PER_MONTH) + 1}`;
}

export function labelForSlot(slot: number) {
  const monthIndex = Math.ceil(slot / WEEKS_PER_MONTH) - 1;
  const month = TIMELINE_MONTHS[monthIndex];
  return month ? `${month.label} ${weekLabel(slot)}` : "";
}

export function monthLabel(monthValue: number) {
  return TIMELINE_MONTHS.find((month) => month.value === monthValue)?.label ?? "";
}

export function getStartSlot(item: GanttItem) {
  return safeSlot(toSlot(item.startMonth, item.startWeek));
}

export function getEndSlot(item: GanttItem) {
  return safeSlot(toSlot(item.endMonth, item.endWeek));
}

export function formatRange(item: GanttItem) {
  const start = `${monthLabel(item.startMonth)} S${item.startWeek}`;
  const end = `${monthLabel(item.endMonth)} S${item.endWeek}`;
  return item.isMilestone ? start : `${start} -> ${end}`;
}

export function spanLabel(item: GanttItem) {
  const duration = getEndSlot(item) - getStartSlot(item) + 1;
  return item.isMilestone ? "Hito puntual" : `${duration} semana${duration === 1 ? "" : "s"}`;
}

export function summarize(items: GanttItem[]): Summary {
  const total = items.length;
  const completed = items.filter((item) => item.status === "completado").length;
  const inProgress = items.filter((item) => item.status === "en_curso").length;
  const milestones = items.filter((item) => item.isMilestone).length;
  const progress = total
    ? Math.round(items.reduce((sum, item) => sum + safeProgress(item.progress), 0) / total)
    : 0;
  const startSlot = total ? Math.min(...items.map(getStartSlot)) : 1;
  const endSlot = total ? Math.max(...items.map(getEndSlot)) : 1;

  return { total, completed, inProgress, milestones, progress, startSlot, endSlot };
}

export function buildHierarchy(items: GanttItem[]) {
  const phaseMap = new Map<string, Map<string, GanttItem[]>>();

  for (const item of items) {
    if (!phaseMap.has(item.phase)) phaseMap.set(item.phase, new Map<string, GanttItem[]>());
    const modules = phaseMap.get(item.phase);
    if (!modules) continue;
    if (!modules.has(item.module)) modules.set(item.module, []);
    modules.get(item.module)?.push(item);
  }

  return phaseMap;
}

export function filterItems(items: GanttItem[], filters: GanttFilters) {
  return items.filter((item) => {
    const matchesPhase = filters.phase === "all" || item.phase === filters.phase;
    const matchesModule = filters.module === "all" || item.module === filters.module;
    const matchesStatus = filters.status === "all" || item.status === filters.status;
    return matchesPhase && matchesModule && matchesStatus;
  });
}

export function normalizeTaskUpdate(item: GanttItem) {
  const progress = clampProgress(item.progress);
  let status = item.status;

  if (progress === 100) status = "completado";
  else if (progress > 0 && progress < 100 && status === "planificado") status = "en_curso";

  return { ...item, progress, status, note: item.note.trimStart() };
}

export function statusTone(status: GanttStatus) {
  if (status === "completado") return "border-emerald-400/30 bg-emerald-500/15 text-emerald-100";
  if (status === "en_curso") return "border-amber-400/30 bg-amber-500/15 text-amber-100";
  return "border-white/10 bg-white/5 text-slate-200";
}
