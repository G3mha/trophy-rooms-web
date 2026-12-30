import { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Link PlayStation - Trophy Rooms",
  description: "How to link your PlayStation account to Trophy Rooms and sync your games and trophies.",
};

export default function LinkPlayStationGuide() {
  return (
    <LegalPage title="Link PlayStation" updated="December 13, 2026">
      <section>
        <h2>Why a code</h2>
        <p>
          Sony only lets its partners offer sign-in with PlayStation, so Trophy Rooms can’t. We also never ask for your
          PlayStation password. Instead, you show the account is yours by putting a short code in your profile’s About Me.
          Our own PlayStation account reads it there, the same way any player can see your profile.
        </p>
      </section>

      <section>
        <h2>Link your account</h2>
        <ol className="mb-4 list-decimal pl-6 text-fg-2">
          <li>
            Open <Link href="/account#connected-accounts">Connected accounts</Link> on your Account page and choose the
            link button next to PlayStation.
          </li>
          <li>
            Enter your Online ID, the name other players see on PlayStation, and choose Get a code. You get a code like
            TR-4F9K2Q. It works for 30 minutes.
          </li>
          <li>
            Put the code anywhere in your About Me and save it. On a PS5, open your profile, then Edit profile. You can also
            edit your profile in the PlayStation App.
          </li>
          <li>
            Back on Trophy Rooms, choose Check About Me. If it can’t find the code yet, wait a minute and check again. You
            get 10 checks per code.
          </li>
          <li>Once it says PlayStation is linked, you can take the code out of About Me.</li>
        </ol>
      </section>

      <section>
        <h2>Let anyone see your trophies</h2>
        <p>
          Sync reads only the trophies your privacy settings show to anyone. If sync says your trophies are private, change
          who can see your trophies in your PlayStation privacy settings. You’ll find them on PlayStation.com under Account
          Settings, then Privacy Settings, in your console’s Settings, or in the PlayStation App.
        </p>
      </section>

      <section>
        <h2>What sync brings in</h2>
        <p>
          Sync works with PS5, PS4, PS3 and PS Vita games that have trophies. Each game you pick becomes a run with the
          trophies you’ve earned ticked and dated. Trophies from add-ons go in their own lists, which don’t count toward the
          game’s trophy.
        </p>
        <p>
          When a PlayStation game’s name doesn’t match exactly one game in our catalog, sync lists it as unmatched instead
          of guessing, so one game’s trophies never land on another.
        </p>
        <p>
          If sync says PlayStation isn’t available, try again in a few minutes. Every sync goes through our one PlayStation
          account, and Sony sometimes asks us to slow down.
        </p>
      </section>

      <section>
        <h2>What we keep</h2>
        <p>
          While PlayStation is linked, we keep your Online ID and account ID, and the games and trophies you import. We read
          About Me only to check the code. You can unlink any time in Connected accounts: we delete your Online ID and
          account ID, and the games you imported stay. There’s more in our <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
