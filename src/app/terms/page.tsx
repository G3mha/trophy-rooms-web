import { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of service - Trophy Rooms",
  description: "Read the Terms of Service for using Trophy Rooms.",
};

export default function TermsOfService() {
  return (
    <LegalPage title="Terms of service" updated="December 26, 2026">
        <section>
          <h2>1. Acceptance of terms</h2>
          <p>
            By accessing or using Trophy Rooms, you agree to be bound by these Terms of Service
            and all applicable laws and regulations. If you do not agree with any of these terms,
            you are prohibited from using or accessing this service.
          </p>
        </section>

        <section>
          <h2>2. Description of service</h2>
          <p>
            Trophy Rooms is a cross-platform trophy tracking service that allows users to:
          </p>
          <ul>
            <li>Track video game trophies across multiple platforms</li>
            <li>Maintain a personal gaming library and collection</li>
            <li>Compare progress with other users via leaderboards</li>
            <li>Share gaming activity and accomplishments</li>
          </ul>
          <p>
            We reserve the right to modify, suspend, or discontinue any aspect of the service
            at any time without prior notice.
          </p>
        </section>

        <section>
          <h2>3. User accounts</h2>
          <p>
            To access certain features of Trophy Rooms, you must create an account. You are
            responsible for:
          </p>
          <ul>
            <li>Providing accurate and complete registration information</li>
            <li>Maintaining the security of your account credentials</li>
            <li>All activities that occur under your account</li>
            <li>Notifying us immediately of any unauthorized use of your account</li>
          </ul>
          <p>
            We reserve the right to suspend or terminate accounts that violate these terms
            or engage in prohibited conduct.
          </p>
        </section>

        <section>
          <h2>4. User conduct</h2>
          <p>
            When using Trophy Rooms, you agree not to:
          </p>
          <ul>
            <li>Violate any applicable laws or regulations</li>
            <li>Impersonate any person or entity</li>
            <li>Upload or transmit malicious code or harmful content</li>
            <li>Attempt to gain unauthorized access to our systems</li>
            <li>Interfere with or disrupt the service or servers</li>
            <li>Harass, abuse, or harm other users</li>
            <li>Use automated systems to access the service without permission</li>
            <li>Falsify trophy data or game progress</li>
          </ul>
          <p>
            We don’t tolerate objectionable content or abusive users. You can report content
            and block other people. We review reports within 24 hours, remove content that breaks
            these terms, and may suspend the account that posted it.
          </p>
        </section>

        <section>
          <h2>5. Intellectual property</h2>
          <p>
            The Trophy Rooms service, including its original content, features, and functionality,
            is owned by Trophy Rooms and is protected by international copyright, trademark, and
            other intellectual property laws.
          </p>
          <p>
            Game titles, logos, and trophy data displayed on Trophy Rooms are the property
            of their respective owners. Trophy Rooms does not claim ownership of third-party
            intellectual property.
          </p>
          <p>
            The platform icons come from IGN, except the ones for Steam Deck, Analogue Pocket and
            MiSTer. The platforms they stand for belong to their respective owners.
          </p>
        </section>

        <section>
          <h2>6. User content</h2>
          <p>
            You retain ownership of any content you submit to Trophy Rooms. By submitting content,
            you grant us a non-exclusive, worldwide, royalty-free license to use, display, and
            distribute that content in connection with the service.
          </p>
          <p>
            You are solely responsible for the content you submit and must ensure it does not
            infringe on any third-party rights or violate any laws.
          </p>
        </section>

        <section>
          <h2>7. Disclaimers</h2>
          <p>
            Trophy Rooms is provided &quot;as is&quot; and &quot;as available&quot; without
            warranties of any kind, either express or implied, including but not limited to
            implied warranties of merchantability, fitness for a particular purpose, and
            non-infringement.
          </p>
          <p>
            We do not guarantee that the service will be uninterrupted, secure, or error-free,
            or that any defects will be corrected.
          </p>
        </section>

        <section>
          <h2>8. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, Trophy Rooms and its affiliates shall not
            be liable for any indirect, incidental, special, consequential, or punitive damages,
            including but not limited to loss of profits, data, use, or goodwill, arising out
            of or in connection with your use of the service.
          </p>
        </section>

        <section>
          <h2>9. Indemnification</h2>
          <p>
            You agree to indemnify and hold harmless Trophy Rooms and its officers, directors,
            employees, and agents from any claims, damages, losses, or expenses arising out of
            your use of the service or violation of these terms.
          </p>
        </section>

        <section>
          <h2>10. Changes to terms</h2>
          <p>
            We reserve the right to modify these Terms of Service at any time. We will notify
            users of significant changes by posting a notice on the service or sending an email.
            Your continued use of the service after changes are posted constitutes acceptance
            of the modified terms.
          </p>
        </section>

        <section>
          <h2>11. Governing law</h2>
          <p>
            These Terms of Service shall be governed by and construed in accordance with the
            laws of the jurisdiction in which Trophy Rooms operates, without regard to conflict
            of law principles.
          </p>
        </section>

        <section>
          <h2>12. Contact us</h2>
          <p>
            If you have any questions about these Terms of Service, please contact us at:{" "}
            <a href="mailto:me@enriccogemha.dev">
              me@enriccogemha.dev
            </a>
          </p>
          <p>
            For privacy-related inquiries, please refer to our{" "}
            <Link href="/privacy">
              Privacy Policy
            </Link>
            .
          </p>
        </section>
    </LegalPage>
  );
}
