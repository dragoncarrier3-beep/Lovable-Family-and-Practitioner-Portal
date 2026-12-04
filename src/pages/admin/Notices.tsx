import * as React from "react";
import { toast } from "sonner";
import { Megaphone, PartyPopper, Pencil, Plus, Trash2, X, Info } from "lucide-react";
import type { Notice } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { upsertNotice } from "@/store/actions";
import { fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Badge, EmptyState, Segmented } from "@/components/ui/misc";
import { Switch } from "@/components/ui/primitives";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { deleteNotice } from "./adminKit";

/** Mirrors how a notice appears at the top of a parent's Home. */
export function NoticePreview({ n }: { n: Pick<Notice, "title" | "body" | "tone"> }) {
  const celebrate = n.tone === "celebrate";
  return (
    <div className={cn("relative flex gap-3 rounded-2xl border px-4 py-3.5 pr-10", celebrate ? "border-brand-teal/30 bg-[#E3FAF3]/70" : "border-brand-blue/15 bg-[#E8ECFE]/60")}>
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", celebrate ? "bg-white text-[#0B8A6B]" : "bg-white text-[#2238C8]")}>
        {celebrate ? <PartyPopper className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
      </span>
      <div className="min-w-0">
        <div className="text-[14px] font-semibold text-ink">{n.title || "Notice title"}</div>
        <div className="mt-0.5 text-[13px] text-ink-soft">{n.body || "A short, friendly message for families."}</div>
      </div>
      <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full text-ink-faint" aria-hidden><X className="h-3.5 w-3.5" /></span>
    </div>
  );
}

export function NoticesAdmin() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [edit, setEdit] = React.useState<{ id?: string; title: string; body: string; tone: "info" | "celebrate"; active: boolean } | null>(null);
  const dismissedBy = (id: string) => Object.values(s.dismissedNotices).filter((l) => l.includes(id)).length;
  const parents = s.users.filter((u) => u.role === "parent" && u.status === "active").length;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Content"
        title="Important notices"
        subtitle="Shown at the top of every family's Home until they dismiss it — holiday closures, schedule changes, good news."
        actions={<Button onClick={() => setEdit({ title: "", body: "", tone: "info", active: true })}><Plus /> New notice</Button>}
      />
      {s.notices.length === 0 ? (
        <EmptyState icon={<Megaphone />} title="No notices" body="Create one to show it on every family's Home." />
      ) : (
        <div className="space-y-3">
          {s.notices.map((n) => (
            <div key={n.id} className="card p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge color={n.active ? "#0B8A6B" : "#55534E"}>{n.active ? "Showing to families" : "Hidden"}</Badge>
                <span className="text-[12px] text-ink-faint">Published {fmtDate(n.at)} · dismissed by {dismissedBy(n.id)} of {parents} parents</span>
                <div className="ml-auto flex items-center gap-1">
                  <Switch checked={n.active} onCheckedChange={(v) => { upsertNotice(actor, { ...n, active: v }); toast.success(v ? "Notice is showing" : "Notice hidden"); }} aria-label="Show to families" />
                  <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEdit({ id: n.id, title: n.title, body: n.body, tone: n.tone, active: n.active })}><Pencil /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Remove" onClick={() => { deleteNotice(actor, n.id); toast("Notice removed"); }}><Trash2 /></Button>
                </div>
              </div>
              <div className={cn(!n.active && "opacity-50")}><NoticePreview n={n} /></div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent wide>
          {edit && (
            <>
              <DialogHeader title={edit.id ? "Edit notice" : "New notice"} description="Keep it short and warm. No family names or health details." />
              <DialogBody className="space-y-4">
                <Field label="Title"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="e.g. Holiday closure" /></Field>
                <Field label="Message"><Textarea value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></Field>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Segmented value={edit.tone} onChange={(t) => setEdit({ ...edit, tone: t })} options={[{ value: "info", label: <span className="inline-flex items-center gap-1.5"><Info className="h-3.5 w-3.5" />Information</span> }, { value: "celebrate", label: <span className="inline-flex items-center gap-1.5"><PartyPopper className="h-3.5 w-3.5" />Good news</span> }]} />
                  <label className="flex items-center gap-2 text-[13px] text-ink-soft">Show to families now <Switch checked={edit.active} onCheckedChange={(v) => setEdit({ ...edit, active: v })} /></label>
                </div>
                <div>
                  <div className="label-eyebrow mb-2">Preview — as parents see it on Home</div>
                  <div className="rounded-2xl bg-background p-3"><NoticePreview n={edit} /></div>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
                <Button disabled={!edit.title.trim() || !edit.body.trim()} onClick={() => { upsertNotice(actor, edit); toast.success(edit.id ? "Notice updated" : "Notice published"); setEdit(null); }}>
                  {edit.id ? "Save" : "Publish notice"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
