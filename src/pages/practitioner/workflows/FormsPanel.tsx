import * as React from "react";
import { BookOpen, HandHeart, Smile } from "lucide-react";
import type { CheckIn, LearningForm } from "@/data/types";
import { useDemo } from "@/store/store";
import { familyById } from "@/store/selectors";
import { Card, EmptyState } from "@/components/ui/misc";
import { AreaChip } from "@/components/domain";
import { fmtDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const MOODS = ["", "Tough", "Bumpy", "Okay", "Good", "Great"];
export const MOOD_EMOJI = ["", "🌧️", "🌥️", "⛅", "🌤️", "☀️"];

export type FeedItem = { kind: "checkin"; item: CheckIn } | { kind: "learning"; item: LearningForm };

export function FormCard({ entry, showFamily, onOpen }: { entry: FeedItem; showFamily?: boolean; onOpen?: () => void }) {
  const s = useDemo();
  const fam = familyById(s, entry.item.familyId)!;
  const unread = !entry.item.readByPractitioner;
  if (entry.kind === "checkin") {
    const c = entry.item;
    return (
      <Card className={cn("p-4 transition", onOpen && "cursor-pointer hover:shadow-lift", unread && "ring-1 ring-brand-purple/25")} onClick={onOpen}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-pink/10 text-[#B0136C]"><Smile className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-semibold">Weekly check-in · week {c.week}{showFamily && <span className="font-normal text-ink-faint"> · {fam.childFirstName}'s family</span>}</div>
            <div className="text-[11.5px] text-ink-faint">{fmtDateTime(c.submittedAt)}</div>
          </div>
          {unread && <span className="chip bg-brand-purple text-white">New</span>}
          {c.wantsSupport && <span className="chip bg-[#FFF3D6] text-[#8A6200]"><HandHeart className="h-3 w-3" />Would like support</span>}
          <span className="chip bg-brand-sand text-ink-soft">{MOOD_EMOJI[c.mood]} {MOODS[c.mood]} week</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-[#E3FAF3]/60 px-3 py-2 text-[13px]"><div className="text-[11px] font-semibold uppercase tracking-wider text-[#0B8A6B]">Went well</div>{c.wins || "—"}</div>
          <div className="rounded-xl bg-[#FFF6DB]/70 px-3 py-2 text-[13px]"><div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6200]">Was tricky</div>{c.struggles || "—"}</div>
        </div>
        {c.practisedGoalIds.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-faint">
            Practised:
            {c.practisedGoalIds.map((gid) => {
              const g = s.goals.find((x) => x.id === gid);
              return g ? <AreaChip key={gid} area={g.area} short /> : null;
            })}
          </div>
        )}
      </Card>
    );
  }
  const l = entry.item;
  const r = s.resources.find((x) => x.id === l.resourceId);
  return (
    <Card className={cn("p-4 transition", onOpen && "cursor-pointer hover:shadow-lift", unread && "ring-1 ring-brand-purple/25")} onClick={onOpen}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-blue/10 text-[#2238C8]"><BookOpen className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-semibold">Weekly learnings · week {l.week}{showFamily && <span className="font-normal text-ink-faint"> · {fam.childFirstName}'s family</span>}</div>
          <div className="text-[11.5px] text-ink-faint">{fmtDateTime(l.submittedAt)} · {r?.title ?? "Resource"}</div>
        </div>
        {unread && <span className="chip bg-brand-purple text-white">New</span>}
        {l.question && <span className="chip bg-brand-blue/10 text-[#2238C8]">Has a question</span>}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-brand-cream px-3 py-2 text-[13px]"><div className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Learned</div>{l.learned}</div>
        <div className="rounded-xl bg-brand-cream px-3 py-2 text-[13px]"><div className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Will try</div>{l.willTry}</div>
      </div>
      {l.question && <div className="mt-2 rounded-xl bg-brand-blue/[0.05] px-3 py-2 text-[13px] text-[#2238C8]">“{l.question}”</div>}
    </Card>
  );
}

export function familyFeed(s: ReturnType<typeof useDemo>, familyIds: string[]): FeedItem[] {
  return [
    ...s.checkIns.filter((c) => familyIds.includes(c.familyId)).map((item) => ({ kind: "checkin" as const, item })),
    ...s.learningForms.filter((c) => familyIds.includes(c.familyId)).map((item) => ({ kind: "learning" as const, item })),
  ].sort((a, b) => b.item.submittedAt.localeCompare(a.item.submittedAt));
}

export function FormsPanel({ familyId }: { familyId: string }) {
  const s = useDemo();
  const [snapshot] = React.useState(() => new Set([...s.checkIns, ...s.learningForms].filter((x) => x.familyId === familyId && !x.readByPractitioner).map((x) => x.id)));
  const feed = familyFeed(s, [familyId]).map((e) => (snapshot.has(e.item.id) ? { ...e, item: { ...e.item, readByPractitioner: false } } : e)) as FeedItem[];
  if (!feed.length) return <EmptyState icon={<Smile />} title="No weekly forms yet" />;
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      {feed.slice(0, 24).map((e) => <FormCard key={e.item.id} entry={e} />)}
    </div>
  );
}
