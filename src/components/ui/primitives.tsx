import * as React from "react";
import * as T from "@radix-ui/react-tabs";
import * as S from "@radix-ui/react-switch";
import * as Tt from "@radix-ui/react-tooltip";
import * as P from "@radix-ui/react-popover";
import * as M from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";

// ── Tabs ────────────────────────────────────────────────────────────────────
export const Tabs = T.Root;
export function TabsList({ className, ...props }: React.ComponentProps<typeof T.List>) {
  return <T.List className={cn("scrollbar-none flex gap-1 overflow-x-auto rounded-2xl bg-black/[0.035] p-1", className)} {...props} />;
}
export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-medium text-ink-soft transition hover:text-ink data-[state=active]:bg-white data-[state=active]:text-ink data-[state=active]:shadow-soft [&_svg]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}
export function TabsContent({ className, ...props }: React.ComponentProps<typeof T.Content>) {
  return <T.Content className={cn("mt-5 focus-visible:outline-none data-[state=active]:animate-in data-[state=active]:fade-in-0", className)} {...props} />;
}

// ── Switch ──────────────────────────────────────────────────────────────────
export function Switch({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        "peer inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-purple/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand-purple data-[state=unchecked]:bg-black/15",
        className,
      )}
      {...props}
    >
      <S.Thumb className="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0" />
    </S.Root>
  );
}

// ── Tooltip ─────────────────────────────────────────────────────────────────
export const TooltipProvider = Tt.Provider;
export function Tip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <Tt.Root delayDuration={150}>
      <Tt.Trigger asChild>{children}</Tt.Trigger>
      <Tt.Portal>
        <Tt.Content side={side} sideOffset={6} className="z-[60] max-w-xs rounded-lg bg-brand-dark px-2.5 py-1.5 text-xs text-white shadow-lift animate-in fade-in-0 zoom-in-95">
          {content}
          <Tt.Arrow className="fill-brand-dark" />
        </Tt.Content>
      </Tt.Portal>
    </Tt.Root>
  );
}

// ── Popover ─────────────────────────────────────────────────────────────────
export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverClose = P.Close;
export function PopoverContent({ className, align = "end", ...props }: React.ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content
        align={align}
        sideOffset={8}
        className={cn("z-50 w-80 rounded-2xl border border-black/5 bg-white p-0 shadow-lift outline-none animate-in fade-in-0 zoom-in-95", className)}
        {...props}
      />
    </P.Portal>
  );
}

// ── Dropdown menu ───────────────────────────────────────────────────────────
export const Dropdown = M.Root;
export const DropdownTrigger = M.Trigger;
export function DropdownContent({ className, align = "end", ...props }: React.ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={8}
        className={cn("z-50 min-w-[14rem] rounded-2xl border border-black/5 bg-white p-1.5 shadow-lift animate-in fade-in-0 zoom-in-95", className)}
        {...props}
      />
    </M.Portal>
  );
}
export function DropdownItem({ className, ...props }: React.ComponentProps<typeof M.Item>) {
  return (
    <M.Item
      className={cn(
        "flex cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-ink outline-none transition data-[highlighted]:bg-brand-sand/70",
        className,
      )}
      {...props}
    />
  );
}
export const DropdownLabel = ({ className, ...p }: React.ComponentProps<typeof M.Label>) => (
  <M.Label className={cn("px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint", className)} {...p} />
);
export const DropdownSeparator = () => <M.Separator className="my-1 h-px bg-black/5" />;
