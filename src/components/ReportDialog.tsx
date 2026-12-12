"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { REPORT_CONTENT } from "@/graphql";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormAlert } from "./FormAlert";

type Reason = "SPAM" | "OFFENSIVE" | "WRONG_INFO" | "OTHER";

const REASONS: { value: Reason; label: string }[] = [
  { value: "SPAM", label: "Spam" },
  { value: "OFFENSIVE", label: "Offensive" },
  { value: "WRONG_INFO", label: "Wrong info" },
  { value: "OTHER", label: "Something else" },
];

const MAX_DETAILS = 500;

interface ReportDialogProps {
  target: "USER" | "PRODUCT" | "LIST";
  targetId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReportDialog({ target, targetId, open, onOpenChange }: ReportDialogProps) {
  const { isSignedIn } = useAuth();
  const [reason, setReason] = useState<Reason>("OFFENSIVE");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string>();
  const [report, { loading }] = useMutation(REPORT_CONTENT);

  if (!isSignedIn) return null;

  const close = (next: boolean) => {
    if (loading) return;
    if (!next) {
      setDetails("");
      setError(undefined);
    }
    onOpenChange(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      const { data } = await report({
        variables: { input: { target, targetId, reason, details: details.trim() || undefined } },
      });
      const result = data?.reportContent;
      if (!result?.success) throw new Error(result?.error?.message ?? "Couldn’t send your report.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send your report.");
      return;
    }
    toast.success("Thanks. We’ll take a look.");
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-[460px]">
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Report</DialogTitle>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-5">
            <FormField label="Reason" htmlFor="report-reason">
              <Select value={reason} onValueChange={(value) => value && setReason(value as Reason)}>
                <SelectTrigger id="report-reason">
                  <SelectValue>{(value: Reason) => REASONS.find((r) => r.value === value)?.label}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {REASONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Details (optional)" htmlFor="report-details" hint={`${details.length} of ${MAX_DETAILS}`}>
              <Textarea
                id="report-details"
                value={details}
                maxLength={MAX_DETAILS}
                onChange={(e) => setDetails(e.target.value)}
                disabled={loading}
              />
            </FormField>
            {error && <FormAlert message={error} />}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Send report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export const reasonLabel = (reason: string) => REASONS.find((r) => r.value === reason)?.label ?? reason;
