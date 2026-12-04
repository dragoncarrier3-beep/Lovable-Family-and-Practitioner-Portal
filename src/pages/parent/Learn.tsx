import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CheckCircle2, Clock3, ExternalLink, PencilLine } from "lucide-react";
import type { AreaId, Resource } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { completeTask } from "@/store/actions";
import { familyCalendar, orderedAreas } from "@/store/selectors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, ProgressBar } from "@/components/ui/misc";
import { PageHeader, SampleTag } from "@/components/domain";
import { COURSES_URL } from "@/components/Layouts";
import { KIND_ICON, ResourceDialog, useParent } from "./shared";

export function LearnPage() {
  const { s, user, family } = useParent();
  const cal = familyCalendar(family);
  const [filter, setFilter] = React.useState<AreaId | "all" | "general">("all");
  const [open, setOpen] = React.useState<Resource | null>(null);
  const all = [...s.resources].filter((r) => !r.area || family.enabledAreas.includes(r.area)).sort((a, b) => a.order - b.order);
  const list = all.filter((r) => filter === "all" || (filter === "general" ? !r.area : r.area === filter));
  const watched = new Set([
    ...s.tasks.filter((t) => t.familyId === family.id && t.kind === "learning" && t.status === "done" && t.resourceId).map((t) => t.resourceId!),
    ...s.learningForms.filter((l) => l.familyId === family.id).map((l) => l.resourceId),
  ]);
  const thisWeek = s.tasks.find((t) => t.familyId === family.id && t.week === cal.week && t.kind === "learning");
  const doneCount = all.filter((r) => watched.has(r.id)).length;

  const markWatched = (r: Resource) => {
    const todo = s.tasks.find((t) => t.familyId === family.id && t.kind === "learning" && t.resourceId === r.id && t.status === "todo");
    if (todo) {
      completeTask(todo.id, user.id);
      toast.success("Marked as watched", { description: "Ticked off in this week's activities too." });
    } else {
      toast.success("Lovely!", { description: "Share what you learned in your weekly learnings form." });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Support"
        title="Learn"
        subtitle="PLECS training videos, talks and printables, in the order we suggest. Each one feeds your weekly learnings."
        actions={
          <>
            <Button asChild variant="outline"><a href={COURSES_URL} target="_blank" rel="noreferrer">My courses <ExternalLink /></a></Button>
            <Button asChild variant="brand"><Link to="/parent/learnings"><PencilLine /> Share what you learned</Link></Button>
          </>
        }
      />

      <Card className="mb-5 flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="flex items-center gap-2"><span className="font-semibold text-ink">{doneCount} of {all.length} completed</span><SampleTag>Sample resources</SampleTag></div>
          <ProgressBar value={(doneCount / Math.max(1, all.length)) * 100} color="#B935E6" className="mt-2" />
        </div>
        {thisWeek?.resourceId && (
          <Button variant="soft" onClick={() => setOpen(s.resources.find((r) => r.id === thisWeek.resourceId) ?? null)}>
            This week: {s.resources.find((r) => r.id === thisWeek.resourceId)?.title}
          </Button>
        )}
      </Card>

      <div className="scrollbar-none -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {(["all", "general", ...orderedAreas(family)] as const).map((f) => {
          const on = filter === f;
          const label = f === "all" ? "All" : f === "general" ? "Getting started" : AREAS[f].short;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", on ? "border-brand-dark bg-brand-dark text-white" : "border-black/10 bg-white text-ink-soft hover:text-ink")}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((r, i) => {
          const Icon = KIND_ICON[r.kind];
          const a = r.area ? AREAS[r.area] : null;
          const isDone = watched.has(r.id);
          return (
            <motion.button
              key={r.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 12) * 0.03 }}
              onClick={() => setOpen(r)}
              className="card card-hover flex flex-col overflow-hidden text-left"
            >
              <div className="relative grid h-28 place-items-center" style={{ background: `linear-gradient(135deg, ${a?.soft ?? "#F5E8FC"}, #ffffff)` }}>
                <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-white text-[12px] font-semibold text-ink-soft shadow-soft">{r.order}</span>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-soft" style={{ color: a?.ink ?? "#8A1DB3" }}><Icon className="h-5 w-5" /></span>
                {isDone && <span className="absolute right-3 top-3 chip bg-white text-[#0B8A6B]"><CheckCircle2 className="h-3 w-3" />Done</span>}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="text-[14.5px] font-semibold leading-snug text-ink">{r.title}</div>
                <div className="mt-1 line-clamp-2 text-[12.5px] text-ink-soft">{r.description}</div>
                <div className="mt-auto flex items-center gap-2 pt-3 text-[12px] text-ink-faint">
                  <span className="chip bg-black/[0.04] text-ink-soft">{r.kind}</span>
                  <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />{r.minutes} min</span>
                  {a && <span className="ml-auto" style={{ color: a.ink }}>{a.short}</span>}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      <ResourceDialog resource={open} open={!!open} onOpenChange={(o) => !o && setOpen(null)} watched={open ? watched.has(open.id) : false} onWatched={() => open && markWatched(open)} />
    </div>
  );
}
