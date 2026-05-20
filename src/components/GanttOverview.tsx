import {
  TIMELINE_MONTHS,
  TOTAL_SLOTS,
  WEEKS_PER_MONTH,
  buildHierarchy,
  labelForSlot,
  summarize,
  type GanttItem,
} from "@/lib/gantt-utils";
import { cn } from "@/lib/utils";

type Props = {
  items: GanttItem[];
};

const OVERVIEW_TONES = [
  "border-primary/40 bg-primary/20 text-primary-foreground",
  "border-sky-300/20 bg-sky-400/10 text-foreground",
  "border-emerald-300/20 bg-emerald-400/10 text-foreground",
  "border-violet-300/20 bg-violet-400/10 text-foreground",
] as const;

const OVERVIEW_LAYOUT_CLASS = "sm:grid-cols-[180px_minmax(0,1fr)]";
const OVERVIEW_GRID_TEMPLATE = `repeat(${TOTAL_SLOTS}, minmax(0, 1fr))`;

export function GanttOverview({ items }: Props) {
  const hierarchy = buildHierarchy(items);
  const phases = [...hierarchy.entries()].map(([phase, modules]) => {
    const phaseItems = [...modules.values()].flat();
    const summary = summarize(phaseItems);

    return {
      phase,
      moduleCount: modules.size,
      summary,
    };
  });

  const overviewSummary = summarize(items);

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Vista resumida</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Mini mapa del proyecto por fase para leer el recorrido completo de un golpe de vista.
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          {labelForSlot(overviewSummary.startSlot)} a {labelForSlot(overviewSummary.endSlot)}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-border/70 bg-background/30 p-4">
        <div
          className={cn(
            "grid gap-2 border-b border-border/70 pb-3 text-[11px] uppercase tracking-[0.16em] text-muted-foreground",
            OVERVIEW_LAYOUT_CLASS,
          )}
        >
          <div className="hidden sm:block" aria-hidden="true" />
          <div className="grid" style={{ gridTemplateColumns: OVERVIEW_GRID_TEMPLATE }}>
            {TIMELINE_MONTHS.map((month, index) => (
              <div
                key={month.value}
                className="border-r border-border/50 px-1.5 last:border-r-0"
                style={{
                  gridColumn: `${index * WEEKS_PER_MONTH + 1} / ${(index + 1) * WEEKS_PER_MONTH + 1}`,
                }}
              >
                {month.label}
              </div>
            ))}
          </div>
        </div>

        {phases.length === 0 ? (
          <p className="pt-4 text-sm text-muted-foreground">
            No hay bloques para mostrar con los filtros actuales.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {phases.map(({ phase, moduleCount, summary }, index) => (
              <div key={phase} className={cn("grid gap-3 sm:items-center", OVERVIEW_LAYOUT_CLASS)}>
                <div>
                  <p className="text-sm font-medium">{phase}</p>
                  <p className="text-xs text-muted-foreground">
                    {moduleCount} módulos · {summary.total} items
                  </p>
                </div>

                <div className="grid gap-2">
                  <div className="grid h-4" style={{ gridTemplateColumns: OVERVIEW_GRID_TEMPLATE }}>
                    {Array.from({ length: TOTAL_SLOTS }, (_, slotIndex) => {
                      const slot = slotIndex + 1;

                      return (
                        <div
                          key={slot}
                          className={cn(
                            "border-r border-border/30 last:border-r-0",
                            slot % WEEKS_PER_MONTH === 1 && "bg-muted/20",
                          )}
                        />
                      );
                    })}

                    <div
                      className={cn(
                        "col-start-1 row-start-1 h-4 rounded-full border",
                        OVERVIEW_TONES[index % OVERVIEW_TONES.length],
                      )}
                      style={{
                        gridColumn: `${summary.startSlot} / ${Math.min(TOTAL_SLOTS, summary.endSlot) + 1}`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                    <span>
                      {labelForSlot(summary.startSlot)} a {labelForSlot(summary.endSlot)}
                    </span>
                    <span>{summary.progress}% promedio</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
