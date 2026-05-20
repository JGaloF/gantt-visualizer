import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
  GanttItem,
  GanttSelection,
  STATUS_LABELS,
  TIMELINE_MONTHS,
  TOTAL_SLOTS,
  WEEKS_PER_MONTH,
  buildHierarchy,
  formatRange,
  getEndSlot,
  getStartSlot,
  moduleKey,
  spanLabel,
  statusTone,
  summarize,
  weekLabel,
} from "@/lib/gantt-utils";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronRight, Flag } from "lucide-react";

type Props = {
  items: GanttItem[];
  selection: GanttSelection | null;
  expandedPhases: Set<string>;
  expandedModules: Set<string>;
  onSelect: (selection: GanttSelection) => void;
  onTogglePhase: (phase: string) => void;
  onToggleModule: (key: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
};

const SLOT_WIDTH = 52;
const TIMELINE_GRID_TEMPLATE = `repeat(${TOTAL_SLOTS}, ${SLOT_WIDTH}px)`;

export function GanttChart({
  items,
  selection,
  expandedPhases,
  expandedModules,
  onSelect,
  onTogglePhase,
  onToggleModule,
  onExpandAll,
  onCollapseAll,
}: Props) {
  const hierarchy = buildHierarchy(items);
  const milestones = items
    .filter((item) => item.isMilestone)
    .sort((a, b) => getStartSlot(a) - getStartSlot(b));

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Tabla Gantt del proyecto
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Jerarquía por fase, módulo y tareas con timeline por meses y subdivisiones semanales.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onExpandAll}
              className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs font-medium transition hover:bg-accent/40"
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={onCollapseAll}
              className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs font-medium transition hover:bg-accent/40"
            >
              Colapsar todo
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-border/70 bg-background/30 p-4">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Hitos visibles
              </h3>
            </div>
            <div className="mt-4 overflow-x-auto">
              {milestones.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay hitos para el recorte actual.
                </p>
              ) : (
                <div className="flex min-w-max gap-3 pr-1">
                  {milestones.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelect({ kind: "task", id: item.id })}
                      className={cn(
                        "w-[280px] rounded-lg border p-3 text-left transition hover:bg-accent/30",
                        selection?.kind === "task" && selection.id === item.id
                          ? "border-primary/40 bg-primary/10"
                          : "border-border bg-card/60",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                            {formatRange(item)}
                          </p>
                          <p className="mt-1 font-medium">{item.title}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.note || item.detail}
                          </p>
                        </div>
                        <Badge variant="outline" className={statusTone(item.status)}>
                          {STATUS_LABELS[item.status]}
                        </Badge>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/70 bg-background/30">
            <div className="overflow-x-auto">
              <div className="min-w-[1240px]">
                <div className="grid grid-cols-[minmax(300px,1.5fr)_180px_140px_140px_minmax(560px,1fr)] border-b border-border bg-muted/20">
                  <HeaderCell>Actividad</HeaderCell>
                  <HeaderCell>Contexto</HeaderCell>
                  <HeaderCell>Estado</HeaderCell>
                  <HeaderCell>Avance</HeaderCell>
                  <div className="border-l border-border">
                    <div
                      className="grid border-b border-border"
                      style={{ gridTemplateColumns: TIMELINE_GRID_TEMPLATE }}
                    >
                      {TIMELINE_MONTHS.map((month, index) => (
                        <div
                          key={month.value}
                          className="border-r border-border/50 px-3 py-2 text-xs font-medium text-muted-foreground last:border-r-0"
                          style={{
                            gridColumn: `${index * WEEKS_PER_MONTH + 1} / ${(index + 1) * WEEKS_PER_MONTH + 1}`,
                          }}
                        >
                          {month.label}
                        </div>
                      ))}
                    </div>
                    <div className="grid" style={{ gridTemplateColumns: TIMELINE_GRID_TEMPLATE }}>
                      {Array.from({ length: TOTAL_SLOTS }, (_, index) => {
                        const slot = index + 1;
                        return (
                          <div
                            key={slot}
                            className={cn(
                              "border-r border-border/40 py-2 text-center text-[11px] text-muted-foreground",
                              slot % WEEKS_PER_MONTH === 1 && "bg-muted/20",
                            )}
                          >
                            {weekLabel(slot)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {items.length === 0 ? (
                  <div className="px-6 py-12 text-center text-sm text-muted-foreground">
                    No hay filas visibles con los filtros actuales.
                  </div>
                ) : (
                  [...hierarchy.entries()].map(([phase, modules]) => {
                    const phaseItems = [...modules.values()].flat();
                    const phaseSummary = summarize(phaseItems);
                    const phaseOpen = expandedPhases.has(phase);

                    return (
                      <div key={phase}>
                        <Row
                          selected={selection?.kind === "phase" && selection.id === phase}
                          tone="phase"
                          onSelect={() => onSelect({ kind: "phase", id: phase })}
                          activity={
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onTogglePhase(phase);
                              }}
                              className="flex items-center gap-3 text-left"
                            >
                              {phaseOpen ? (
                                <ChevronDown className="h-4 w-4 text-primary" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              )}
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                                  Fase
                                </p>
                                <p className="font-semibold">{phase}</p>
                                <p className="text-xs text-muted-foreground">
                                  {modules.size} módulos, {phaseSummary.total} filas operativas
                                </p>
                              </div>
                            </button>
                          }
                          context={
                            <>
                              <p className="text-sm font-medium">Vista agregada</p>
                              <p className="text-xs text-muted-foreground">
                                {phaseSummary.completed} completados, {phaseSummary.inProgress} en
                                curso
                              </p>
                            </>
                          }
                          status={
                            <Badge
                              variant="outline"
                              className="border-primary/20 bg-primary/10 text-primary-foreground"
                            >
                              {phaseSummary.milestones} hitos
                            </Badge>
                          }
                          progress={
                            <>
                              <p className="font-semibold">{phaseSummary.progress}%</p>
                              <p className="text-xs text-muted-foreground">Promedio fase</p>
                            </>
                          }
                          timeline={
                            <Lane
                              start={phaseSummary.startSlot}
                              end={phaseSummary.endSlot}
                              label={`${modules.size} módulos`}
                              tone="phase"
                            />
                          }
                        />

                        {phaseOpen &&
                          [...modules.entries()].map(([moduleName, moduleItems]) => {
                            const key = moduleKey(phase, moduleName);
                            const moduleSummary = summarize(moduleItems);
                            const moduleOpen = expandedModules.has(key);

                            return (
                              <div key={key}>
                                <Row
                                  selected={selection?.kind === "module" && selection.id === key}
                                  tone="module"
                                  onSelect={() => onSelect({ kind: "module", id: key })}
                                  activity={
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        onToggleModule(key);
                                      }}
                                      className="flex items-center gap-3 pl-6 text-left"
                                    >
                                      {moduleOpen ? (
                                        <ChevronDown className="h-4 w-4 text-primary" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                      )}
                                      <div>
                                        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                                          Módulo
                                        </p>
                                        <p className="font-medium">{moduleName}</p>
                                        <p className="text-xs text-muted-foreground">
                                          {moduleSummary.total} items, {moduleSummary.milestones}{" "}
                                          hitos
                                        </p>
                                      </div>
                                    </button>
                                  }
                                  context={
                                    <>
                                      <p className="text-sm font-medium">{phase}</p>
                                      <p className="text-xs text-muted-foreground">
                                        Promedio {moduleSummary.progress}%
                                      </p>
                                    </>
                                  }
                                  status={
                                    <Badge
                                      variant="outline"
                                      className="border-white/10 bg-white/5 text-foreground"
                                    >
                                      {moduleSummary.inProgress} en curso
                                    </Badge>
                                  }
                                  progress={
                                    <>
                                      <p className="font-semibold">{moduleSummary.progress}%</p>
                                      <p className="text-xs text-muted-foreground">
                                        {moduleSummary.total} items
                                      </p>
                                    </>
                                  }
                                  timeline={
                                    <Lane
                                      start={moduleSummary.startSlot}
                                      end={moduleSummary.endSlot}
                                      label={`${moduleSummary.total} items`}
                                      tone="module"
                                    />
                                  }
                                />

                                {moduleOpen &&
                                  moduleItems.map((item) => (
                                    <Row
                                      key={item.id}
                                      selected={
                                        selection?.kind === "task" && selection.id === item.id
                                      }
                                      tone="task"
                                      onSelect={() => onSelect({ kind: "task", id: item.id })}
                                      activity={
                                        <div className="pl-14">
                                          <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                                            {item.isMilestone ? "Hito" : "Tarea"}
                                          </p>
                                          <p className="font-medium">{item.title}</p>
                                          <p className="line-clamp-2 text-xs text-muted-foreground">
                                            {item.detail}
                                          </p>
                                        </div>
                                      }
                                      context={
                                        <>
                                          <p className="text-sm font-medium">{item.module}</p>
                                          <p className="text-xs text-muted-foreground">
                                            {item.deliverable}
                                          </p>
                                        </>
                                      }
                                      status={
                                        <Badge
                                          variant="outline"
                                          className={statusTone(item.status)}
                                        >
                                          {STATUS_LABELS[item.status]}
                                        </Badge>
                                      }
                                      progress={
                                        <>
                                          <p className="font-semibold">{item.progress}%</p>
                                          <p className="text-xs text-muted-foreground">
                                            {spanLabel(item)}
                                          </p>
                                        </>
                                      }
                                      timeline={
                                        <Lane
                                          start={getStartSlot(item)}
                                          end={getEndSlot(item)}
                                          label={item.isMilestone ? "Hito" : `${item.progress}%`}
                                          tone={item.isMilestone ? "milestone" : "task"}
                                        />
                                      }
                                    />
                                  ))}
                              </div>
                            );
                          })}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeaderCell({ children }: { children: ReactNode }) {
  return (
    <div className="px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
      {children}
    </div>
  );
}

function Row({
  selected,
  tone,
  activity,
  context,
  status,
  progress,
  timeline,
  onSelect,
}: {
  selected: boolean;
  tone: "phase" | "module" | "task";
  activity: ReactNode;
  context: ReactNode;
  status: ReactNode;
  progress: ReactNode;
  timeline: ReactNode;
  onSelect: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "grid w-full grid-cols-[minmax(300px,1.5fr)_180px_140px_140px_minmax(560px,1fr)] border-b border-border/70 text-left transition hover:bg-accent/20",
        tone === "phase" && "bg-primary/5",
        tone === "module" && "bg-muted/10",
        selected && "bg-accent/30 ring-1 ring-inset ring-primary/40",
      )}
    >
      <div className="px-4 py-4">{activity}</div>
      <div className="px-4 py-4">{context}</div>
      <div className="px-4 py-4">{status}</div>
      <div className="px-4 py-4">{progress}</div>
      <div className="border-l border-border px-3 py-4">{timeline}</div>
    </div>
  );
}

function Lane({
  start,
  end,
  label,
  tone,
}: {
  start: number;
  end: number;
  label: string;
  tone: "phase" | "module" | "task" | "milestone";
}) {
  const toneClass =
    tone === "phase"
      ? "border-primary/40 bg-primary/20 text-primary-foreground"
      : tone === "module"
        ? "border-white/10 bg-white/10 text-foreground"
        : tone === "milestone"
          ? "border-amber-300/40 bg-amber-400/20 text-amber-100"
          : "border-transparent bg-[var(--gradient-bar)] text-primary-foreground shadow-[var(--shadow-glow)]";

  return (
    <div className="grid" style={{ gridTemplateColumns: TIMELINE_GRID_TEMPLATE }}>
      {Array.from({ length: TOTAL_SLOTS }, (_, index) => {
        const slot = index + 1;
        return (
          <div
            key={slot}
            className={cn(
              "h-10 border-r border-border/30",
              slot % WEEKS_PER_MONTH === 1 && "bg-muted/15",
            )}
          />
        );
      })}
      <div
        className={cn(
          "pointer-events-none col-start-1 row-start-1 m-1 flex h-8 items-center justify-center overflow-hidden rounded-md border px-2 text-xs font-medium",
          toneClass,
        )}
        style={{ gridColumn: `${Math.max(1, start)} / ${Math.min(TOTAL_SLOTS, end) + 1}` }}
      >
        <span className="truncate">{label}</span>
      </div>
    </div>
  );
}
