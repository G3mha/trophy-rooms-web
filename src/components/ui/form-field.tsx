"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  /** Field label text */
  label: string;
  /** Whether the field is required (adds asterisk to label) */
  required?: boolean;
  /** Helper text shown below the input */
  hint?: string;
  /** Error message to display */
  error?: string;
  /** The id of the input this label names */
  htmlFor?: string;
  /** Additional className for the wrapper */
  className?: string;
  /** The form input element(s) */
  children: React.ReactNode;
}

/**
 * FormField wraps form inputs with consistent label, hint, and error styling.
 *
 * @example
 * <FormField label="Game Title" required hint="Enter the full game name" error={errors.title}>
 *   <Input value={title} onChange={handleChange} />
 * </FormField>
 */
export function FormField({
  label,
  required = false,
  hint,
  error,
  htmlFor,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1.5 text-sm font-semibold tracking-[0.01em] text-fg">
        <span>{label}</span>
        {required && (
          <span className="text-fg-2" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span className="text-[13px] leading-5 text-fg-3">
          {hint}
        </span>
      )}
      {error && (
        <span
          className="text-[13px] font-medium leading-5 text-destructive"
          aria-live="polite"
        >
          {error}
        </span>
      )}
    </div>
  );
}
