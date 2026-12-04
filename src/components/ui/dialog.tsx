import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({ className, children, wide, ...props }: React.ComponentProps<typeof D.Content> & { wide?: boolean }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-brand-dark/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
      <D.Content
        className={cn(
          "fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden bg-white shadow-lift focus:outline-none",
          "bottom-0 left-0 rounded-t-3xl data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
          "sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:data-[state=open]:zoom-in-95 sm:data-[state=open]:slide-in-from-bottom-2",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
          className,
        )}
        {...props}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-thin">{children}</div>
        <D.Close className="absolute right-4 top-4 rounded-full p-1.5 text-ink-faint transition hover:bg-black/5 hover:text-ink" aria-label="Close">
          <X className="h-4 w-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}

export function DialogHeader({ title, description, icon }: { title: React.ReactNode; description?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="px-6 pb-2 pt-6">
      {icon && <div className="mb-3">{icon}</div>}
      <D.Title className="pr-8 font-display text-xl text-ink">{title}</D.Title>
      {description ? (
        <D.Description className="mt-1 text-sm text-ink-soft">{description}</D.Description>
      ) : (
        <D.Description className="sr-only">Dialog</D.Description>
      )}
    </div>
  );
}
export const DialogBody = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn("px-6 py-3", className)} {...p} />;
export const DialogFooter = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("sticky bottom-0 mt-auto flex flex-col-reverse gap-2 border-t border-black/5 bg-white/95 px-6 py-4 backdrop-blur sm:flex-row sm:justify-end", className)} {...p} />
);

/** Slide-over panel from the right. */
export function SheetContent({ className, children, ...props }: React.ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-brand-dark/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
      <D.Content
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-brand-cream shadow-lift focus:outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right",
          className,
        )}
        {...props}
      >
        {children}
        <D.Close className="absolute right-4 top-4 rounded-full p-1.5 text-ink-faint transition hover:bg-black/5 hover:text-ink" aria-label="Close">
          <X className="h-4 w-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
export const SheetTitle = D.Title;
export const SheetDescription = D.Description;
