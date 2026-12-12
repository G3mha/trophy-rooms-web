"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client";
import { GET_PRODUCT } from "@/graphql/queries";
import { Skeleton } from "@/components";
import { ProductForm, type EditableProduct } from "@/components/ProductForm";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** ProductForm, the one product form the app has, around the product being edited */
export function ProductDialog({ productId, onClose, onSaved }: { productId?: string; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const { data, error } = useQuery<{ product: EditableProduct | null }>(GET_PRODUCT, {
    variables: { id: productId },
    skip: !productId,
  });
  const product = data?.product ?? undefined;
  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{productId ? "Edit product" : "Add product"}</DialogTitle>
        </DialogHeader>
        {productId && !product ? (
          <DialogBody>
            {error || data ? (
              <p className="text-sm text-destructive">{error?.message ?? "This product no longer exists."}</p>
            ) : (
              <Skeleton className="h-64 w-full" />
            )}
          </DialogBody>
        ) : (
          // ProductForm refreshes the product lists itself once it saves
          <ProductForm
            product={product}
            onSaved={() => {
              onSaved();
              onClose();
            }}
            onCancel={onClose}
            onSavingChange={setSaving}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
