import { BellRing, CalendarDays, School, Users } from "lucide-react";
import type { SchoolDate } from "@/data/types";
import { userName } from "@/store/selectors";
import { daysFrom, fmtDateLong, fmtTimeOnly, relDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Card, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/domain";
import { useParent } from "./shared";

const KIND: Record<SchoolDate["kind"], { icon: typeof School; color: string; soft: string }> = {
  "School visit": { icon: School, color: "#2238C8", soft: "#E8ECFE" },
  "Teacher meeting": { icon: Users, color: "#8A1DB3", soft: "#F5E8FC" },
  "Key date": { icon: CalendarDays, color: "#9A6E00", soft: "#FFF6DB" },
};

export function SchoolDatesPage() {
  const { s, family } = useParent();
  const all = s.schoolDates.filter((d) => d.familyId === family.id).sort((a, b) => a.at.localeCompare(b.at));
  const upcoming = all.filter((d) => daysFrom(d.at) >= 0);
  const past = all.filter((d) => daysFrom(d.at) < 0).reverse();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Support" title="School dates" subtitle="School visits, teacher meetings and key dates your practitioners have added. They also show on your Home screen." />
      <div className="mb-5 flex items-center gap-3 rounded-2xl bg-brand-blue/[0.06] px-4 py-3 text-[13px] text-[#2238C8]">
        <BellRing className="h-4 w-4 shrink-0" /> We'll send a gentle reminder the day before each date (simulated in this demo). No school names are stored in the portal.
      </div>
      {upcoming.length === 0 ? (
        <EmptyState icon={<CalendarDays />} title="No upcoming school dates" body="When your practitioner adds a school visit or meeting, it will appear here." />
      ) : (
        <ol className="relative space-y-3 pl-6">
          <span className="absolute bottom-4 left-[11px] top-4 w-px bg-black/10" />
          {upcoming.map((d, i) => <DateCard key={d.id} d={d} first={i === 0} by={userName(s, d.addedBy)} />)}
        </ol>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 font-display text-[19px] text-ink-soft">Earlier</h2>
          <ol className="relative space-y-2 pl-6 opacity-70">{past.map((d) => <DateCard key={d.id} d={d} by={userName(s, d.addedBy)} />)}</ol>
        </>
      )}
    </div>
  );
}

function DateCard({ d, first, by }: { d: SchoolDate; first?: boolean; by: string }) {
  const k = KIND[d.kind];
  const dt = new Date(d.at);
  return (
    <li className="relative list-none">
      <span className={cn("absolute -left-6 top-6 h-3 w-3 rounded-full ring-4 ring-background", first ? "" : "opacity-60")} style={{ background: k.color }} />
      <Card className={cn("flex items-center gap-4 p-4", first && "ring-2 ring-brand-purple/15")}>
        <div className="grid w-14 shrink-0 place-items-center rounded-2xl py-2 text-center" style={{ background: k.soft, color: k.color }}>
          <div className="text-[11px] font-semibold uppercase">{dt.toLocaleString("en-AU", { month: "short" })}</div>
          <div className="font-display text-[22px] leading-none">{dt.getDate()}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-ink">{d.title}</span>
            <span className="chip" style={{ background: k.soft, color: k.color }}><k.icon className="h-3 w-3" />{d.kind}</span>
          </div>
          <div className="mt-0.5 text-[13px] text-ink-soft">{fmtDateLong(d.at)} · {fmtTimeOnly(d.at)} · {relDay(d.at)}</div>
          {d.note && <div className="mt-1 text-[12px] text-ink-faint">{d.note}</div>}
          <div className="mt-1 text-[11px] text-ink-faint">Added by {by}</div>
        </div>
      </Card>
    </li>
  );
}
