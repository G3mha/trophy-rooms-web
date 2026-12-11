"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { AddCopyFlow, type CopyProduct } from "./AddCopyFlow";

/** "Add to collection" for a signed-in viewer: AddCopyFlow from a release, a product or a blank search */
export function CollectionSelector({
  releaseId,
  product,
  compact = false,
}: {
  releaseId?: string;
  product?: CopyProduct;
  // Only the icon shows on phones, for a heading row
  compact?: boolean;
}) {
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  if (!isSignedIn) return null;
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={16} />
        <span className={compact ? "max-sm:sr-only" : undefined}>Add to collection</span>
      </Button>
      {open && <AddCopyFlow releaseId={releaseId} product={product} onDone={() => setOpen(false)} />}
    </>
  );
}
