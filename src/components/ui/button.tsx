"use client";

import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-fg text-bg hover:bg-fg/90",
        secondary:
          "border border-line-strong bg-transparent text-fg hover:bg-white/5",
        outline:
          "border border-line-strong bg-transparent text-fg hover:bg-white/5",
        ghost: "bg-transparent text-fg hover:bg-white/5",
        destructive: "bg-destructive text-bg hover:bg-destructive/90",
        link: "text-fg underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-sm rounded-md",
        md: "h-10 px-6 text-base rounded-md",
        lg: "h-12 px-8 text-lg rounded-md",
        icon: "h-10 w-10 rounded-md",
        "icon-sm": "h-7 w-7 rounded-md",
        "icon-xs": "h-6 w-6 rounded-md",
        // A small circle for an icon that shares a row or a card. Its unseen edge takes clicks out to 44px
        "icon-round": "relative h-8 w-8 shrink-0 rounded-full after:absolute after:-inset-[7px] [&_svg]:size-3.5",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  href?: string;
  loading?: boolean;
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      href,
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const content = loading ? (
      <>
        <Loader2 className="h-4 w-4 animate-spin" />
        {children}
      </>
    ) : (
      children
    );

    if (href) {
      return (
        <Link
          href={href}
          className={cn(buttonVariants({ variant, size, className }))}
          aria-label={props["aria-label"]}
          title={props.title}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {content}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
