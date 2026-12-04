import * as React from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CornerDownRight, ListPlus, MessagesSquare, Send } from "lucide-react";
import { replyFeedback } from "@/store/actions";
import { userName } from "@/store/selectors";
import { fmtDate, timeAgo } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Avatar, Card, EmptyState } from "@/components/ui/misc";
import { AreaChip, PageHeader, PrivacyNote, SampleTag } from "@/components/domain";
import { useParent } from "./shared";

const QUESTIONS = [
  { key: "workedOn", label: "What we worked on" },
  { key: "wentWell", label: "What went well" },
  { key: "practiseAtHome", label: "What to practise at home" },
] as const;

export function FeedbackPage() {
  const { s, user, family } = useParent();
  const items = s.feedback.filter((f) => f.familyId === family.id).sort((a, b) => b.at.localeCompare(a.at));
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Support"
        title="Session feedback"
        subtitle="After each session your practitioner answers three short questions, in plain words. Reply any time."
        actions={<SampleTag>Question wording to be supplied by PLECS</SampleTag>}
      />
      {items.length === 0 ? (
        <EmptyState icon={<MessagesSquare />} title="No session feedback yet" body="After your first session, your practitioner's notes will appear here." />
      ) : (
        <div className="space-y-5">
          {items.map((f) => {
            const who = userName(s, f.practitionerId);
            const goals = f.linkedGoalIds.map((id) => s.goals.find((g) => g.id === id)).filter(Boolean);
            const tasks = f.addedTaskIds.map((id) => s.tasks.find((t) => t.id === id)).filter(Boolean);
            return (
              <Card key={f.id} className="overflow-hidden">
                <div className="flex items-center gap-3 border-b border-black/5 px-5 py-4">
                  <Avatar name={who} color="#3B54F4" size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold text-ink">{f.sessionLabel} with {who}</div>
                    <div className="text-[12px] text-ink-faint">{fmtDate(f.at)}</div>
                  </div>
                </div>
                <div className="space-y-4 px-5 py-5">
                  {QUESTIONS.map((q, i) => (
                    <div key={q.key} className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-blue/10 text-[12px] font-semibold text-[#2238C8]">{i + 1}</span>
                      <div>
                        <div className="label-eyebrow mb-0.5">{q.label}</div>
                        <p className="text-[14.5px] leading-relaxed text-ink">{f[q.key]}</p>
                      </div>
                    </div>
                  ))}
                  {(goals.length > 0 || tasks.length > 0) && (
                    <div className="rounded-2xl bg-brand-cream px-4 py-3">
                      {goals.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] font-medium text-ink-soft">Linked goals:</span>
                          {goals.map((g) => (
                            <Link key={g!.id} to={`/parent/goals/${g!.id}`}><AreaChip area={g!.area} className="hover:opacity-80" /></Link>
                          ))}
                        </div>
                      )}
                      {tasks.map((t) => (
                        <div key={t!.id} className="mt-2 flex items-center gap-2 text-[13px] text-ink">
                          <ListPlus className="h-4 w-4 text-[#0B8A6B]" /> New task added: <b className="font-medium">{t!.title}</b>
                          <span className="text-ink-faint">· {t!.status === "done" ? "done" : `by ${fmtDate(t!.dueDate)}`}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="border-t border-black/5 bg-brand-cream/40 px-5 py-4">
                  {f.parentReply ? (
                    <div className="flex gap-2.5">
                      <CornerDownRight className="mt-1 h-4 w-4 shrink-0 text-ink-faint" />
                      <div>
                        <div className="text-[14px] text-ink">{f.parentReply.text}</div>
                        <div className="text-[11px] text-ink-faint">Your reply · {timeAgo(f.parentReply.at)}</div>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = drafts[f.id]?.trim();
                        if (!text) return;
                        replyFeedback(f.id, user.id, text);
                        toast.success(`Reply sent to ${who}`);
                      }}
                    >
                      <div className="flex items-end gap-2">
                        <Textarea
                          value={drafts[f.id] ?? ""}
                          onChange={(e) => setDrafts((d) => ({ ...d, [f.id]: e.target.value }))}
                          placeholder={`Reply to ${who}…`}
                          className="min-h-[48px] bg-white"
                          rows={2}
                        />
                        <Button type="submit" variant="brand" size="icon" className="h-12 w-12 shrink-0 rounded-2xl" disabled={!drafts[f.id]?.trim()} aria-label="Send reply">
                          <Send />
                        </Button>
                      </div>
                      <PrivacyNote className="mt-2" />
                    </form>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
