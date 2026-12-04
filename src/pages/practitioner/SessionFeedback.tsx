import * as React from "react";
import { MessageSquarePlus } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { visibleFamilies } from "@/store/selectors";
import { Card } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { PageHeader } from "@/components/domain";
import { FeedbackComposer, FeedbackList } from "./workflows/FeedbackComposer";

export function SessionFeedbackPage() {
  const s = useDemo();
  const user = useCurrentUser();
  const ids = visibleFamilies(s, user).map((f) => f.id);
  const [open, setOpen] = React.useState(false);
  const replies = s.feedback.filter((f) => ids.includes(f.familyId) && f.parentReply).length;
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader
        title="Session feedback"
        subtitle="Three set questions after each session, in plain words, plus any new goals or tasks. Parents can reply."
        actions={<Button variant="brand" onClick={() => setOpen(true)}><MessageSquarePlus /> New feedback</Button>}
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Card className="p-4"><div className="text-[12px] text-ink-faint">Feedback sent</div><div className="font-display text-3xl">{s.feedback.filter((f) => ids.includes(f.familyId)).length}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-ink-faint">Parent replies</div><div className="font-display text-3xl">{replies}</div></Card>
        <Card className="p-4"><div className="text-[12px] text-ink-faint">Tasks added from sessions</div><div className="font-display text-3xl">{s.feedback.filter((f) => ids.includes(f.familyId)).reduce((x, f) => x + f.addedTaskIds.length, 0)}</div></Card>
      </div>
      <FeedbackList familyIds={ids} showFamily />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent wide>
          <DialogHeader title="New session feedback" />
          <DialogBody className="pb-6"><FeedbackComposer onDone={() => setOpen(false)} /></DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}
