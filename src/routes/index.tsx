import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { GanttChart } from "@/components/GanttChart";
import { GanttOverview } from "@/components/GanttOverview";
import { TaskEditor } from "@/components/TaskEditor";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sparkles } from "lucide-react";
import {
  GanttFilters,
  GanttItem,
  GanttSelection,
  STATUS_LABELS,
  STORAGE_KEY,
  filterItems,
  loadItemsFromStorage,
  moduleKey,
  persistItems,
  resetStoredItems,
  summarize,
} from "@/lib/gantt-utils";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gantt Visualizer" },
      {
        name: "description",
        content:
          "Visualizador local de cronogramas Gantt con fases, módulos, tareas, hitos y persistencia en localStorage.",
      },
      { property: "og:title", content: "Planificador Gantt" },
      {
        property: "og:description",
        content: "Visualizador Gantt editable con timeline mensual y seguimiento persistido.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [items, setItems] = useState<GanttItem[]>([]);
  const [selection, setSelection] = useState<GanttSelection | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [filters, setFilters] = useState<GanttFilters>({
    phase: "all",
    module: "all",
    status: "all",
  });
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(new Set());
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  useEffect(() => {
    const nextItems = loadItemsFromStorage();
    setItems(nextItems);
    setSelection(null);
    setExpandedPhases(new Set(nextItems.map((item) => item.phase)));
    setExpandedModules(new Set(nextItems.map((item) => moduleKey(item.phase, item.module))));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) persistItems(items);
  }, [items, loaded]);

  const phases = useMemo(() => [...new Set(items.map((item) => item.phase))], [items]);
  const availableModules = useMemo(
    () => [
      ...new Set(
        items
          .filter((item) => filters.phase === "all" || item.phase === filters.phase)
          .map((item) => item.module),
      ),
    ],
    [items, filters.phase],
  );
  const filteredItems = filterItems(items, filters);
  const metricItems = filteredItems.length > 0 ? filteredItems : items;
  const stats = summarize(metricItems);

  useEffect(() => {
    if (filters.module !== "all" && !availableModules.includes(filters.module)) {
      setFilters((current) => ({ ...current, module: "all" }));
    }
  }, [availableModules, filters.module]);

  useEffect(() => {
    if (filteredItems.length === 0) {
      setSelection(null);
      return;
    }

    if (!selection) return;

    if (selection.kind === "task") {
      if (!filteredItems.some((item) => item.id === selection.id)) setSelection(null);
      return;
    }

    if (selection.kind === "phase") {
      if (!filteredItems.some((item) => item.phase === selection.id)) setSelection(null);
      return;
    }

    const [phase, moduleName] = selection.id.split("::");
    if (!filteredItems.some((item) => item.phase === phase && item.module === moduleName)) {
      setSelection(null);
    }
  }, [filteredItems, selection]);

  const updateItem = (updated: GanttItem) => {
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  };

  const resetItems = () => {
    const nextItems = resetStoredItems();
    setItems(nextItems);
    setSelection(null);
    setExpandedPhases(new Set(nextItems.map((item) => item.phase)));
    setExpandedModules(new Set(nextItems.map((item) => moduleKey(item.phase, item.module))));
  };

  const hasTaskSelection = selection?.kind === "task";

  const togglePhase = (phase: string) => {
    setExpandedPhases((current) => {
      const next = new Set(current);
      if (next.has(phase)) next.delete(phase);
      else next.add(phase);
      return next;
    });
  };

  const toggleModule = (key: string) => {
    setExpandedModules((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedPhases(new Set(items.map((item) => item.phase)));
    setExpandedModules(new Set(items.map((item) => moduleKey(item.phase, item.module))));
  };

  const collapseAll = () => {
    setExpandedPhases(new Set());
    setExpandedModules(new Set());
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-[480px] w-[480px] rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute top-1/2 -left-40 h-[400px] w-[400px] rounded-full bg-accent/30 blur-3xl" />
      </div>

      <header className="border-b border-border/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Planificador Gantt</h1>
              <p className="text-xs text-muted-foreground">
                Editor local de cronogramas con fases, módulos, tareas e hitos
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={resetItems}>
            Restaurar semilla
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] space-y-6 px-6 py-8">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Filas visibles"
            value={String(filteredItems.length)}
            help={`${items.length} operativas en total`}
          />
          <StatCard
            label="Hitos visibles"
            value={String(stats.milestones)}
            help={`${stats.inProgress} elementos en curso`}
          />
          <StatCard
            label="Progreso medio"
            value={`${stats.progress}%`}
            help={
              typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY)
                ? "Persistencia local activa"
                : "Semilla local"
            }
          />
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FilterField label="Fase">
              <select
                value={filters.phase}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, phase: event.target.value }))
                }
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-1 focus:ring-ring"
              >
                <option value="all">Todas las fases</option>
                {phases.map((phase) => (
                  <option key={phase} value={phase}>
                    {phase}
                  </option>
                ))}
              </select>
            </FilterField>

            <FilterField label="Módulo">
              <select
                value={filters.module}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, module: event.target.value }))
                }
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-1 focus:ring-ring"
              >
                <option value="all">Todos los módulos</option>
                {availableModules.map((moduleName) => (
                  <option key={moduleName} value={moduleName}>
                    {moduleName}
                  </option>
                ))}
              </select>
            </FilterField>

            <FilterField label="Estado">
              <select
                value={filters.status}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, status: event.target.value }))
                }
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-1 focus:ring-ring"
              >
                <option value="all">Todos los estados</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FilterField>
          </div>
        </section>

        <GanttOverview items={filteredItems} />

        <section
          className={cn(
            "grid grid-cols-1 gap-6",
            hasTaskSelection && "lg:grid-cols-[minmax(0,1fr)_340px]",
          )}
        >
          <GanttChart
            items={filteredItems}
            selection={selection}
            expandedPhases={expandedPhases}
            expandedModules={expandedModules}
            onSelect={setSelection}
            onTogglePhase={togglePhase}
            onToggleModule={toggleModule}
            onExpandAll={expandAll}
            onCollapseAll={collapseAll}
          />
          {hasTaskSelection ? (
            <TaskEditor
              items={items}
              selection={selection}
              onClose={() => setSelection(null)}
              onUpdate={updateItem}
              onReset={resetItems}
            />
          ) : null}
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value, help }: { label: string; value: string; help: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{help}</div>
    </div>
  );
}

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
