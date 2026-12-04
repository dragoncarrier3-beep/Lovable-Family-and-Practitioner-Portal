import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, KeyRound, Sparkles, Target } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { familyCalendar, openQuestionnaires, programOf, visibleFamilies } from "@/store/selectors";
import { AREAS } from "@/lib/areas";
import { daysFrom, fmtDate } from "@/lib/dates";
import { Card, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { AreaChip, PageHeader } from "@/components/domain";
import { runTitle } from "@/components/QuestionnaireRunner";
import { useFamilyBase } from "./shared";

export function GoalPlanningList() {
  const s = useDemo();
  const user = useCurrentUser();
  const base = useFamilyBase();
  const fams = visibleFamilies(s, user);

  const rows = fams.map((f) => {
    const suggested = s.goals.filter((g) => g.familyId === f.id && g.status === "suggested");
    const open = openQuestionnaires(s, f.id);
    const assessAreas = (["literacy", "numeracy"] as const).filter((a) => f.enabledAreas.includes(a));
    const lastAssess = assessAreas.map((a) => ({ a, last: s.assessments.filter((x) => x.familyId === f.id && x.area === a).sort((x, y) => y.at.localeCompare(x.at))[0] }));
    const assessmentDue = lastAssess.filter((x) => !x.last || daysFrom(x.last.at) < -56);
    return { f, suggested, open, assessmentDue };
  });
  const needs = rows.filter((r) => r.suggested.length || r.open.length || r.assessmentDue.length);
  const settled = rows.filter((r) => !(r.suggested.length || r.open.length || r.assessmentDue.length));

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        title="Goal planning"
        subtitle="Questionnaire and assessment results suggest goals using the allocation rules. You approve, replace with a reason, schedule and publish."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Card className="p-4"><div className="text-[12px] text-ink-faint">Suggestions waiting</div><div className="font-display text-3xl">{rows.reduce((x, r) => x + r.suggested.length, 0)}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-ink-faint">Questionnaires open</div><div className="font-display text-3xl">{rows.reduce((x, r) => x + r.open.length, 0)}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-ink-faint">Assessments due (8+ weeks)</div><div className="font-display text-3xl">{rows.reduce((x, r) => x + r.assessmentDue.length, 0)}</div></Card>
      </div>

      {needs.length === 0 && <EmptyState icon={<Target />} title="Every family's plan is up to date" />}
      <div className="space-y-3">
        {needs.map(({ f, suggested, open, assessmentDue }) => {
          const cal = familyCalendar(f);
          return (
            <Card key={f.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><span className="font-display text-xl">{f.childFirstName}</span><span className="chip bg-black/[0.04] text-ink-soft">{programOf(s, f).name} · wk {cal.week}</span></div>
                  <div className="mt-0.5 text-[12px] text-ink-faint">Next review {fmtDate(cal.nextReviewDate)}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggested.length > 0 && <Button asChild size="sm" variant="brand"><Link to={`${base}${f.id}?tab=planning`}><Sparkles /> Review {suggested.length} suggestion{suggested.length > 1 ? "s" : ""}</Link></Button>}
                  {open.length > 0 && <Button asChild size="sm" variant="outline"><Link to={`${base}${f.id}?tab=questionnaires`}><ClipboardList /> Questionnaires</Link></Button>}
                  {assessmentDue.length > 0 && <Button asChild size="sm" variant="outline"><Link to={`${base}${f.id}?tab=areas`}><KeyRound /> Enter assessment</Link></Button>}
                </div>
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {suggested.map((g) => (
                  <div key={g.id} className="flex items-center gap-2 rounded-xl bg-brand-purple/[0.05] px-3 py-2 text-[13px]">
                    <AreaChip area={g.area} short /><span className="min-w-0 flex-1 truncate">{g.title}</span><span className="text-[11px] text-[#8A1DB3]">suggested</span>
                  </div>
                ))}
                {open.map((q) => (
                  <div key={q.id} className="flex items-center gap-2 rounded-xl bg-brand-cream px-3 py-2 text-[13px]">
                    <ClipboardList className="h-4 w-4 text-ink-faint" /><span className="min-w-0 flex-1 truncate">{runTitle(q)}</span>
                    <span className="text-[11px] text-ink-faint">{q.status === "in-progress" ? "saved part-way" : "ready"} · due {fmtDate(q.dueDate)}</span>
                  </div>
                ))}
                {assessmentDue.map(({ a }) => (
                  <div key={a} className="flex items-center gap-2 rounded-xl bg-brand-cream px-3 py-2 text-[13px]">
                    <KeyRound className="h-4 w-4 text-ink-faint" /><span className="flex-1">{AREAS[a].name} re-assessment</span><span className="text-[11px] text-ink-faint">by code</span>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      {settled.length > 0 && (
        <div className="mt-6">
          <div className="label-eyebrow mb-2">Up to date</div>
          <div className="flex flex-wrap gap-2">
            {settled.map(({ f }) => (
              <Link key={f.id} to={`${base}${f.id}?tab=plan`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] shadow-soft transition hover:shadow-lift">
                {f.childFirstName} <ArrowRight className="h-3 w-3 text-ink-faint" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
