interface AuthCardProps {
  title: string;
  subtitle?: React.ReactNode;
  // Lines under the form. Links and buttons inside pick up the link style.
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const footerClass =
  "mt-8 flex flex-col gap-2 text-sm text-fg-2 [&_a]:font-semibold [&_button]:font-semibold " +
  "[&_a]:rounded-sm [&_a]:text-fg [&_a]:transition-colors [&_a]:duration-150 [&_a:hover]:underline [&_a:focus-visible]:underline " +
  "[&_a:focus-visible]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-fg [&_a:focus-visible]:ring-offset-2 [&_a:focus-visible]:ring-offset-bg " +
  "[&_button]:rounded-sm [&_button]:text-fg [&_button]:transition-colors [&_button]:duration-150 [&_button:hover]:underline [&_button:focus-visible]:underline " +
  "[&_button:focus-visible]:outline-none [&_button:focus-visible]:ring-2 [&_button:focus-visible]:ring-fg [&_button:focus-visible]:ring-offset-2 [&_button:focus-visible]:ring-offset-bg";

// Shared frame for the sign-in and sign-up screens: a plain column.
export function AuthCard({ title, subtitle, footer, children }: AuthCardProps) {
  return (
    <div className="mx-auto w-full max-w-[400px] px-4 py-16">
      <h1 className="heading-display text-[32px]">{title}</h1>
      {subtitle && <p className="mt-2 text-fg-2 wrap-anywhere">{subtitle}</p>}
      <div className="mt-8 flex flex-col gap-3">{children}</div>
      {footer && <div className={footerClass}>{footer}</div>}
    </div>
  );
}

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-[13px] text-fg-3">
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      <span>or</span>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  );
}
