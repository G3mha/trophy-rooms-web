import Link from "next/link";
import { Mail } from "lucide-react";

interface EmailButtonProps {
  href: string;
  label?: string;
}

// The email option among the sign-in buttons: a link to the email form, at the provider
// buttons' 40px height, full width and 4px radius, in the site's neutral outline.
export function EmailButton({ href, label = "Continue with email" }: EmailButtonProps) {
  return (
    <Link
      href={href}
      className="flex h-10 w-full items-center justify-center gap-[10px] rounded-[4px] border border-line-strong bg-transparent px-3 text-sm font-medium tracking-[0.25px] text-fg transition-colors duration-150 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      <Mail className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
