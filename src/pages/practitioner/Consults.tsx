import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ClipboardList, Phone } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { consultsAwaiting, familyById, userName, visibleFamilies } from "@/store/selectors";
import { Card, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { PageHeader } from "@/components/domain";
import { daysFrom, fmtDateTime, relDay } from "@/lib/dates";
import { ConsultComposer, ConsultStatusChip } from "./workflows/ConsultComposer";
import { useFamilyBase } from "./shared";

export function ConsultsPage() {
  const s = useDemo();
  const user = useCurrentUser();
  const base = useFamilyBase();
  const ids = visibleFamilies(s, user).map((f) => f.id);
  const [open, setOpen] = React.useState<string | null>(null);
  const awaiting = consultsAwaiting(s, ids).sort((a, b) => a.at.localeCompare(b.at));
  const done = s.consults.filter((c) => ids.includes(c.familyId) && c.goalUpdateDoneAt).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const upcoming = s.consults.filter((c) => ids.includes(c.familyId) && daysFrom(c.at) >= 0 && new Date(c.at).getTime() > Date.now()).sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div className="mx-auto max-w-[1300px]">
      <PageHeader
        title="Consult actions"
        subtitle="Nothing from a consult is left un-actioned. Each held consult stays here until its actions are added to the family's goals — flagged gently after 2 days."
      />
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="label-eyebrow mb-2">Awaiting goal update</div>
          {awaiting.length === 0 ? (
            <EmptyState icon={<CheckCircle2 />} title="All consults are actioned" body="Every held consult has its actions in the portal." />
          ) : (
            <div className="space-y-2.5">
              {awaiting.map((c) => {
                const f = familyById(s, c.familyId)!;
                return (
                  <Card key={c.id} className="flex flex-wrap items-center gap-3 p-4" style={c.overdue ? { borderColor: "#FFE49A" } : undefined}>
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-purple/10 text-[#8A1DB3]"><Phone className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold">{c.type} · {f.childFirstName}'s family</div>
                      <div className="text-[12px] text-ink-faint">{fmtDateTime(c.at)} · {relDay(c.at)} · {userName(s, c.practitionerId)}</div>
                    </div>
                    <ConsultStatusChip c={c} />
                    <Button size="sm" variant="brand" onClick={() => setOpen(c.id)}><ClipboardList /> Add actions</Button>
                  </Card>
                );
              })}
            </div>
          )}
          <div className="label-eyebrow mb-2 mt-6">Recently actioned</div>
          <Card className="divide-y divide-black/5">
            {done.map((c) => {
              const f = familyById(s, c.familyId)!;
              const n = s.tasks.filter((t) => t.consultId === c.id).length;
              return (
                <Link key={c.id} to={`${base}${f.id}?tab=consults`} className="flex items-center gap-3 px-4 py-3 text-[13px] transition hover:bg-brand-cream/50">
                  <CheckCircle2 className="h-4 w-4 text-[#0B8A6B]" />
                  <span className="flex-1"><b className="font-semibold">{f.childFirstName}</b> · {c.type}</span>
                  <span className="text-[12px] text-ink-faint">{n} action{n === 1 ? "" : "s"} · {relDay(c.at)}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-faint" />
                </Link>
              );
            })}
            {!done.length && <div className="px-4 py-5 text-sm text-ink-faint">None yet.</div>}
          </Card>
        </div>
        <Card>
          <div className="border-b border-black/5 px-5 py-4 font-semibold">Booked consults</div>
          <div className="divide-y divide-black/5">
            {upcoming.map((c) => {
              const f = familyById(s, c.familyId)!;
              const prevActions = s.tasks.filter((t) => t.familyId === f.id && t.kind === "consult-action");
              const open = prevActions.filter((t) => t.status !== "done").length;
              return (
                <Link key={c.id} to={`${base}${f.id}?tab=consults`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-brand-cream/50">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold">{f.childFirstName} · {c.type}</div>
                    <div className="text-[11.5px] text-ink-faint">{fmtDateTime(c.at)} · {userName(s, c.practitionerId)}</div>
                  </div>
                  {open > 0 && <span className="chip bg-[#FFF3D6] text-[#8A6200]">{open} action{open > 1 ? "s" : ""} to review</span>}
                  <span className="text-[12px] text-ink-faint">{relDay(c.at)}</span>
                </Link>
              );
            })}
          </div>
          <div className="px-5 py-3 text-[11.5px] text-ink-faint">Each consult opens with last time's actions and their status, so they're reviewed first.</div>
        </Card>
      </div>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent wide className="bg-brand-cream">
          <DialogHeader title="Add consult actions" description="Each action becomes a task under a goal, a new goal, or a dated to-do — in plain words." />
          <DialogBody className="pb-6">{open && <ConsultComposer consultId={open} onDone={() => setOpen(null)} />}</DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}
