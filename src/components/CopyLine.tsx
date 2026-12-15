import { CONDITIONS, completeness, mediumIcon } from "@/lib/product-labels";

interface CopyLineProps {
  copy: {
    hasDisc?: boolean | null;
    hasBox?: boolean | null;
    hasManual?: boolean | null;
    hasExtras?: boolean | null;
    isSealed?: boolean | null;
    condition?: string | null;
  };
  format?: string | null;
  /** Shown when the copy records nothing, like "Copy 2" */
  fallback?: string;
}

/** A copy as collectors write it: "CIB · Good", or a loose copy's medium icon, "[disc] Good" */
export function CopyLine({ copy, format, fallback }: CopyLineProps) {
  const { loose, text, spoken } = completeness(copy, format);
  const condition = copy.condition ? CONDITIONS[copy.condition] : null;
  const shown = [text, condition].filter(Boolean).join(" · ");
  if (!loose && !shown) return fallback ? <>{fallback}</> : null;
  const Icon = mediumIcon(format);
  return (
    <>
      <span aria-hidden className="inline-flex items-center gap-1.5">
        {loose && <Icon size={14} className="shrink-0" />}
        {shown}
      </span>
      <span className="sr-only">{[spoken, condition].filter(Boolean).join(", ")}</span>
    </>
  );
}
