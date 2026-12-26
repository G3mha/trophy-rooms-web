import { CONDITIONS, completeness, mediumIcon } from "@/lib/product-labels";
import { Facts } from "./Facts";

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

/** A copy as collectors write it: "CIB", then "Good", or a loose copy's medium icon, "[disc] Good" */
export function CopyLine({ copy, format, fallback }: CopyLineProps) {
  const { loose, text, spoken } = completeness(copy, format);
  const condition = copy.condition ? CONDITIONS[copy.condition] : null;
  if (!loose && !text && !condition) return fallback ? <>{fallback}</> : null;
  const Icon = mediumIcon(format);
  return (
    <>
      <span aria-hidden className="inline-flex items-center gap-1.5">
        {loose && <Icon size={14} className="shrink-0" />}
        <span>
          <Facts facts={[text, condition]} />
        </span>
      </span>
      <span className="sr-only">{[spoken, condition].filter(Boolean).join(", ")}</span>
    </>
  );
}

/**
 * A copy's shorthand as a tag on its cover's bottom-left corner, as on iOS: "CIB", "Boxed", "Sealed",
 * or a loose copy's medium icon. The condition stays as text under the title. A plain dark fill with a
 * hairline, so it reads on any art without glass.
 */
export function CopyTag({ copy, format }: Omit<CopyLineProps, "fallback">) {
  const { loose, text, spoken } = completeness(copy, format);
  if (!loose && !text) return null;
  const Icon = mediumIcon(format);
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-bg/85 px-1.5 py-0.5 text-[11px] font-semibold text-fg ring-1 ring-line-strong">
      <span aria-hidden className="inline-flex items-center gap-1">
        {loose && <Icon size={12} className="shrink-0" />}
        {text}
      </span>
      <span className="sr-only">{spoken}</span>
    </span>
  );
}
