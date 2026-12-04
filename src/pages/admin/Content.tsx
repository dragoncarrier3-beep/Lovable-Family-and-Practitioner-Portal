import * as React from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, FileText, Link2, Mic, Pencil, Plus, Printer, Search, Upload, Video, MessageCircleHeart } from "lucide-react";
import type { AreaId, Resource } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { linkResourceToGoal, upsertResource } from "@/store/actions";
import { AREA_ORDER, AREAS } from "@/lib/areas";
import { ANSWERS } from "@/lib/askNat";
import { AreaChip, PageHeader, SampleTag } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Callout, moveResource } from "./adminKit";

const KIND_ICON: Record<Resource["kind"], React.ReactNode> = {
  Video: <Video />, Handout: <FileText />, Printable: <Printer />, "Radio talk": <Mic />, "Course link": <Link2 />,
};

export function ContentLibrary() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [q, setQ] = React.useState("");
  const [area, setArea] = React.useState<"all" | AreaId>("all");
  const [edit, setEdit] = React.useState<Resource | null>(null);
  const [linkFor, setLinkFor] = React.useState<Resource | null>(null);

  const sorted = [...s.resources].sort((a, b) => a.order - b.order);
  const list = sorted.filter((r) => (area === "all" || r.area === area) && `${r.title} ${r.description}`.toLowerCase().includes(q.toLowerCase()));
  const linkedGoals = (rid: string) => s.goalBank.filter((t) => t.resourceIds.includes(rid));
  const reach = (rid: string) => {
    const tids = new Set(linkedGoals(rid).map((t) => t.id));
    return new Set(s.goals.filter((g) => g.templateId && tids.has(g.templateId) && (g.status === "active" || g.status === "suggested")).map((g) => g.familyId)).size;
  };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Content"
        title="Content library"
        subtitle="Link a resource to a goal once, and every family allocated that goal sees it automatically."
        actions={<Button onClick={() => setEdit({ id: `r-${Date.now().toString(36)}`, title: "", kind: "Video", minutes: 5, area: null, description: "", order: sorted.length + 1 })}><Plus /> Add resource</Button>}
      />

      <Tabs defaultValue="resources">
        <TabsList className="w-fit">
          <TabsTrigger value="resources"><Video /> Resources ({s.resources.length})</TabsTrigger>
          <TabsTrigger value="nat"><MessageCircleHeart /> Ask Nat guide content</TabsTrigger>
        </TabsList>

        <TabsContent value="resources">
          <Callout icon={<Upload />} tone="teal">
            Only admins upload PLECS resources (handouts, printables), here. Parents and practitioners have no upload option anywhere. <span className="opacity-80">Demo: titles are sample content and no files are stored.</span>
          </Callout>
          <div className="mb-4 flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search resources" className="pl-9" />
            </div>
            <Select value={area} onChange={(e) => setArea(e.target.value as typeof area)} className="md:w-56">
              <option value="all">All areas</option>
              {AREA_ORDER.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
            </Select>
          </div>
          {list.length === 0 ? (
            <EmptyState icon={<Video />} title="No resources match" />
          ) : (
            <div className="card divide-y divide-black/[0.04] overflow-hidden">
              {list.map((r) => {
                const goals = linkedGoals(r.id);
                const i = sorted.findIndex((x) => x.id === r.id);
                return (
                  <div key={r.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="w-6 shrink-0 text-center font-display text-[15px] text-ink-faint">{i + 1}</span>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl [&_svg]:h-4 [&_svg]:w-4" style={{ background: r.area ? AREAS[r.area].soft : "#F4EEE6", color: r.area ? AREAS[r.area].ink : "#55534E" }}>{KIND_ICON[r.kind]}</span>
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-medium text-ink">{r.title}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-faint">
                          <Badge>{r.kind}</Badge> {r.minutes} min {r.area ? <AreaChip area={r.area} short /> : <span>· All families</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 pl-9 sm:pl-0">
                      <button onClick={() => setLinkFor(r)} className="mr-2 rounded-lg px-2 py-1 text-left text-[12px] text-ink-soft transition hover:bg-brand-cream">
                        <b className="font-semibold text-ink">{goals.length}</b> goal{goals.length === 1 ? "" : "s"} · reaches <b className="font-semibold text-ink">{reach(r.id)}</b> famil{reach(r.id) === 1 ? "y" : "ies"}
                      </button>
                      <Button variant="ghost" size="icon-sm" aria-label="Move up in Learn order" disabled={i === 0} onClick={() => moveResource(actor, r.id, -1)}><ArrowUp /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Move down in Learn order" disabled={i === sorted.length - 1} onClick={() => moveResource(actor, r.id, 1)}><ArrowDown /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Link to goals" onClick={() => setLinkFor(r)}><Link2 /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEdit(structuredClone(r))}><Pencil /></Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-2 text-[11.5px] text-ink-faint">The order here is the order families see in Learn, which feeds the weekly learnings form.</p>
        </TabsContent>

        <TabsContent value="nat">
          <Callout icon={<MessageCircleHeart />}>
            Ask Nat answers <b>only</b> from approved guide content. In production that's Natalie's own guides, run server-side through Lovable's built-in AI — no internet search, no child names or health results sent. The entries below are illustrative demo answers, not Natalie's writing.
          </Callout>
          <div className="grid gap-3 md:grid-cols-2">
            {ANSWERS.map((a) => (
              <Card key={a.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[14px] font-semibold">{a.title}</div>
                  <SampleTag>Demo</SampleTag>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[12.5px] text-ink-soft">{a.paragraphs[0].replace(/\*/g, "")}</p>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {a.keywords.slice(0, 6).map((k) => <span key={k} className="chip bg-black/[0.04] text-ink-faint">{k}</span>)}
                </div>
              </Card>
            ))}
          </div>
          <Card className="mt-4">
            <CardHeader title="Safety rules (always on)" subtitle="Applied before any answer is written" />
            <ul className="list-disc space-y-1 px-10 pb-5 pt-3 text-[13px] text-ink-soft">
              <li>Worrying messages (safety, wellbeing, crisis) stop the answer, flag the practitioner as urgent and show who to contact.</li>
              <li>Medical or diagnostic questions are redirected to the practitioner or GP.</li>
              <li>Unknown questions get “I'd rather not guess” — never an invented answer.</li>
              <li>Every answer ends with “Still stuck? Message your practitioner.”</li>
            </ul>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          {edit && (
            <>
              <DialogHeader title={s.resources.some((r) => r.id === edit.id) ? "Edit resource" : "Add a resource"} description="Videos and links point to the PLECS course platform; handouts are uploaded by admin." />
              <DialogBody className="space-y-4">
                <Field label="Title"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Type">
                    <Select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as Resource["kind"] })}>
                      {(["Video", "Handout", "Printable", "Radio talk", "Course link"] as const).map((k) => <option key={k}>{k}</option>)}
                    </Select>
                  </Field>
                  <Field label="Minutes"><Input type="number" min={1} value={edit.minutes} onChange={(e) => setEdit({ ...edit, minutes: Number(e.target.value) })} /></Field>
                  <Field label="Area">
                    <Select value={edit.area ?? ""} onChange={(e) => setEdit({ ...edit, area: (e.target.value || null) as AreaId | null })}>
                      <option value="">All families</option>
                      {AREA_ORDER.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
                    </Select>
                  </Field>
                </div>
                <Field label="Short description"><Textarea value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
                <Field label="Link (video, course or LearnDash lesson)" hint="Uploads of handouts are simulated in this demo."><Input value={edit.url ?? ""} onChange={(e) => setEdit({ ...edit, url: e.target.value })} placeholder="https://plecslearning.com.au/…" /></Field>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
                <Button disabled={!edit.title.trim()} onClick={() => { upsertResource(actor, edit); toast.success("Resource saved"); setEdit(null); }}>Save</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!linkFor} onOpenChange={(o) => !o && setLinkFor(null)}>
        <DialogContent wide>
          {linkFor && (
            <>
              <DialogHeader title={`Link “${linkFor.title}” to goals`} description={`Reaches ${reach(linkFor.id)} famil${reach(linkFor.id) === 1 ? "y" : "ies"} right now through their active goals.`} />
              <DialogBody>
                <div className="max-h-[55vh] space-y-1 overflow-y-auto rounded-xl border border-black/5 p-1.5 scrollbar-thin">
                  {s.goalBank
                    .filter((t) => !linkFor.area || t.area === linkFor.area)
                    .sort((a, b) => AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area) || a.level - b.level || a.sequence - b.sequence)
                    .map((t) => {
                      const on = t.resourceIds.includes(linkFor.id);
                      return (
                        <label key={t.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-brand-cream/60">
                          <input type="checkbox" checked={on} onChange={() => linkResourceToGoal(actor, t.id, linkFor.id, !on)} className="h-4 w-4 accent-[#B935E6]" />
                          <span className="font-mono text-[11.5px] text-ink-faint">{t.id}</span>
                          <span className="flex-1 text-[13px]">{t.title}</span>
                          {!linkFor.area && <AreaChip area={t.area} short />}
                        </label>
                      );
                    })}
                </div>
              </DialogBody>
              <DialogFooter><Button onClick={() => setLinkFor(null)}>Done</Button></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
