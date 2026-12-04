import * as React from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import * as D from "@radix-ui/react-dialog";
import {
  Bell, BookOpenCheck, CalendarCheck2, ChevronsLeft, ExternalLink, Home, LifeBuoy, LogOut, Menu, MessageCircleHeart, Sparkles,
  Target, UserRound, type LucideIcon, Lock,
} from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { markAllRead, markRead } from "@/store/actions";
import { familyCalendar, orgName, programOf, visibleFamilies } from "@/store/selectors";
import { timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { DemoBar, PERSONAS, useSwitchPersona } from "./DemoBar";
import { Logo } from "./domain";
import { Popover, PopoverContent, PopoverTrigger, Tip } from "./ui/primitives";
import { Avatar, EmptyState } from "./ui/misc";
import { Button } from "./ui/button";
import { SheetContent, SheetTitle, SheetDescription } from "./ui/dialog";
import { AskNatPanel } from "./AskNatPanel";
import type { Role } from "@/data/types";

export const COURSES_URL = "https://plecslearning.com.au";

// ── Notifications ───────────────────────────────────────────────────────────
export function NotificationBell({ dark }: { dark?: boolean }) {
  const s = useDemo();
  const user = useCurrentUser();
  const nav = useNavigate();
  const mine = s.notifications.filter((n) => n.userId === user.id).slice(0, 25);
  const unread = mine.filter((n) => !n.read).length;
  const toneDot: Record<string, string> = { info: "#3B54F4", celebrate: "#28DFB1", attention: "#FFC219", urgent: "#E62291" };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className={cn("relative grid h-10 w-10 place-items-center rounded-xl transition", dark ? "text-white hover:bg-white/10" : "text-ink-soft hover:bg-black/[0.04]")} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell className="h-[19px] w-[19px]" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-brand-pink px-1 text-[10px] font-semibold text-white ring-2 ring-white">
              {unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[22rem]">
        <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
          <div className="text-sm font-semibold">Notifications</div>
          {unread > 0 && (
            <button onClick={() => markAllRead(user.id)} className="text-xs font-medium text-[#8A1DB3] hover:underline">Mark all read</button>
          )}
        </div>
        <div className="max-h-[22rem] overflow-y-auto scrollbar-thin">
          {mine.length === 0 ? (
            <EmptyState className="m-3 border-none" icon={<Bell />} title="You're all caught up" />
          ) : (
            mine.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  markRead(n.id);
                  nav(n.link);
                }}
                className={cn("flex w-full gap-3 border-b border-black/[0.03] px-4 py-3 text-left transition hover:bg-brand-sand/50", !n.read && "bg-brand-purple/[0.03]")}
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: n.read ? "transparent" : toneDot[n.tone] }} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[13px]", n.read ? "text-ink-soft" : "font-medium text-ink")}>{n.title}</span>
                  <span className="text-[11px] text-ink-faint">{timeAgo(n.at)}</span>
                </span>
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-2.5 text-[11px] text-ink-faint">Emails only ever say “You have something new in your PLECS portal”.</div>
      </PopoverContent>
    </Popover>
  );
}

// ── Role gate ───────────────────────────────────────────────────────────────
export function RoleGate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const user = useCurrentUser();
  const switchTo = useSwitchPersona();
  if (roles.includes(user.role)) return <>{children}</>;
  const suggested = PERSONAS.find((p) => (roles.includes("admin") && !roles.includes("practitioner") ? p.id === "u-admin" : roles.includes("practitioner") ? p.id === "u-emma" : p.id === "u-sarah"))!;
  return (
    <div className="grid min-h-[70vh] place-items-center px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-sand"><Lock className="h-6 w-6 text-ink-soft" /></div>
        <h1 className="font-display text-2xl">This area isn't part of your role</h1>
        <p className="mt-2 text-sm text-ink-soft">
          You're viewing as <b>{user.name}</b> ({user.role}). Each role only sees its own menus and records — in production this is enforced by the database, not just hidden in the interface.
        </p>
        <Button className="mt-5" onClick={() => switchTo(suggested.id, undefined)}>View as {suggested.label}</Button>
      </div>
    </div>
  );
}

// ── Parent layout ───────────────────────────────────────────────────────────
const PARENT_NAV: { to: string; label: string; icon: LucideIcon; match: string[] }[] = [
  { to: "/parent", label: "This week", icon: Home, match: ["/parent", "/parent/checkin", "/parent/learnings"] },
  { to: "/parent/goals", label: "My goals", icon: Target, match: ["/parent/goals", "/parent/questionnaires", "/parent/questionnaire"] },
  { to: "/parent/support", label: "Support", icon: LifeBuoy, match: ["/parent/support", "/parent/ask-nat", "/parent/learn", "/parent/feedback", "/parent/school"] },
  { to: "/parent/get-started", label: "Get started", icon: BookOpenCheck, match: ["/parent/get-started", "/parent/guide"] },
  { to: "/parent/account", label: "Account", icon: UserRound, match: ["/parent/account"] },
];

function isActive(pathname: string, match: string[]) {
  return match.some((m) => (m === "/parent" ? pathname === "/parent" || pathname === "/parent/" : pathname.startsWith(m)));
}

export function ParentLayout() {
  const s = useDemo();
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const [natOpen, setNatOpen] = React.useState(false);
  const family = visibleFamilies(s, user)[0];
  if (user.role !== "parent" || !family) return <RoleGate roles={["parent"]}>{null}</RoleGate>;
  const cal = familyCalendar(family);
  const prog = programOf(s, family);
  const hideFab = ["/parent/ask-nat", "/parent/questionnaire/", "/parent/checkin", "/parent/learnings"].some((p) => pathname.startsWith(p));

  return (
    <div className="min-h-[calc(100dvh-40px)] bg-background">
      <header className="sticky top-10 z-30 border-b border-black/[0.04] bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/parent" aria-label="Home"><Logo /></Link>
          <nav className="ml-6 hidden items-center gap-1 lg:flex">
            {PARENT_NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={cn("flex items-center gap-2 rounded-xl px-3 py-2 text-[14px] font-medium transition", isActive(pathname, n.match) ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:text-ink")}
              >
                <n.icon className="h-4 w-4" /> {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <a href={COURSES_URL} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium text-ink-soft transition hover:bg-black/[0.04] hover:text-ink md:flex">
              My courses <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <NotificationBell />
            <Link to="/parent/account" className="ml-1 hidden items-center gap-2 rounded-xl py-1 pl-1 pr-3 transition hover:bg-black/[0.04] sm:flex">
              <Avatar name={user.name} color="#E62291" size={32} />
              <div className="text-left leading-tight">
                <div className="text-[13px] font-semibold">{family.childFirstName}'s family</div>
                <div className="text-[11px] text-ink-faint">{prog.name} · Week {cal.week}</div>
              </div>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-5 sm:px-6 lg:pb-16 lg:pt-8">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {!hideFab && (
        <button
          onClick={() => setNatOpen(true)}
          aria-label="Ask Nat"
          className="fixed bottom-24 right-4 z-30 flex items-center gap-2 rounded-full bg-white p-2 text-sm sm:pr-4 font-medium text-ink shadow-lift ring-1 ring-black/5 transition hover:-translate-y-0.5 lg:bottom-8 lg:right-8"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-pink to-brand-purple text-white"><MessageCircleHeart className="h-4 w-4" /></span>
          <span className="hidden sm:inline">Ask Nat</span>
        </button>
      )}

      <D.Root open={natOpen} onOpenChange={setNatOpen}>
        <SheetContent className="max-w-lg">
          <SheetTitle className="sr-only">Ask Nat</SheetTitle>
          <SheetDescription className="sr-only">Help from PLECS guides</SheetDescription>
          <AskNatPanel familyId={family.id} compact onNavigate={() => setNatOpen(false)} />
        </SheetContent>
      </D.Root>

      {/* Mobile bottom navigation */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white/95 backdrop-blur-md lg:hidden" aria-label="Main">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {PARENT_NAV.map((n) => {
            const on = isActive(pathname, n.match);
            return (
              <NavLink key={n.to} to={n.to} className="flex flex-col items-center gap-1 pb-1.5 pt-2.5 text-[11px] font-medium">
                <span className={cn("grid h-8 w-12 place-items-center rounded-full transition", on ? "bg-brand-purple/10 text-[#8A1DB3]" : "text-ink-faint")}>
                  <n.icon className="h-[20px] w-[20px]" strokeWidth={on ? 2.4 : 2} />
                </span>
                <span className={on ? "text-ink" : "text-ink-faint"}>{n.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

// ── Console layout (practitioner + admin) ───────────────────────────────────
export interface ConsoleNavItem { to: string; label: string; icon: LucideIcon; badge?: number; end?: boolean }
export interface ConsoleNavGroup { label?: string; items: ConsoleNavItem[] }

export function ConsoleLayout({ nav, role, home }: { nav: ConsoleNavGroup[]; role: "practitioner" | "admin"; home: string }) {
  const user = useCurrentUser();
  const s = useDemo();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const allowed: Role[] = role === "admin" ? ["admin"] : ["practitioner", "admin"];
  if (!allowed.includes(user.role)) return <RoleGate roles={allowed}>{null}</RoleGate>;

  const sidebar = (mobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center gap-2 px-4", collapsed && !mobile && "justify-center px-0")}>
        <Link to={home}><Logo compact={collapsed && !mobile} sub={role === "admin" ? "Admin" : "Practitioner"} /></Link>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4 scrollbar-thin">
        {nav.map((g, i) => (
          <div key={i}>
            {g.label && (!collapsed || mobile) && <div className="label-eyebrow px-3 pb-1.5 pt-2">{g.label}</div>}
            <div className="space-y-0.5">
              {g.items.map((it) => {
                const link = (
                  <NavLink
                    key={it.to}
                    to={it.to}
                    end={it.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive: on }) =>
                      cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition",
                        on ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:bg-white/60 hover:text-ink",
                        collapsed && !mobile && "justify-center px-0",
                      )
                    }
                  >
                    <it.icon className="h-[18px] w-[18px] shrink-0" />
                    {(!collapsed || mobile) && <span className="flex-1 truncate">{it.label}</span>}
                    {(!collapsed || mobile) && !!it.badge && (
                      <span className="rounded-full bg-brand-pink/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#B0136C]">{it.badge}</span>
                    )}
                  </NavLink>
                );
                return collapsed && !mobile ? <Tip key={it.to} content={it.label} side="right">{link}</Tip> : link;
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className={cn("border-t border-black/5 p-3", collapsed && !mobile && "px-2")}>
        <div className={cn("flex items-center gap-2.5 rounded-xl p-2", collapsed && !mobile && "justify-center")}>
          <Avatar name={user.name} color={role === "admin" ? "#1D1D1B" : "#B935E6"} size={32} />
          {(!collapsed || mobile) && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold">{user.name}</div>
              <div className="truncate text-[11px] text-ink-faint">{user.title} · {orgName(s, user.orgId)}</div>
            </div>
          )}
        </div>
        {!mobile && (
          <button onClick={() => setCollapsed((c) => !c)} className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs text-ink-faint transition hover:bg-white/60 hover:text-ink">
            <ChevronsLeft className={cn("h-4 w-4 transition", collapsed && "rotate-180")} /> {!collapsed && "Collapse"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100dvh-40px)] bg-[#F7F4EF]">
      <aside className={cn("sticky top-10 hidden h-[calc(100dvh-40px)] shrink-0 border-r border-black/[0.04] bg-[#F3EFE9] transition-all duration-200 lg:block", collapsed ? "w-[72px]" : "w-[248px]")}>
        {sidebar(false)}
      </aside>
      <D.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-brand-dark/25 lg:hidden" />
          <D.Content className="fixed inset-y-0 left-0 z-50 w-[270px] bg-[#F3EFE9] shadow-lift data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden">
            <D.Title className="sr-only">Menu</D.Title>
            <D.Description className="sr-only">Navigation</D.Description>
            {sidebar(true)}
          </D.Content>
        </D.Portal>
      </D.Root>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-10 z-20 flex h-14 items-center gap-2 border-b border-black/[0.04] bg-[#F7F4EF]/90 px-4 backdrop-blur-md sm:px-6">
          <button className="grid h-10 w-10 place-items-center rounded-xl text-ink-soft hover:bg-black/[0.04] lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2 text-[13px] text-ink-faint">
            <Sparkles className="hidden h-3.5 w-3.5 text-brand-purple sm:block" />
            <span className="truncate">{role === "admin" ? "All organisations" : orgName(s, user.orgId)}</span>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-2 hidden items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-ink-soft shadow-soft md:flex">
              <CalendarCheck2 className="h-3.5 w-3.5 text-[#0B8A6B]" /> Signed in with two-factor · times out after 15 min idle
            </span>
            <NotificationBell />
            <Tip content="Sign out (demo)">
              <Link to="/" className="grid h-10 w-10 place-items-center rounded-xl text-ink-soft hover:bg-black/[0.04]" aria-label="Sign out">
                <LogOut className="h-[18px] w-[18px]" />
              </Link>
            </Tip>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export function AppShell() {
  return (
    <>
      <DemoBar />
      <Outlet />
    </>
  );
}
