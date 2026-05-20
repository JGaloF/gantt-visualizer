import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { X } from "lucide-react";
import {
  GanttItem,
  GanttSelection,
  STATUS_LABELS,
  formatRange,
  labelForSlot,
  normalizeTaskUpdate,
  spanLabel,
  statusTone,
  summarize,
} from "@/lib/gantt-utils";

type Props = {
  items: GanttItem[];
  selection: GanttSelection | null;
  onClose: () => void;
  onUpdate: (item: GanttItem) => void;
  onReset: () => void;
};

export function TaskEditor({ items, selection, onClose, onUpdate, onReset }: Props) {
  if (!selection) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Selecciona una fila del Gantt para ver detalle y editar su seguimiento.
      </div>
    );
  }

  if (selection.kind === "phase") {
    const phaseItems = items.filter((item) => item.phase === selection.id);
    const summary = summarize(phaseItems);
    return (
      <SummaryCard
        title={selection.id}
        subtitle="Fila de fase para lectura agregada y navegación del recorrido."
        badges={[
          { label: "Items", value: String(summary.total) },
          { label: "Promedio", value: `${summary.progress}%` },
          { label: "Hitos", value: String(summary.milestones) },
          {
            label: "Ventana",
            value: `${labelForSlot(summary.startSlot)} -> ${labelForSlot(summary.endSlot)}`,
          },
        ]}
        onClose={onClose}
        onReset={onReset}
      />
    );
  }

  if (selection.kind === "module") {
    const [phase, moduleName] = selection.id.split("::");
    const moduleItems = items.filter((item) => item.phase === phase && item.module === moduleName);
    const summary = summarize(moduleItems);
    return (
      <SummaryCard
        title={moduleName}
        subtitle={`${phase} · fila de módulo para navegar el bloque de tareas.`}
        badges={[
          { label: "Items", value: String(summary.total) },
          { label: "Promedio", value: `${summary.progress}%` },
          { label: "En curso", value: String(summary.inProgress) },
          {
            label: "Ventana",
            value: `${labelForSlot(summary.startSlot)} -> ${labelForSlot(summary.endSlot)}`,
          },
        ]}
        onClose={onClose}
        onReset={onReset}
      />
    );
  }

  const task = items.find((item) => item.id === selection.id);
  if (!task)
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        La tarea seleccionada ya no está disponible.
      </div>
    );

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Panel de detalle
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight">{task.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {task.phase} · {task.module} · {formatRange(task)}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="shrink-0"
          aria-label="Cerrar panel de detalle"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DetailChip label="Tipo" value={task.isMilestone ? "Hito" : "Tarea"} />
        <DetailChip label="Entregable" value={task.deliverable} />
        <DetailChip label="Ventana" value={spanLabel(task)} />
        <DetailChip label="Base" value={task.detail} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Estado</Label>
          <Badge variant="outline" className={statusTone(task.status)}>
            {STATUS_LABELS[task.status]}
          </Badge>
        </div>
        <Select
          value={task.status}
          onValueChange={(value) =>
            onUpdate(normalizeTaskUpdate({ ...task, status: value as GanttItem["status"] }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecciona estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="planificado">Planificado</SelectItem>
            <SelectItem value="en_curso">En curso</SelectItem>
            <SelectItem value="completado">Completado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Progreso</Label>
          <span className="text-sm text-muted-foreground">{task.progress}%</span>
        </div>
        <Progress value={task.progress} className="h-2.5" />
        <Slider
          value={[task.progress]}
          max={100}
          step={1}
          onValueChange={([value]) =>
            onUpdate(normalizeTaskUpdate({ ...task, progress: value ?? 0 }))
          }
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Nota de seguimiento</Label>
        <Textarea
          id="note"
          value={task.note}
          onChange={(event) => onUpdate(normalizeTaskUpdate({ ...task, note: event.target.value }))}
          placeholder="Observaciones de avance, riesgos o decisiones..."
          className="min-h-28"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="detail">Detalle base</Label>
        <Input id="detail" value={task.detail} readOnly className="text-muted-foreground" />
      </div>

      <Button type="button" variant="outline" onClick={onReset} className="w-full">
        Restaurar semilla local
      </Button>
    </div>
  );
}

function SummaryCard({
  title,
  subtitle,
  badges,
  onClose,
  onReset,
}: {
  title: string;
  subtitle: string;
  badges: { label: string; value: string }[];
  onClose: () => void;
  onReset: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Panel de detalle
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="shrink-0"
          aria-label="Cerrar panel de detalle"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {badges.map((badge) => (
          <DetailChip
            key={`${badge.label}-${badge.value}`}
            label={badge.label}
            value={badge.value}
          />
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Las filas de fase y módulo se usan para lectura operativa. La edición queda reservada para
        tareas e hitos.
      </p>

      <Button type="button" variant="outline" onClick={onReset} className="w-full">
        Restaurar semilla local
      </Button>
    </div>
  );
}

function DetailChip({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-lg border border-border bg-background/40 p-3">
      <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </article>
  );
}
