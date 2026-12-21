import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "default" | "active" | "danger" | "muted";

const TONES: Record<Tone, string> = {
  default: "bg-ink-soft text-ink-foreground hover:bg-ink-soft/70",
  active: "bg-ink-foreground text-ink hover:bg-ink-foreground/90",
  danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  muted: "bg-ink-soft text-ink-muted hover:bg-ink-soft/70",
};

/** A round call control with its label underneath, like the bar in a video meeting. */
export function ControlButton({
  icon,
  label,
  tone = "default",
  wide = false,
  className,
  ...props
}: Omit<ComponentProps<"button">, "children"> & { icon: ReactNode; label: string; tone?: Tone; wide?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "group flex cursor-pointer flex-col items-center gap-1.5 text-xs text-ink-muted focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-12 items-center justify-center rounded-full transition-colors group-focus-visible:ring-3 group-focus-visible:ring-highlight/70 [&_svg]:size-5",
          wide ? "gap-2 px-5 text-sm font-medium" : "w-12",
          TONES[tone],
        )}
      >
        {icon}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
