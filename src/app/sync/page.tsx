import { redirect } from "next/navigation";

// Sync lives in the account page's Connected accounts now
export default function SyncPage() {
  redirect("/account#connected-accounts");
}
