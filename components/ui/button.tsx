import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "link";
  size?: "sm" | "default" | "lg";
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-semibold tracking-tight transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none select-none rounded-lg text-sm",
          // Variants
          variant === "primary" &&
            "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] active:scale-[0.99] border border-transparent shadow-xs",
          variant === "secondary" &&
            "bg-[var(--surface)] text-[var(--navy)] hover:bg-[#dfe9fe] active:scale-[0.99] border border-[var(--border)]",
          variant === "outline" &&
            "bg-white text-[var(--navy)] border border-[var(--border-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] active:scale-[0.99]",
          variant === "ghost" &&
            "bg-transparent text-[var(--navy)] hover:bg-[var(--surface)]",
          variant === "link" &&
            "bg-transparent text-[var(--accent)] underline-offset-4 hover:underline p-0 h-auto font-medium",
          // Sizes (44px+ accessible touch target height on standard controls)
          size === "sm" && "min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs sm:text-sm",
          size === "default" && "min-h-[44px] px-5 py-2.5 text-sm",
          size === "lg" && "min-h-[48px] px-7 py-3 text-base",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
