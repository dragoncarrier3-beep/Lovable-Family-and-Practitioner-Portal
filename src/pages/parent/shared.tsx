import * as React from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Download, FileText, Headphones, Link2, Play, Printer, Radio } from "lucide-react";
import type { Family, Resource, Task } from "@/data/types";
import { getState, mutate, useCurrentUser, useDemo } from "@/store/store";
import { completeTask, undoTask } from "@/store/actions";
import { visibleFamilies } from "@/store/selectors";
import { AREAS } from "@/lib/areas";
import { areaProgress } from "@/lib/engine";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { AreaChip, PrivacyNote, SampleTag, celebrate } from "@/components/domain";
import { cn } from "@/lib/utils";

/** The parent persona's own family (frontend demo of "parents see only their own child"). */
export function useParent() {
  const s = useDemo();
  const user = useCurrentUser();
  const family = visibleFamilies(s, user)[0] as Family;
  return { s, user, family };
}

// ── Parent-only helper mutations ────────────────────────────────────────────
export function setTaskNote(taskId: string, note: string) {
  mutate((d) => {
    const t = d.tasks.find((x) => x.id === taskId);
    if (t) t.note = note;
  });
}

// ── Resources ──────────────────────────────────────────────────────────────
export const KIND_ICON: Record<Resource["kind"], typeof Play> = {
  Video: Play,
  Handout: FileText,
  Printable: Printer,
  "Radio talk": Radio,
  "Course link": Link2,
};

export function ResourceDialog({
  resource, open, onOpenChange, onWatched, watched,
}: { resource: Resource | null; open: boolean; onOpenChange: (o: boolean) => void; onWatched?: () => void; watched?: boolean }) {
  if (!resource) return null;
  const a = resource.area ? AREAS[resource.area] : null;
  const color = a?.color ?? "#B935E6";
  const playable = resource.kind === "Video" || resource.kind === "Radio talk";
  const Icon = resource.kind === "Radio talk" ? Headphones : KIND_ICON[resource.kind];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide>
        <DialogHeader title={resource.title} description={`${resource.kind} · ${resource.minutes} min`} />
        <DialogBody>
          <div
            className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-2xl"
            style={{ background: `linear-gradient(135deg, ${color}1F, ${color}0A 55%, #FFC2191A)` }}
          >
            <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full opacity-40" style={{ background: `${color}33` }} />
            <div className="absolute -bottom-12 right-6 h-48 w-48 rounded-full bg-brand-teal/10" />
            <div className="absolute bottom-8 left-10 h-16 w-16 rounded-full bg-brand-yellow/15" />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative flex flex-col items-center gap-3 text-center"
            >
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white shadow-lift" style={{ color }}>
                <Icon className="h-7 w-7" />
              </span>
              <span className="max-w-xs px-4 text-sm font-medium text-ink">{playable ? "Sample video placeholder" : "Sample resource preview"}</span>
              <SampleTag>Real PLECS content is linked in production</SampleTag>
            </motion.div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {resource.area && <AreaChip area={resource.area} />}
            <span className="chip bg-black/[0.04] text-ink-soft">{resource.kind}</span>
          </div>
          <p className="mt-2 text-sm text-ink-soft">{resource.description}</p>
        </DialogBody>
        <DialogFooter>
          {!playable && (
            <Button variant="outline" onClick={() => toast.success("Download started (simulated)", { description: "PLECS handouts are added by admin in the content library." })}>
              <Download /> Download
            </Button>
          )}
          {onWatched ? (
            <Button variant="brand" disabled={watched} onClick={() => { onWatched(); onOpenChange(false); }}>
              {watched ? "Already completed" : playable ? "Mark as watched" : "Mark as read"}
            </Button>
          ) : (
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Task completion (shared by Home and Goal detail) ───────────────────────
export function useTaskCompletion(family: Family) {
  const nav = useNavigate();
  const user = useCurrentUser();
  const s = useDemo();
  const [resource, setResource] = React.useState<{ res: Resource; task: Task } | null>(null);
  const [noteFor, setNoteFor] = React.useState<Task | null>(null);
  const [note, setNote] = React.useState("");

  const finish = (task: Task) => {
    const r = completeTask(task.id, user.id);
    if (r.area && r.awarded) {
      const fresh = getState();
      const p = areaProgress(family.id, r.area, fresh.points, fresh.goals, fresh.config);
      celebrate("small");
      toast.success(`+${r.awarded} points · ${AREAS[r.area].name} now ${p.pct}%`, {
        description: r.levelUp ? `Wonderful progress — ${AREAS[r.area].name} reached Level ${p.level}!` : "Small steps, wonderful progress.",
        action: { label: "Add a note", onClick: () => { setNote(""); setNoteFor(task); } },
      });
      if (r.levelUp) setTimeout(() => celebrate("big"), 250);
    } else {
      toast.success("Ticked off — lovely work!", { action: { label: "Add a note", onClick: () => { setNote(""); setNoteFor(task); } } });
    }
    if (r.allDone) {
      setTimeout(() => celebrate("big"), 400);
      toast("Every activity this week is done 🎉", { description: "That's a wonderful week for your family." });
    }
  };

  const toggle = (task: Task) => {
    if (task.kind === "form") {
      nav(task.formType === "learnings" ? "/parent/learnings" : "/parent/checkin");
      return;
    }
    if (task.status === "done") {
      undoTask(task.id, user.id);
      toast("Marked as not done yet", { description: "No problem — tick it again when it's done." });
      return;
    }
    if (task.kind === "learning" && task.resourceId) {
      const res = s.resources.find((r) => r.id === task.resourceId);
      if (res) {
        setResource({ res, task });
        return;
      }
    }
    finish(task);
  };

  const ui = (
    <>
      <ResourceDialog
        resource={resource?.res ?? null}
        open={!!resource}
        onOpenChange={(o) => !o && setResource(null)}
        watched={resource?.task.status === "done"}
        onWatched={() => resource && finish(resource.task)}
      />
      <Dialog open={!!noteFor} onOpenChange={(o) => !o && setNoteFor(null)}>
        <DialogContent>
          <DialogHeader title="How did it go?" description={noteFor?.title} />
          <DialogBody>
            <Textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="A sentence is plenty — e.g. “Much calmer tonight!”" />
            <PrivacyNote className="mt-2" />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNoteFor(null)}>Skip</Button>
            <Button
              variant="brand"
              disabled={!note.trim()}
              onClick={() => {
                if (noteFor) setTaskNote(noteFor.id, note.trim());
                setNoteFor(null);
                toast.success("Note saved", { description: "Your practitioner can see it with this task." });
              }}
            >
              Save note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  return { toggle, ui, openResource: (res: Resource, task: Task) => setResource({ res, task }) };
}

// ── Charts ────────────────────────────────────────────────────────────────
export function ChartTooltip({ active, payload, label, suffix = "" }: { active?: boolean; payload?: { name: string; value: number; color: string; dataKey: string }[]; label?: string; suffix?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-black/5 bg-white px-3 py-2 text-xs shadow-lift">
      <div className="mb-1 font-semibold text-ink">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="flex-1">{p.name}</span>
          <span className="font-medium tabular-nums text-ink">{p.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

export function SectionTitle({ title, action, className }: { title: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-3", className)}>
      <h2 className="font-display text-[21px] leading-tight text-ink">{title}</h2>
      {action}
    </div>
  );
}
