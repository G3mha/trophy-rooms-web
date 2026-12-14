"use client";

import { useState } from "react";
import Link from "next/link";
import { FormAlert } from "@/components";
import {
  AuthCard,
  GoogleButton,
  AppleButton,
  SteamButton,
  XboxButton,
  DiscordButton,
  EmailButton,
} from "@/components/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type OAuthProvider = "google" | "apple" | "custom:steam" | "custom:xbox" | "discord";

export default function SignUpPage() {
  const [error, setError] = useState<string | undefined>();
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);

  const handleOAuthSignUp = async (provider: OAuthProvider) => {
    const supabase = getSupabaseBrowserClient();

    setOauthLoading(provider);
    setError(undefined);

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      // supabase-js types don't list custom providers
      provider: provider as "google",
      options: {
        redirectTo: `${window.location.origin}/sso-callback`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setOauthLoading(null);
    }
  };

  return (
    <AuthCard
      title="Create account"
      footer={
        <>
          <p>
            Already have an account? <Link href="/sign-in">Sign in</Link>
          </p>
          <p className="text-[13px] text-fg-3">
            By creating an account you agree to the{" "}
            <Link href="/terms">terms of service</Link> and{" "}
            <Link href="/privacy">privacy policy</Link>.
          </p>
        </>
      }
    >
      <GoogleButton
        onClick={() => handleOAuthSignUp("google")}
        loading={oauthLoading === "google"}
        label="Continue with Google"
      />
      <AppleButton
        onClick={() => handleOAuthSignUp("apple")}
        loading={oauthLoading === "apple"}
        label="Continue with Apple"
      />
      <SteamButton
        onClick={() => handleOAuthSignUp("custom:steam")}
        loading={oauthLoading === "custom:steam"}
        label="Continue with Steam"
      />
      <XboxButton
        onClick={() => handleOAuthSignUp("custom:xbox")}
        loading={oauthLoading === "custom:xbox"}
        label="Continue with Xbox"
      />
      <DiscordButton
        onClick={() => handleOAuthSignUp("discord")}
        loading={oauthLoading === "discord"}
        label="Continue with Discord"
      />
      <EmailButton href="/sign-up/email" />
      {error && <FormAlert message={error} />}
    </AuthCard>
  );
}
