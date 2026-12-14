"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthCard, EmailForm } from "@/components/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignInWithEmailPage() {
  const router = useRouter();
  const [error, setError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const handleEmailSignIn = async (email: string, password: string) => {
    const supabase = getSupabaseBrowserClient();

    setLoading(true);
    setError(undefined);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <AuthCard
      title="Sign in with email"
      footer={
        <>
          <p>
            Don’t have an account? <Link href="/sign-up/email">Sign up</Link>
          </p>
          <p>
            <Link href="/sign-in">Other ways to sign in</Link>
          </p>
        </>
      }
    >
      <EmailForm
        onSubmit={handleEmailSignIn}
        loading={loading}
        error={error}
        submitLabel="Sign in"
      />
    </AuthCard>
  );
}
