import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, Trophy } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { graduateGoal, type GraduationOutcome } from "@/store/actions";
import { familyById, familyCalendar, readyToGraduate, visibleFamilies } from "@/store/selectors";
import { Card, EmptyState, ProgressBar } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { AreaIcon, PageHeader, RatingPill, celebrate } from "@/components/domain";
import { fmtDate } from "@/lib/dates";
import { GraduationModal } from "./workflows/ReviewPanel";
import { useFamilyBase } from "./shared";

export function ReviewsPage() {
  const s = useDemo();
  const user = useCurrentUser();
  const base = useFamilyBase();
  const fams = visibleFamilies(s, user);
  const ready = readyToGraduate(s, fams.map((f) => f.id));
  const [queue, setQueue] = React.useState<GraduationOutcome[]>([]);
  const due = fams.map((f) => ({ f, cal: familyCalendar(f) })).sort((a, b) => a.cal.weeksToReview - b.cal.weeksToReview);

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader title="Six-weekly reviews" subtitle="Goals are re-rated 1–4 every six weeks. The system flags goals held at 3–4 for two reviews so the next goal can come in." />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-black/5 bg-[#E3FAF3]/60 px-5 py-4">
            <Trophy className="h-5 w-5 text-[#0B8A6B]" />
            <div className="flex-1 font-semibold">Ready to graduate</div>
            <span className="chip bg-white text-[#0B8A6B]">{ready.length}</span>
          </div>
          {ready.length === 0 ? (
            <EmptyState className="m-4" icon={<GraduationCap />} title="No goals waiting to graduate" />
          ) : (
            <div className="divide-y divide-black/5">
              {ready.map((g) => {
                const f = familyById(s, g.familyId)!;
                return (
                  <div key={g.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <AreaIcon area={g.area} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold">{g.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1 text-[12px] text-ink-faint">
                        <Link to={`${base}${f.id}?tab=reviews`} className="font-medium text-ink-soft hover:underline">{f.childFirstName}</Link> ·
                        {g.ratings.filter((r) => r.review > 0).slice(-2).map((r) => <RatingPill key={r.review} rating={r.rating} />)}
                        <span>· rated by {f.parentFirstName}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => {
                        setQueue([graduateGoal(g.id, user.id)]);
                        setTimeout(() => celebrate("big"), 150);
                      }}
                    >
                      <GraduationCap /> Graduate
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="border-b border-black/5 px-5 py-4 font-semibold">Reviews coming up</div>
          <div className="divide-y divide-black/5">
            {due.map(({ f, cal }) => (
              <Link key={f.id} to={`${base}${f.id}?tab=reviews`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-brand-cream/50">
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold">{f.childFirstName} · Review {cal.nextReviewNumber}</div>
                  <div className="text-[11.5px] text-ink-faint">Week {cal.nextReviewWeek} · {fmtDate(cal.nextReviewDate)}</div>
                  <ProgressBar value={((6 - cal.weeksToReview) / 6) * 100} height={4} color={cal.weeksToReview <= 1 ? "#E62291" : "#B935E6"} className="mt-1.5" />
                </div>
                <span className={cal.weeksToReview <= 1 ? "chip bg-brand-pink/10 text-[#B0136C]" : "chip bg-black/[0.04] text-ink-soft"}>
                  {cal.weeksToReview === 0 ? "this week" : `in ${cal.weeksToReview} wk`}
                </span>
                <ArrowRight className="h-4 w-4 text-ink-faint" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
      <GraduationModal outcome={queue[0]} onNext={() => setQueue((q) => q.slice(1))} />
    </div>
  );
}
