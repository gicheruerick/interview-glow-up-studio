import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

interface Option<T extends string> {
  id: T;
  label: string;
}

/** A row of mutually exclusive choices; one is always selected. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<Option<T>>;
  label: string;
  className?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      aria-label={label}
      onValueChange={(next) => {
        const match = options.find((o) => o.id === next);
        if (match) onChange(match.id);
      }}
      className={cn("grid w-full auto-cols-fr grid-flow-col gap-1 rounded-xl border border-input bg-background p-1", className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.id}
          value={option.id}
          className="h-9 rounded-lg px-2 text-sm hover:bg-accent hover:text-accent-foreground data-[state=on]:bg-ink data-[state=on]:text-ink-foreground"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
