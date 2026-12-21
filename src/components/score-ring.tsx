import { scoreTone } from "@/lib/interview";
import { cn } from "@/lib/utils";

const TONE = {
  positive: "text-positive",
  caution: "text-caution",
  negative: "text-destructive",
} as const;

export function ScoreRing({ score, size = 160 }: { score: number; size?: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Overall score ${score} out of 100`}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="7" className="stroke-border" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
          className={TONE[scoreTone(score)]}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-5xl font-semibold leading-none">{score}</span>
        <span className="eyebrow mt-1 text-muted-foreground">out of 100</span>
      </div>
    </div>
  );
}

export function ScoreBadge({ score, className }: { score: number | null; className?: string }) {
  if (score === null) {
    return (
      <span className={cn("eyebrow rounded-full border border-border px-2.5 py-1 text-muted-foreground", className)}>
        No score
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex min-w-12 items-center justify-center rounded-full border border-current/25 px-2.5 py-1 font-mono text-sm font-medium",
        TONE[scoreTone(score)],
        className,
      )}
    >
      {score}
    </span>
  );
}
