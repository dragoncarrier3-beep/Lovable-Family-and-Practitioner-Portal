// Admin-only helpers: a few extra mutations plus small shared table components.
import * as React from "react";
import type { DemoState, Role, User } from "@/data/types";
import { mutate } from "@/store/store";
import { iso } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/misc";

let n = 0;
const aid = () => `au-${Date.now().toString(36)}${(++n).toString(36)}`;
function audit(d: DemoState, actorId: string, action: string, detail: string) {
  d.audit.unshift({ id: aid(), at: iso(new Date()), actorId, familyId: null, action, detail });
}

export function updateCodeMapping(actor: User, code: string, templateIds: string[], label?: string) {
  mutate((d) => {
    const c = d.assessmentCodes.find((x) => x.code === code);
    if (!c) return;
    c.templateIds = templateIds;
    if (label) c.label = label;
    audit(d, actor.id, "Assessment code mapping updated", `${code} → ${templateIds.join(", ") || "none"}`);
  });
}

export function addAssessmentCode(actor: User, code: { code: string; area: DemoState["assessmentCodes"][number]["area"]; label: string; templateIds: string[] }) {
  mutate((d) => {
    if (d.assessmentCodes.some((x) => x.code === code.code)) return;
    d.assessmentCodes.push(code);
    audit(d, actor.id, "Assessment code added", code.code);
  });
}

export function moveResource(actor: User, resourceId: string, dir: -1 | 1) {
  mutate((d) => {
    const list = [...d.resources].sort((a, b) => a.order - b.order);
    const i = list.findIndex((r) => r.id === resourceId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const a = d.resources.find((r) => r.id === list[i].id)!;
    const b = d.resources.find((r) => r.id === list[j].id)!;
    [a.order, b.order] = [b.order, a.order];
    audit(d, actor.id, "Learn order changed", a.title);
  });
}

export function deleteNotice(actor: User, noticeId: string) {
  mutate((d) => {
    const x = d.notices.find((y) => y.id === noticeId);
    d.notices = d.notices.filter((y) => y.id !== noticeId);
    audit(d, actor.id, "Notice removed", x?.title ?? "");
  });
}

export const ROLE_STYLE: Record<Role, { color: string; label: string }> = {
  parent: { color: "#B0136C", label: "Parent" },
  practitioner: { color: "#8A1DB3", label: "Practitioner" },
  admin: { color: "#1D1D1B", label: "Admin" },
};

export function RoleBadge({ role }: { role: Role }) {
  const r = ROLE_STYLE[role];
  return <Badge color={r.color} soft={role === "admin" ? "#1D1D1B12" : undefined}>{r.label}</Badge>;
}

export function StatusBadge({ status }: { status: User["status"] }) {
  if (status === "active") return <Badge color="#0B8A6B">Active</Badge>;
  if (status === "invited") return <Badge color="#2238C8">Invited</Badge>;
  return <Badge color="#55534E">Access removed</Badge>;
}

export function Table({ children, minWidth = 640, className }: { children: React.ReactNode; minWidth?: number; className?: string }) {
  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-[13px]" style={{ minWidth }}>{children}</table>
      </div>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn("whitespace-nowrap border-b border-black/5 bg-brand-cream/60 px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-faint", className)}>{children}</th>;
}

export function Td({ children, className, colSpan }: { children?: React.ReactNode; className?: string; colSpan?: number }) {
  return <td colSpan={colSpan} className={cn("border-b border-black/[0.04] px-4 py-3 align-middle", className)}>{children}</td>;
}

export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center", className)}>{children}</div>;
}

export function Callout({ icon, children, tone = "purple", className }: { icon: React.ReactNode; children: React.ReactNode; tone?: "purple" | "teal" | "yellow"; className?: string }) {
  const t = {
    purple: "border-brand-purple/20 bg-brand-purple/[0.04] text-[#6E1790]",
    teal: "border-brand-teal/30 bg-[#E3FAF3]/60 text-[#0B6E56]",
    yellow: "border-brand-yellow/40 bg-[#FFF6DB]/70 text-[#7A5600]",
  }[tone];
  return (
    <div className={cn("mb-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed [&>svg]:mt-0.5 [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0", t, className)}>
      {icon}
      <div>{children}</div>
    </div>
  );
}
