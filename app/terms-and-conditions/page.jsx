import { LegalPage, Contact, LEGAL } from "@/components/LegalPage";

export const metadata = {
  title: "Terms & Conditions | MD Invoice",
  description: "Terms and conditions for using the MD Invoice private business app.",
};

export default function Terms() {
  return (
    <LegalPage
      title="Terms & Conditions"
      intro={
        <>
          <b>In simple words:</b> {LEGAL.app} was made for the personal and internal use of {LEGAL.owner}. You
          may use it only if the owner has given you a login. It is provided as it is, with no promises, and
          you are responsible for checking your own invoices.
        </>
      }
    >
      <section>
        <h2>1. Acceptance</h2>
        <p>
          By signing in to or using {LEGAL.app} (the website or the Android app) you agree to these terms. If
          you do not agree, please do not use it.
        </p>
      </section>

      <section>
        <h2>2. Personal / private use only</h2>
        <p>
          {LEGAL.app} is a private tool built for the personal and internal business use of {LEGAL.owner}. It
          is not offered to the general public, there is no public sign-up, and nothing in it is a product or
          service for sale. Access is limited to people the owner has authorised.
        </p>
      </section>

      <section>
        <h2>3. Your account</h2>
        <ul>
          <li>Keep your User ID and password confidential and do not share them.</li>
          <li>You are responsible for everything done with your account.</li>
          <li>Tell the owner at once if you think someone else has your login.</li>
          <li>The owner may change or remove any account or access at any time.</li>
        </ul>
      </section>

      <section>
        <h2>4. Acceptable use</h2>
        <ul>
          <li>Use the app only for genuine business records and invoices.</li>
          <li>Do not try to get into other accounts, test the security, overload the server, or copy or reverse-engineer the app.</li>
          <li>Do not enter data you have no right to use, and do not use the app for anything unlawful.</li>
        </ul>
      </section>

      <section>
        <h2>5. Invoices, taxes and calculations</h2>
        <p>
          The app helps you prepare invoices, including GST, discounts and totals. You are responsible for
          checking every invoice, rates, tax details and compliance with the tax and accounting laws that
          apply to you before you issue it. The app is not accounting, tax or legal advice. Currency
          conversions use indicative exchange rates and may differ from actual rates.
        </p>
      </section>

      <section>
        <h2>6. Your data</h2>
        <p>
          The records you enter belong to you or your business. Please keep your own backup of anything
          important. How data is handled is described in the{" "}
          <a className="text-blue-700 underline" href="/privacy-policy">
            Privacy Policy
          </a>
          .
        </p>
      </section>

      <section>
        <h2>7. Availability</h2>
        <p>
          The app is provided on a best-effort basis. It may be unavailable, changed, updated or stopped at any
          time without notice, and features may be added or removed.
        </p>
      </section>

      <section>
        <h2>8. No warranty</h2>
        <p>
          The app is provided &quot;as is&quot; and &quot;as available&quot;, without any warranty of any kind, whether
          express or implied, including accuracy, fitness for a particular purpose, or uninterrupted and
          error-free operation.
        </p>
      </section>

      <section>
        <h2>9. Limitation of liability</h2>
        <p>
          To the fullest extent allowed by law, the owner is not liable for any loss, including lost profit,
          lost data or business interruption, arising from the use of or inability to use the app, or from
          errors in invoices created with it.
        </p>
      </section>

      <section>
        <h2>10. Ownership</h2>
        <p>
          The app, its design and its code belong to {LEGAL.owner} or its developers. Using the app gives you
          only a limited, non-transferable permission to use it for the authorised purpose.
        </p>
      </section>

      <section>
        <h2>11. Ending access</h2>
        <p>
          The owner may suspend or end your access at any time. You may stop using the app at any time.
        </p>
      </section>

      <section>
        <h2>12. Governing law</h2>
        <p>These terms are governed by the laws of India.</p>
      </section>

      <section>
        <h2>13. Changes</h2>
        <p>
          These terms may be updated. The date at the top shows the latest version. Continuing to use the app
          after a change means you accept the new terms.
        </p>
      </section>

      <Contact />
    </LegalPage>
  );
}
