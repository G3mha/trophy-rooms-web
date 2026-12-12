import type { FetchResult } from "@apollo/client";
import { toast } from "sonner";

/**
 * Message for a mutation payload that came back with `success: false`.
 * Backend mutations report expected failures (validation, duplicates,
 * permissions) in the payload's `error` rather than as GraphQL errors.
 */
export function getMutationMessage(error?: { message?: string | null } | null) {
  return error?.message || "Something went wrong. Try again in a moment.";
}

type CatalogResult = { success?: boolean | null; id?: string | null; error?: { message?: string | null } | null };

/**
 * Runs one catalog write and toasts how it went. A refusal shows the API's
 * own message, such as a delete that user data blocks. Resolves to the
 * written row's id, or null when the write didn't go through.
 */
export async function catalogWrite(write: Promise<FetchResult<unknown>>, done?: string): Promise<string | null> {
  try {
    const { data } = await write;
    const result = Object.values((data ?? {}) as Record<string, CatalogResult | null>)[0];
    if (!result?.success || !result.id) {
      toast.error(getMutationMessage(result?.error));
      return null;
    }
    if (done) toast.success(done);
    return result.id;
  } catch (error) {
    toast.error(getMutationMessage(error as Error));
    return null;
  }
}
