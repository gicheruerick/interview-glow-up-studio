import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="64" height="64" rx="14" className="fill-primary" />
      <path
        d="M18 20h20a10 10 0 0 1 10 10v2a10 10 0 0 1-10 10h-6l-9 8v-8h-5z"
        className="fill-primary-foreground"
      />
      <circle cx="27" cy="31" r="2.6" className="fill-primary" />
      <circle cx="35" cy="31" r="2.6" className="fill-primary" />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="font-display text-xl font-semibold tracking-tight">prepme</span>
    </span>
  );
}
