import { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy policy - Trophy Rooms",
  description: "Learn how Trophy Rooms collects, uses, and protects your personal information.",
};

export default function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy policy" updated="December 22, 2026">
        <section>
          <h2>1. Introduction</h2>
          <p>
            Welcome to Trophy Rooms. We are committed to protecting your personal information
            and your right to privacy. This Privacy Policy explains how we collect, use, disclose,
            and safeguard your information when you use our service.
          </p>
          <p>
            Please read this Privacy Policy carefully. By using Trophy Rooms, you agree to the
            collection and use of information in accordance with this policy.
          </p>
        </section>

        <section>
          <h2>2. Information we collect</h2>
          <p>
            We collect user data: information that you provide directly to us, and information
            collected automatically when you use our service.
          </p>
          <p>
            <strong>Information you provide:</strong>
          </p>
          <ul>
            <li>Account information (email address, username, profile picture)</li>
            <li>
              Profile details you choose to add (display name, bio, profile picture, social
              network handles, and the games you pin to your profile). These appear on your
              public profile, so anyone can see them
            </li>
            <li>
              Your runs of games, with the device, play method, any subscription, the start and
              finish dates, and your notes
            </li>
            <li>Play sessions you log in your play journal</li>
            <li>The trophies you tick in your runs, and the Platinums you earn</li>
            <li>Your copies of games, with their condition, the price you paid, the purchase date and your notes</li>
            <li>Your buylist items</li>
            <li>
              Your sell list, with the asking price, listing URL, sale price, sold date and
              notes for each copy
            </li>
            <li>
              Custom trophy lists you create, with their achievements and your progress on them
            </li>
            <li>
              Products you add to the catalog, which are linked to your account as the person who
              added them
            </li>
            <li>Box photos you upload for products (anyone can see them on the product page)</li>
            <li>Reports you file, with the item, your reason and any details you add</li>
            <li>The people you block</li>
            <li>Whether your account is suspended, and why</li>
            <li>Communications with us (support requests, feedback)</li>
          </ul>
          <p>
            Your runs (their status, progress and dates) and your Platinums appear on your public
            profile and in the activity feed, and anyone can see which trophies a run has ticked.
            Your buylist is public too, on its own page, except for each item’s notes. A
            run’s notes, device, play method and subscription stay private to you, and so do
            your copies and your play sessions.
          </p>
          <p>
            Your sell list is private to you. A custom trophy list you publish is public. One
            you keep private is visible only to you and to the site’s trusted moderators and
            admins. Who added a product is public: anyone using the app or its API can see it.
          </p>
          <p>
            Your name and your counts of Platinums, achievements and games played can appear on
            public leaderboards, as can your fastest game completions.
          </p>
          <p>
            <strong>Information collected automatically:</strong>
          </p>
          <ul>
            <li>Usage data (pages visited, features used, timestamps)</li>
            <li>Device information (browser type, operating system)</li>
            <li>Log data (IP address, access times)</li>
          </ul>
        </section>

        <section>
          <h2>3. How we use your information</h2>
          <p>
            We use the information we collect to:
          </p>
          <ul>
            <li>Provide, maintain, and improve our services</li>
            <li>Create and manage your account</li>
            <li>Track your trophies and progress</li>
            <li>Generate leaderboards and activity feeds</li>
            <li>Respond to your comments, questions, and support requests</li>
            <li>Send you technical notices and updates</li>
            <li>Protect against fraudulent or unauthorized activity</li>
          </ul>
        </section>

        <section>
          <h2>4. Third-party services</h2>
          <p>
            Trophy Rooms integrates with the following third-party services:
          </p>
          <p>
            <strong>Supabase (authentication, database and file storage):</strong> We use
            Supabase for user authentication and data storage, including the profile picture
            and box photos you upload, which are kept in private storage and shown through links that expire. When you sign up or sign in, Supabase
            processes your authentication data according to their privacy policy. Visit{" "}
            <a
              href="https://supabase.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
             
            >
              supabase.com/privacy
            </a>{" "}
            for more information.
          </p>
          <p>
            <strong>Shiny Radar (shared account):</strong> Shiny Radar is made by the same
            person, and the two apps share one account. Your email and password, the accounts you
            connect to sign in, your display name, profile picture, bio and social network handles
            are the same in both, and a change in one shows in the other. If you turn on a public
            profile in Shiny Radar, it shows your picture and bio beside your Shiny Radar username,
            so someone could tell that the two profiles are yours. It doesn’t show your display
            name or handles. Each app can also tell whether you use the other. The rest of your
            Trophy Rooms data isn’t shared with Shiny Radar. If you turn on “Link my Shiny Radar
            profile” in your profile settings, your public profile links to your Shiny Radar
            profile.
          </p>
          <p>
            <strong>Google OAuth:</strong> If you choose to sign in with Google, we receive
            limited profile information from Google (name, email, profile picture). We do not
            have access to your Google password or other Google account data.
          </p>
          <p>
            <strong>Sign in with Apple:</strong> If you choose to sign in with Apple, we
            receive limited profile information from Apple (name and email, which may be a
            private relay address). We do not have access to your Apple ID password or other
            Apple account data.
          </p>
          <p>
            <strong>Sign in with Discord:</strong> If you choose to sign in with Discord, we
            receive your Discord account ID, username, display name, avatar and email. We
            don’t see your Discord password, servers, friends or messages.
          </p>
          <p>
            <strong>Sign in with Steam:</strong> If you choose to sign in with Steam, Steam
            (Valve) tells us your Steam account ID, and we may read your public Steam display
            name and avatar. Steam doesn’t share your email, and we never see your Steam
            password.
          </p>
          <p>
            <strong>Steam sync:</strong> When you sync Steam, we read the games you own on
            Steam, your playtime and your achievement unlocks. We keep the games you choose to
            import, as copies and runs, and their unlocked achievements with unlock times.
            Playtime only sets which games start picked: we hold your Steam games and playtime
            for 15 minutes while you pick, and don’t keep them after that. To match your
            games to our catalog, we send Steam app IDs to IGDB (Twitch), but not who you are.
            Achievement icons on Steam lists load from Steam’s servers, which receive your
            IP address and standard request details.
          </p>
          <p>
            <strong>Sign in with Xbox:</strong> If you choose to sign in with Xbox, Microsoft
            tells us your Xbox user ID and gamertag, and we read your Xbox profile picture.
            Microsoft doesn’t share your email with us, and we never see your Microsoft
            password.
          </p>
          <p>
            <strong>Xbox sync:</strong> When you sync Xbox, Microsoft gives us a token that
            lets us read your Xbox game history and achievements for about an hour. We keep it
            for that hour, then it’s gone. We keep the games you choose to import, as runs,
            and their unlocked achievements with unlock times. We match your games to our
            catalog by name, so nobody else learns which games you played. Achievement icons
            on Xbox lists load from Microsoft’s servers, which receive your IP address and
            standard request details.
          </p>
          <p>
            <strong>PlayStation sync:</strong> When you link PlayStation, we store your
            PlayStation Online ID and account ID. Our own PlayStation account reads your public
            profile, including About Me to check the code you put there, and your trophies,
            which have to be visible to anyone. You never give us your PlayStation password or
            sign-in. We keep the games you choose to import, as runs, and their earned trophies
            with dates. Unlinking deletes the Online ID and account ID and keeps the imported
            games. Trophy icons on PlayStation lists load from Sony’s servers, which receive
            your IP address and standard request details.
          </p>
          <p>
            <strong>RetroAchievements sync:</strong> When you link RetroAchievements, you
            give us your RetroAchievements username and your own web API key. We store the
            username, your account ID and the key, which we keep encrypted. We use your key
            only to read your public profile and the games you’ve started with their unlocked
            achievements. A RetroAchievements key can only read public data, and each request
            sends RetroAchievements your key and your username or account ID, but nothing about
            your Trophy Rooms account. You never give us your RetroAchievements password. We
            keep the games you choose to import, as runs, and their unlocked achievements with
            dates. Unlinking deletes the username, account ID and key and keeps the imported
            games. Achievement badges on RetroAchievements lists load from RetroAchievements’
            servers, which receive your IP address and standard request details.
          </p>
          <p>
            <strong>Cloudflare (images):</strong> Trophy images are served from
            Cloudflare’s network at assets.trophyrooms.org. When the website or app loads
            one, Cloudflare receives your IP address and standard request details, like your
            browser type, to deliver it. Visit{" "}
            <a
              href="https://www.cloudflare.com/privacypolicy/"
              target="_blank"
              rel="noopener noreferrer"
             
            >
              cloudflare.com/privacypolicy
            </a>{" "}
            for more information.
          </p>
          <p>
            <strong>PostHog (usage analytics):</strong> The website and the iOS app send PostHog
            the pages and screens you open, when you open and close the app, the links and
            buttons you click on the website, your device and browser type, and your IP address,
            which PostHog uses to estimate your location. When you’re signed in, these events
            carry your account ID, but not your email or name. We use them to see which features
            people use. We don’t record your screen. You can turn this off in Account settings,
            under Usage data, on each browser and device you use. Visit{" "}
            <a
              href="https://posthog.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              posthog.com/privacy
            </a>{" "}
            for more information.
          </p>
        </section>

        <section>
          <h2>5. Data security</h2>
          <p>
            We implement appropriate technical and organizational security measures to protect
            your personal information against unauthorized access, alteration, disclosure, or
            destruction. However, no method of transmission over the Internet is 100% secure,
            and we cannot guarantee absolute security.
          </p>
        </section>

        <section>
          <h2>6. Data retention</h2>
          <p>
            We keep your personal information for as long as your account is active or as
            needed to provide you services.
          </p>
          <p>
            <strong>Deleting your account:</strong> You can delete your account at any time
            from the Account page on the website or the Account screen in the iOS app.
            Deletion is immediate and can’t be undone. It removes your email address and
            sign-in record (including from Supabase), your library, collection, trophies,
            achievement progress, play journal, buylist, sell list, any achievement sets
            you created, and your profile, including the profile picture file itself.
            Replacing or removing a profile picture deletes the old file too. Products you
            added stay in the catalog without your name, and their box photos are deleted.
            If you also use Shiny Radar, your sign-in, email address and shared profile (display
            name, picture, bio and handles) stay so you can keep using it, and everything else is
            still deleted. Deleting your Shiny Radar account as well removes them.
          </p>
          <p>
            A block lasts until you remove it or either account is deleted. Reports stay after
            they’re closed, as our moderation record. If you delete your account, reports
            you filed stay without your name.
          </p>
          <p>
            If you can’t sign in, you can also ask us to delete your account by email.
          </p>
        </section>

        <section>
          <h2>7. Your rights</h2>
          <p>
            Depending on your location, you may have the following rights regarding your
            personal information:
          </p>
          <ul>
            <li>Access and receive a copy of your personal data</li>
            <li>Rectify inaccurate personal data</li>
            <li>Delete your account and personal data (see Data Retention above)</li>
            <li>Object to or restrict processing of your personal data</li>
            <li>Data portability</li>
            <li>Withdraw consent at any time</li>
          </ul>
          <p>
            To exercise any of these rights, please contact us using the information below.
          </p>
        </section>

        <section>
          <h2>8. Changes to this policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of any
            changes by posting the new Privacy Policy on this page and updating the
            &quot;Last Updated&quot; date.
          </p>
        </section>

        <section>
          <h2>9. Contact us</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact us at:{" "}
            <a href="mailto:privacy@trophyrooms.app">
              privacy@trophyrooms.app
            </a>
          </p>
        </section>
    </LegalPage>
  );
}
