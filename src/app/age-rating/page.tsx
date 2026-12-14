import { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Age suitability - Trophy Rooms",
  description:
    "How Trophy Rooms is rated, what it shows, and why a 4+ app can catalog games of every rating.",
};

export default function AgeSuitability() {
  return (
    <LegalPage title="Age suitability" updated="October 5, 2026">
        <section>
          <h2>Rating</h2>
          <p>
            Trophy Rooms is rated <strong>4+</strong>. The app contains no violence, no
            profanity, no sexual content, no gambling, no alcohol, tobacco or drug
            references, and no horror or fear themes of its own.
          </p>
        </section>

        <section>
          <h2>What Trophy Rooms is</h2>
          <p>
            Trophy Rooms is a catalog and tracker for video game collections. You record
            which games you own, which you are playing, the condition of your physical
            copies, and how long you played. Nothing in the app is playable, and no game
            content is streamed, emulated, or reproduced.
          </p>
        </section>

        <section>
          <h2>About the game catalog</h2>
          <p>
            The app searches a reference catalog of more than 28,000 video games. That
            catalog spans every age rating, so it includes titles rated
            Mature by the ESRB or PEGI 18 alongside titles rated Everyone.
          </p>
          <p>
            For each game the app may display factual reference data:
          </p>
          <ul>
            <li>Title, platform, release date, and edition</li>
            <li>Publisher-issued cover art</li>
            <li>A short factual description of the game</li>
            <li>The game’s own content rating, where available</li>
          </ul>
          <p>
            This is the same kind of catalog information found in a retail listing or an
            encyclopedia entry. Cover art is publisher marketing artwork, already approved
            for public retail display. The app does not show gameplay footage, screenshots
            of mature scenes, or any interactive content from the games it lists.
          </p>
        </section>

        <section>
          <h2>Social features</h2>
          <p>
            Trophy Rooms has a deliberately narrow social surface. Leaderboards and an
            activity feed show other users’ display names alongside the games they have
            completed. A user may also share a read-only link to their own buylist.
          </p>
          <p>
            There is <strong>no chat, no direct messaging, no comments, no forums, and no
            ability to upload images</strong>. Users cannot send content to one another.
            Free-text notes on a play session are private to the account that wrote them.
          </p>
        </section>

        <section>
          <h2>Commerce and advertising</h2>
          <p>
            The app is free. There are no in-app purchases, no subscriptions, no
            advertising, and no third-party advertising or analytics SDKs. The
            &ldquo;buylist&rdquo; and &ldquo;sell list&rdquo; features are personal planning
            tools. They are lists a user keeps for themselves, and no transactions of any
            kind take place in the app.
          </p>
        </section>

        <section>
          <h2>Accounts</h2>
          <p>
            An account is required, because everything the app displays is the
            user’s own data. Accounts can be created by signing in with Apple, Google,
            Steam, Xbox or Discord, or with an email address and password. An account
            and all of its data can be permanently deleted from inside the app at any
            time, under Account &rarr; Delete Account. If the same sign-in is also used
            for Shiny Radar, only the sign-in stays, so it keeps working there.
          </p>
        </section>

        <section>
          <h2>Questions</h2>
          <p>
            Contact us at{" "}
            <a href="mailto:support@trophyrooms.org">
              support@trophyrooms.org
            </a>
            .
          </p>
        </section>
    </LegalPage>
  );
}
