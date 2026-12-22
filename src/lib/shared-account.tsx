import type { AccountUI } from "shared-account";
import { FormAlert } from "@/components/FormAlert";
import { SectionHeading } from "@/components/SectionHeading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** This site's controls, for the account screen it shares with Shiny Radar */
export const accountUI: AccountUI = {
  Button: ({ kind, busy, ...props }) => (
    <Button variant={kind === "quiet" ? "ghost" : kind} size="sm" loading={busy} {...props} />
  ),
  Input,
  Textarea,
  Alert: ({ children }) => <FormAlert message={children} />,
  Heading: ({ id, children }) => <SectionHeading id={id} title={children} />,
};

/** Where the API keeps the profile both apps show */
export const SHARED_PROFILE_URL = new URL(
  "/shared-profile",
  process.env.NEXT_PUBLIC_GRAPHQL_URL || "http://localhost:4000/graphql"
).href;
