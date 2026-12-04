import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellRing, CheckCheck, ChevronRight, PartyPopper, ShieldAlert, Sprout } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { markAllRead, markRead } from "@/store/actions";
import { fmtDateTime, timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { EmptyState, Segmented } from "@/components/ui/misc";
import type { Notification } from "@/data/types";

const TONE: Record<Notification["tone"], { icon: React.ReactNode; color: string; label: string }> = {
  info: { icon: <Bell />, color: "#3B54F4", label: "Update" },
  celebrate: { icon: <PartyPopper />, color: "#0B8A6B", label: "Celebration" },
  attention: { icon: <Sprout />, color: "#9A6E00", label: "Needs attention" },
  urgent: { icon: <ShieldAlert />, color: "#B0136C", label: "Urgent" },
};

export function NotificationsPage() {
  const s = useDemo();
  const user = useCurrentUser();
  const nav = useNavigate();
  const [filter, setFilter] = React.useState<"all" | "unread" | "urgent">("all");
  const mine = s.notifications.filter((n) => n.userId === user.id);
  const list = mine.filter((n) => (filter === "unread" ? !n.read : filter === "urgent" ? n.tone === "urgent" || n.tone === "attention" : true));
  const unread = mine.filter((n) => !n.read).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        subtitle="Everything that needs you, in one list. Emails never include private details — only a link to sign in."
        actions={<Button variant="outline" size="sm" onClick={() => markAllRead(user.id)} disabled={!unread}><CheckCheck /> Mark all read</Button>}
      />
      <Segmented
        className="mb-4"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: `All (${mine.length})` },
          { value: "unread", label: `Unread (${unread})` },
          { value: "urgent", label: "Needs attention" },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon={<BellRing />} title="Nothing here" body={filter === "unread" ? "You're all caught up." : "No notifications match this filter."} />
      ) : (
        <div className="card divide-y divide-black/[0.04] overflow-hidden">
          {list.map((n) => {
            const t = TONE[n.tone];
            return (
              <button
                key={n.id}
                onClick={() => { markRead(n.id); nav(n.link); }}
                className={cn("group flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-brand-sand/40", !n.read && "bg-brand-purple/[0.025]")}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl [&_svg]:h-4 [&_svg]:w-4" style={{ background: `${t.color}14`, color: t.color }}>{t.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[14px]", n.read ? "text-ink-soft" : "font-semibold text-ink")}>{n.title}</span>
                  <span className="mt-0.5 block text-[12px] text-ink-faint">{t.label} · {timeAgo(n.at)} · {fmtDateTime(n.at)}</span>
                </span>
                {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-pink" aria-label="Unread" />}
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:translate-x-0.5" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
