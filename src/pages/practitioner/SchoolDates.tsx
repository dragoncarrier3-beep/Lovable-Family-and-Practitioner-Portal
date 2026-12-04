import * as React from "react";
import { toast } from "sonner";
import { CalendarPlus, GraduationCap, School, Users } from "lucide-react";
import type { SchoolDate } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { addSchoolDate } from "@/store/actions";
import { familyById, userName, visibleFamilies } from "@/store/selectors";
import { Card, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/domain";
import { DemoNote } from "@/components/DemoBar";
import { daysFrom, fmtDateTime, relDay } from "@/lib/dates";
import { toDateInput } from "./shared";

const KIND_ICON = { "School visit": School, "Teacher meeting": Users, "Key date": GraduationCap };

export function PracSchoolDates() {
  const s = useDemo();
  const user = useCurrentUser();
  const fams = visibleFamilies(s, user);
  const ids = fams.map((f) => f.id);
  const [familyId, setFamilyId] = React.useState(fams[0]?.id ?? "");
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState<SchoolDate["kind"]>("Teacher meeting");
  const [date, setDate] = React.useState(toDateInput(new Date(Date.now() + 7 * 864e5).toISOString()));
  const [time, setTime] = React.useState("15:00");
  const [note, setNote] = React.useState("");
  const dates = s.schoolDates.filter((d) => ids.includes(d.familyId)).sort((a, b) => a.at.localeCompare(b.at));
  const upcoming = dates.filter((d) => daysFrom(d.at) >= 0);
  const past = dates.filter((d) => daysFrom(d.at) < 0).reverse();

  const add = () => {
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    addSchoolDate(familyId, user.id, { title: title.trim(), kind, at: new Date(y, m - 1, d, hh, mm).toISOString(), note: note.trim() || undefined });
    toast.success("School date added", { description: `${familyById(s, familyId)?.parentFirstName} has been notified and will get a reminder.` });
    setTitle("");
    setNote("");
  };

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader title="School dates" subtitle="Upcoming school visits, teacher meetings and key dates. Families see them on Home with reminders." />
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {upcoming.length === 0 ? (
            <EmptyState icon={<School />} title="No upcoming school dates" />
          ) : (
            <Card className="divide-y divide-black/5">
              {upcoming.map((d) => {
                const f = familyById(s, d.familyId)!;
                const Icon = KIND_ICON[d.kind];
                return (
                  <div key={d.id} className="flex items-start gap-3 px-5 py-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-blue/10 text-[#2238C8]"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold">{d.title}</div>
                      <div className="text-[12px] text-ink-faint">{f.childFirstName}'s family · {d.kind} · added by {userName(s, d.addedBy)}</div>
                      {d.note && <div className="mt-1 text-[12.5px] text-ink-soft">{d.note}</div>}
                    </div>
                    <div className="text-right text-[12px]">
                      <div className="font-medium">{fmtDateTime(d.at)}</div>
                      <div className="text-ink-faint">{relDay(d.at)}</div>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}
          {past.length > 0 && <div className="text-[12px] text-ink-faint">{past.length} past date{past.length > 1 ? "s" : ""} kept in each family's history.</div>}
        </div>
        <Card className="h-fit p-5">
          <div className="mb-4 flex items-center gap-2 font-semibold"><CalendarPlus className="h-4 w-4" /> Add a date</div>
          <div className="space-y-3">
            <Field label="Family">
              <Select value={familyId} onChange={(e) => setFamilyId(e.target.value)}>
                {fams.map((f) => <option key={f.id} value={f.id}>{f.childFirstName} ({f.parentFirstName})</option>)}
              </Select>
            </Field>
            <Field label="Type">
              <Select value={kind} onChange={(e) => setKind(e.target.value as SchoolDate["kind"])}>
                {(["Teacher meeting", "School visit", "Key date"] as const).map((k) => <option key={k}>{k}</option>)}
              </Select>
            </Field>
            <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Catch-up with the class teacher" /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label="Time"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
            </div>
            <Field label="Note (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[64px]" /></Field>
            <Button variant="brand" className="w-full" disabled={!familyId || title.trim().length < 3} onClick={add}>Add & notify family</Button>
            <DemoNote>No school names, addresses or surnames are stored — just the date and a plain description.</DemoNote>
          </div>
        </Card>
      </div>
    </div>
  );
}
