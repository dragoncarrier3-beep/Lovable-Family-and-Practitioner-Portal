import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-purple/20 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand-dark text-white shadow-sm hover:bg-black",
        brand: "bg-brand-purple text-white shadow-sm shadow-brand-purple/20 hover:bg-[#a42ccf]",
        pink: "bg-brand-pink text-white shadow-sm shadow-brand-pink/20 hover:bg-[#cf1c82]",
        soft: "bg-brand-purple/10 text-[#8A1DB3] hover:bg-brand-purple/15",
        outline: "border border-black/10 bg-white text-ink hover:bg-brand-sand/60 hover:border-black/15",
        ghost: "text-ink-soft hover:bg-black/[0.04] hover:text-ink",
        link: "text-[#8A1DB3] underline-offset-4 hover:underline px-0 h-auto",
        success: "bg-[#0B8A6B] text-white hover:bg-[#09765b]",
      },
      size: {
        sm: "h-8 px-3 text-[13px] rounded-lg",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px] rounded-2xl",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8 rounded-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = "Button";
