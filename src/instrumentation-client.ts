import posthog from "posthog-js";

// No key (local dev, previews) means no tracking
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
if (key) {
  posthog.init(key, {
    api_host: "https://us.i.posthog.com",
    defaults: "2026-08-30",
    // Usage events only: the privacy policy doesn't cover screen recordings
    disable_session_recording: true,
  });
}
