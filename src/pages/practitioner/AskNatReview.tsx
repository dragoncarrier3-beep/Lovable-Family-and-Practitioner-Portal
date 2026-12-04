import * as React from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCheck, MessageCircleHeart, Phone, ShieldAlert } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { reviewAskNat } from "@/store/actions";
import { familyById, visibleFamilies } from "@/store/selectors";
import { answerById } from "@/lib/askNat";
import { Card, CardHeader, EmptyState, Segmented } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { AreaChip, PageHeader } from "@/components/domain";
import { fmtDateTime, timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { chartTooltip, useFamilyBase } from "./shared";

const PALETTE = ["#B935E6", "#E62291", "#3B54F4", "#28DFB1", "#FFC219", "#8B7CF6", "#38A8E8", "#F59A6B"];

export function AskNatReview() {
  const s = useDemo();
  const user = useCurrentUser();
  const base = useFamilyBase();
  const ids = visibleFamilies(s, user).map((f) => f.id);
  const [filter, setFilter] = React.useState<"all" | "urgent" | "unreviewed">("all");
  const all = s.askNat.filter((m) => ids.includes(m.familyId));
  const list = all
    .filter((m) => (filter === "urgent" ? m.urgent : filter === "unreviewed" ? !m.reviewed : true))
    .sort((a, b) => Number(b.urgent && !b.reviewed) - Number(a.urgent && !a.reviewed) || b.at.localeCompare(a.at));
  const tally = Object.entries(
    all.reduce<Record<string, number>>((acc, m) => {
      const k = m.urgent ? "Urgent / wellbeing" : answerById(m.answerId)?.title ?? "Not in guides";
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="mx-auto max-w-[1300px]">
      <PageHeader title="Ask Nat review" subtitle="What your families are asking Ask Nat — so you know what they're finding tricky. Urgent messages stop Ask Nat and come straight to you." />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unreviewed", label: "Not reviewed" }, { value: "urgent", label: "Urgent" }]} />
            <span className="text-[12px] text-ink-faint">{all.filter((m) => !m.reviewed).length} not yet reviewed</span>
          </div>
          {list.length === 0 && <EmptyState icon={<MessageCircleHeart />} title="No questions here" />}
          <div className="space-y-2.5">
            {list.map((m) => {
              const f = familyById(s, m.familyId)!;
              const ans = answerById(m.answerId);
              const goal = m.goalId ? s.goals.find((g) => g.id === m.goalId) : null;
              const urgentOpen = m.urgent && !m.reviewed;
              return (
                <Card key={m.id} className={cn("p-4", urgentOpen && "border-[#F7BEDC] bg-[#FDEAF4]/50")}>
                  <div className="flex flex-wrap items-start gap-3">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", m.urgent ? "bg-brand-pink/15 text-[#B0136C]" : "bg-brand-purple/10 text-[#8A1DB3]")}>
                      {m.urgent ? <ShieldAlert className="h-4 w-4" /> : <MessageCircleHeart className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-medium text-ink">“{m.question}”</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-faint">
                        <Link to={`${base}${f.id}`} className="font-medium text-ink-soft hover:underline">{f.childFirstName}'s family</Link>
                        <span>· {fmtDateTime(m.at)} ({timeAgo(m.at)})</span>
                        {goal && <AreaChip area={goal.area} short />}
                        {ans ? <span className="chip bg-black/[0.04] text-ink-soft">Answered: {ans.title}</span> : !m.urgent && <span className="chip bg-[#FFF6DB] text-[#8A6200]">Not in guides — follow up</span>}
                        {m.reviewed && <span className="chip bg-[#E3FAF3] text-[#0B8A6B]"><CheckCheck className="h-3 w-3" />Reviewed</span>}
                      </div>
                      {urgentOpen && (
                        <div className="mt-3 rounded-xl bg-white p-3 text-[13px] text-ink-soft">
                          <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#B0136C]"><Phone className="h-3.5 w-3.5" /> Please contact this family today</div>
                          Ask Nat stopped and showed the parent 000, Lifeline and Parentline WA. A personal call from you is the next step.
                        </div>
                      )}
                    </div>
                    {!m.reviewed && (
                      <Button
                        size="sm"
                        variant={m.urgent ? "pink" : "outline"}
                        onClick={() => {
                          reviewAskNat(m.id, user.id);
                          toast.success(m.urgent ? "Marked as followed up" : "Marked reviewed", { description: "Logged in the audit trail." });
                        }}
                      >
                        <CheckCheck /> {m.urgent ? "Followed up" : "Mark reviewed"}
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
        <Card className="h-fit">
          <CardHeader title="What parents are asking about" subtitle={`${all.length} questions across your caseload`} />
          <div className="h-[280px] px-2 pb-4 pt-2">
            <ResponsiveContainer>
              <BarChart data={tally} layout="vertical" margin={{ left: 8, right: 16 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="topic" width={130} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} formatter={(v: number) => [v, "Questions"]} />
                <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={14}>
                  {tally.map((t, i) => <Cell key={t.topic} fill={t.topic.startsWith("Urgent") ? "#E62291" : PALETTE[i % PALETTE.length]} fillOpacity={0.8} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="px-5 pb-4 text-[11.5px] text-ink-faint">No child names or health results are sent to the AI. Demo answers are illustrative.</div>
        </Card>
      </div>
    </div>
  );
}
