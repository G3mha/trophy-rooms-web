"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button, FormAlert } from "@/components";
import { Input } from "@/components/ui/input";

interface EmailFormProps {
  onSubmit: (email: string, password: string) => void;
  loading?: boolean;
  error?: string;
  submitLabel?: string;
  showPasswordRequirements?: boolean;
}

export function EmailForm({
  onSubmit,
  loading = false,
  error,
  submitLabel = "Continue",
  showPasswordRequirements = false,
}: EmailFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(email, password);
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" htmlFor="email">
          Email
        </label>
        <Input
          id="email"
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          disabled={loading}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" htmlFor="password">
          Password
        </label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            className="pr-12"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={showPasswordRequirements ? "new-password" : "current-password"}
            disabled={loading}
            minLength={showPasswordRequirements ? 8 : undefined}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute right-2 top-1/2 -translate-y-1/2"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </Button>
        </div>
        {showPasswordRequirements && (
          <p className="text-[13px] text-fg-3">Must be at least 8 characters</p>
        )}
      </div>

      {error && <FormAlert message={error} />}

      <Button
        type="submit"
        className="w-full"
        loading={loading}
        disabled={!email || !password}
      >
        {submitLabel}
      </Button>
    </form>
  );
}
