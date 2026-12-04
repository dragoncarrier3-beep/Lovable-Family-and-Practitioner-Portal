import * as React from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Building2, CalendarPlus, ClipboardList, Download, FileText, Link2, Pencil, Plus, Trash2, Video } from "lucide-react";
import type { AreaId, OnboardingStep } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { moveOnboardingStep, removeOnboardingStep, upsertOnboardingStep } from "@/store/actions";
import { AREA_ORDER, AREAS } from "@/lib/areas";
import { AreaChip, PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge, Card } from "@/components/ui/misc";
import { Switch } from "@/components/ui/primitives";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";

const STAGES: Record<number, string> = {
  1: "Welcome and getting to know PLECS",
  2: "Let's get you booked in",
  3: "Get ready",
  4: "Complete your questionnaires",
};
const ACTION_ICON: Record<string, React.ReactNode> = {
  video: <Video />, link: <Link2 />, booking: <CalendarPlus />, download: <Download />, form: <FileText />,
};

export function OnboardingEditor() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [edit, setEdit] = React.useState<OnboardingStep | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<OnboardingStep | null>(null);

  const visibleFor = (programId: string) => {
    const prog = s.programs.find((p) => p.id === programId)!;
    return s.onboarding.filter((st) => (!st.centreOnly || prog.centreSessions) && (!st.areas || st.areas.some((a) => prog.areas.includes(a)))).length;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Content"
        title="Get Started editor"
        subtitle="The onboarding checklist every family sees. Add, edit, reorder or remove steps without code."
        actions={<Button onClick={() => setEdit({ id: `ob-${Date.now().toString(36)}`, stage: 1, title: "", detail: "", order: 0 })}><Plus /> Add step</Button>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {s.programs.map((p) => (
          <Card key={p.id} className="flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-purple/10 text-[#8A1DB3]"><ClipboardList className="h-4 w-4" /></span>
            <div>
              <div className="text-[13px] text-ink-soft">{p.name} family sees</div>
              <div className="font-display text-xl">{visibleFor(p.id)} of {s.onboarding.length} steps</div>
            </div>
          </Card>
        ))}
      </div>

      <div className="space-y-5">
        {[1, 2, 3, 4].map((stage) => {
          const steps = s.onboarding.filter((st) => st.stage === stage).sort((a, b) => a.order - b.order);
          return (
            <section key={stage} className="card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-black/5 bg-brand-cream/50 px-5 py-3">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-dark text-[12px] font-semibold text-white">{stage}</span>
                <div className="font-semibold">{STAGES[stage]}</div>
                <span className="ml-auto text-[12px] text-ink-faint">{steps.length} steps</span>
              </div>
              <div className="divide-y divide-black/[0.04]">
                {steps.map((st, i) => (
                  <div key={st.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-sand text-ink-soft [&_svg]:h-4 [&_svg]:w-4">{st.action ? ACTION_ICON[st.action] : <ClipboardList />}</span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-ink">{st.title}</div>
                        <div className="text-[12px] text-ink-faint">{st.detail}</div>
                        {(st.centreOnly || st.areas) && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {st.centreOnly && <Badge color="#2238C8"><Building2 className="h-3 w-3" /> Centre programs only</Badge>}
                            {st.areas?.map((a) => <AreaChip key={a} area={a} short />)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 pl-11 sm:pl-0">
                      <Button variant="ghost" size="icon-sm" aria-label="Move up" disabled={i === 0} onClick={() => moveOnboardingStep(actor, st.id, -1)}><ArrowUp /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Move down" disabled={i === steps.length - 1} onClick={() => moveOnboardingStep(actor, st.id, 1)}><ArrowDown /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEdit(structuredClone(st))}><Pencil /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Remove" onClick={() => setConfirmDel(st)}><Trash2 /></Button>
                    </div>
                  </div>
                ))}
                {!steps.length && <div className="px-5 py-6 text-center text-[13px] text-ink-faint">No steps in this stage yet.</div>}
              </div>
            </section>
          );
        })}
      </div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent wide>
          {edit && (
            <>
              <DialogHeader title={s.onboarding.some((x) => x.id === edit.id) ? "Edit step" : "Add a step"} description="Each step can hold a short explanation and one action." />
              <DialogBody className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Title" className="sm:col-span-2"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
                  <Field label="Stage">
                    <Select value={edit.stage} onChange={(e) => setEdit({ ...edit, stage: Number(e.target.value) as OnboardingStep["stage"] })}>
                      {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}. {STAGES[n]}</option>)}
                    </Select>
                  </Field>
                </div>
                <Field label="Short explanation"><Textarea value={edit.detail} onChange={(e) => setEdit({ ...edit, detail: e.target.value })} /></Field>
                <Field label="Action">
                  <Select value={edit.action ?? ""} onChange={(e) => setEdit({ ...edit, action: (e.target.value || undefined) as OnboardingStep["action"] })}>
                    <option value="">Tick-off only</option>
                    <option value="video">Watch a video</option>
                    <option value="link">Open a link</option>
                    <option value="booking">Booking button</option>
                    <option value="download">Download</option>
                    <option value="form">Form</option>
                  </Select>
                </Field>
                <label className="flex items-center justify-between rounded-xl bg-brand-cream px-3 py-2.5 text-[13px]">
                  <span>Only for programs with centre sessions</span>
                  <Switch checked={!!edit.centreOnly} onCheckedChange={(v) => setEdit({ ...edit, centreOnly: v || undefined })} />
                </label>
                <div>
                  <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Only show when one of these areas is enabled <span className="font-normal text-ink-faint">(none = everyone)</span></div>
                  <div className="flex flex-wrap gap-1.5">
                    {AREA_ORDER.map((a: AreaId) => {
                      const on = !!edit.areas?.includes(a);
                      return (
                        <button key={a} type="button" onClick={() => {
                          const next = on ? (edit.areas ?? []).filter((x) => x !== a) : [...(edit.areas ?? []), a];
                          setEdit({ ...edit, areas: next.length ? next : undefined });
                        }}
                          className="chip border py-1"
                          style={on ? { background: AREAS[a].soft, color: AREAS[a].ink, borderColor: AREAS[a].ring } : { borderColor: "rgba(0,0,0,0.1)", color: "#8A867E" }}
                        >
                          {AREAS[a].name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
                <Button disabled={!edit.title.trim()} onClick={() => { upsertOnboardingStep(actor, edit); toast.success("Step saved", { description: "Every family's Get Started list updates straight away." }); setEdit(null); }}>Save step</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <DialogContent>
          <DialogHeader title="Remove this step?" description={confirmDel ? `“${confirmDel.title}” will disappear from every family's Get Started checklist.` : ""} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDel(null)}>Keep it</Button>
            <Button variant="pink" onClick={() => { removeOnboardingStep(actor, confirmDel!.id); toast("Step removed"); setConfirmDel(null); }}><Trash2 /> Remove step</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
