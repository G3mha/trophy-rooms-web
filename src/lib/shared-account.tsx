import { Eye, EyeOff, KeyRound, Link, Mail, Pencil, Plus, X } from "lucide-react";
import type { AccountUI } from "shared-account";
import { FormAlert } from "@/components/FormAlert";
import { SectionHeading } from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** This site's controls, for the account screen it shares with Shiny Radar */
export const accountUI: AccountUI = {
  Button: ({ kind, busy, children, ...props }) =>
    kind === "icon" ? (
      <Button variant="secondary" size="icon-round" loading={busy} {...props}>
        {!busy && children}
      </Button>
    ) : (
      <Button variant={kind === "quiet" ? "ghost" : kind} size="sm" loading={busy} {...props}>
        {children}
      </Button>
    ),
  icons: { email: Mail, password: KeyRound, edit: Pencil, add: Plus, connect: Link, remove: X, show: Eye, hide: EyeOff },
  Input,
  Textarea,
  Alert: ({ children }) => <FormAlert message={children} />,
  Heading: ({ id, children }) => <SectionHeading id={id} title={children} />,
  Dialog: ({ title, onClose, children }) => (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>{children}</DialogBody>
      </DialogContent>
    </Dialog>
  ),
};

/** Where the API keeps the profile both apps show */
export const SHARED_PROFILE_URL = new URL(
  "/shared-profile",
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4000/graphql"
).href;
