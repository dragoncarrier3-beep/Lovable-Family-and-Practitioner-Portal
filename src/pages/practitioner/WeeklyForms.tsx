import * as React from "react";
import { Link } from "react-router-dom";
import * as D from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { BellRing, CheckCheck, Inbox } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { checkInThisWeek, familyById, familyCalendar, missedLastWeek, visibleFamilies } from "@/store/selectors";
import { Card, EmptyState, Segmented } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { SheetContent, SheetDescription, SheetTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/domain";
import { FormCard, familyFeed, type FeedItem } from "./workflows/FormsPanel";
import { markOneCheckInRead, remindParent } from "./helpers";
import { useFamilyBase } from "./shared";

export function WeeklyForms() {
  const s = useDemo();
  const user = useCurrentUser();
  const base = useFamilyBase();
  const fams = visibleFamilies(s, user);
  const ids = fams.map((f) => f.id);
  const [week, setWeek] = React.useState<"this" | "last" | "all">("this");
  const [type, setType] = React.useState<"all" | "checkin" | "learning">("all");
  const [open, setOpen] = React.useState<FeedItem | null>(null);
  const [nudged, setNudged] = React.useState<string[]>([]);

  const feed = familyFeed(s, ids).filter((e) => {
    const f = familyById(s, e.item.familyId)!;
    const cur = familyCalendar(f).week;
    if (week === "this" && e.item.week !== cur) return false;
    if (week === "last" && e.item.week !== cur - 1) return false;
    if (type !== "all" && e.kind !== type) return false;
    return true;
  });
  const awaiting = fams.filter((f) => !checkInThisWeek(s, f));
  const unread = feed.filter((e) => !e.item.readByPractitioner).length;

  const openItem = (e: FeedItem) => {
    setOpen(e);
    if (!e.item.readByPractitioner) markOneCheckInRead(e.kind, e.item.id);
  };

  return (
    <div className="mx-auto max-w-[1300px]">
      <PageHeader title="Weekly forms" subtitle="Check-ins and weekly learnings from your families. New ones are marked until you open them." />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Segmented value={week} onChange={setWeek} options={[{ value: "this", label: "This week" }, { value: "last", label: "Last week" }, { value: "all", label: "All" }]} />
            <Segmented value={type} onChange={setType} options={[{ value: "all", label: "Both" }, { value: "checkin", label: "Check-ins" }, { value: "learning", label: "Learnings" }]} />
            {unread > 0 && <span className="chip bg-brand-purple text-white">{unread} new</span>}
          </div>
          {feed.length === 0 ? (
            <EmptyState icon={<Inbox />} title="No forms for this filter" />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {feed.slice(0, 40).map((e) => <FormCard key={e.item.id} entry={e} showFamily onOpen={() => openItem(e)} />)}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-1 font-semibold">Awaiting this week's check-in</div>
            <div className="mb-3 text-[12px] text-ink-faint">{awaiting.length} of {fams.length} families · forms close Sunday</div>
            <div className="space-y-2">
              {awaiting.map((f) => (
                <div key={f.id} className="flex items-center gap-2 rounded-xl bg-brand-cream/70 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <Link to={`${base}${f.id}?tab=forms`} className="text-[13px] font-semibold hover:underline">{f.childFirstName}'s family</Link>
                    <div className="text-[11px] text-ink-faint">{missedLastWeek(s, f) ? "Also missed last week" : "Usually on time"}</div>
                  </div>
                  <Button
                    size="sm"
                    variant={nudged.includes(f.id) ? "ghost" : "outline"}
                    disabled={nudged.includes(f.id)}
                    onClick={() => {
                      remindParent(f.id, user.id, "checkin");
                      setNudged((n) => [...n, f.id]);
                      toast.success(`Gentle nudge sent to ${f.parentFirstName}`, { description: "Simulated — the email only says there's something new in the portal." });
                    }}
                  >
                    {nudged.includes(f.id) ? <><CheckCheck /> Sent</> : <><BellRing /> Nudge</>}
                  </Button>
                </div>
              ))}
              {!awaiting.length && <div className="text-[13px] text-[#0B8A6B]">Everyone has checked in 🎉</div>}
            </div>
          </Card>
        </div>
      </div>

      <D.Root open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent>
          {open && (
            <>
              <div className="border-b border-black/5 bg-white px-6 py-5">
                <SheetTitle className="font-display text-xl">{familyById(s, open.item.familyId)?.childFirstName}'s family</SheetTitle>
                <SheetDescription className="text-[13px] text-ink-soft">{open.kind === "checkin" ? "Weekly check-in" : "Weekly learnings"} · week {open.item.week}</SheetDescription>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <FormCard entry={open} />
                <Button asChild variant="outline" className="w-full"><Link to={`${base}${open.item.familyId}`}>Open family workspace</Link></Button>
              </div>
            </>
          )}
        </SheetContent>
      </D.Root>
    </div>
  );
}
