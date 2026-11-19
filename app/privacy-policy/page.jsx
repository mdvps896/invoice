import { LegalPage, Contact, LEGAL } from "@/components/LegalPage";

export const metadata = {
  title: "Privacy Policy | MD Invoice",
  description: "Privacy policy of the MD Invoice private business app.",
};

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <>
          <b>In simple words:</b> {LEGAL.app} is a private tool made for the personal and internal use of{" "}
          {LEGAL.owner}. It is not a public service. It has no ads, no tracking and no sale of data. The
          only information in the app is what the owner and the people the owner has authorised put into it
          to run their own invoicing.
        </>
      }
    >
      <section>
        <h2>1. What this app is</h2>
        <p>
          {LEGAL.app} (the website and the Android app) is a business tool for creating invoices and
          managing customers, services, payments and reports. It was built for the personal use of{" "}
          {LEGAL.owner}. There is <b>no public sign-up</b>. Accounts are created only by the owner, and only
          people who have been given a User ID and password can use it.
        </p>
      </section>

      <section>
        <h2>2. Information handled by the app</h2>
        <ul>
          <li>
            <b>Sign-in details:</b> your User ID and password. The password is stored only in hashed form,
            never as plain text.
          </li>
          <li>
            <b>Business records entered by the user:</b> business name, address, tax (GST) number, bank
            details, customer names, emails, phone numbers and addresses, services, invoices, payments,
            spending, and profit/loss figures.
          </li>
          <li>
            <b>Images chosen by the user:</b> the logo/banner, stamp and QR code that you pick in Settings
            to print on invoices.
          </li>
          <li>
            <b>On your phone:</b> a sign-in token kept in the device&apos;s secure storage so you stay logged
            in, and PDF files you create, which are made on the phone and shared only where you choose.
          </li>
        </ul>
        <p className="mt-2">
          The app does <b>not</b> collect your location, contacts, call history, SMS, microphone or camera
          data, advertising ID, or device identifiers. The only Android permission it uses is Internet.
        </p>
      </section>

      <section>
        <h2>3. How the information is used</h2>
        <p>
          Only to run the app: to log you in, show your records, create invoices and reports, and keep the
          account secure. It is not used for advertising, profiling or marketing.
        </p>
      </section>

      <section>
        <h2>4. No ads, no analytics, no selling</h2>
        <ul>
          <li>There are no advertisements in the app.</li>
          <li>There are no third-party analytics, tracking or crash-reporting tools in the app.</li>
          <li>Your information is not sold, rented or shared with any third party.</li>
        </ul>
        <p className="mt-2">
          One technical note: the server asks a public currency-rates service for exchange rates so that
          totals can be shown in rupees. No personal or business data is sent in that request.
        </p>
      </section>

      <section>
        <h2>5. Sharing a PDF</h2>
        <p>
          When you tap <b>Print / Download PDF</b>, the invoice is created on your phone and the Android
          share sheet opens. What happens next depends on the app you choose (for example WhatsApp, email or
          Files). That is your choice and outside this app&apos;s control.
        </p>
      </section>

      <section>
        <h2>6. Storage and security</h2>
        <p>
          Data is kept on the owner&apos;s own server database. The app and the server talk over an encrypted
          (HTTPS) connection, every request needs a valid login, passwords are hashed, and repeated wrong
          password attempts are temporarily blocked. No system is perfectly secure, but reasonable steps are
          taken to protect the data.
        </p>
      </section>

      <section>
        <h2>7. Keeping and deleting data</h2>
        <p>
          Data stays while it is needed for the business. The owner can edit or delete customers, services
          and invoices inside the app, and can delete a whole business from <b>Settings</b>. To have your
          login removed or your data deleted, contact the owner (see Contact below).
        </p>
      </section>

      <section>
        <h2>8. Customer information in your records</h2>
        <p>
          If you store details of your own customers in the app, you are responsible for having the right to
          do so and for using them lawfully. They are used only to produce your invoices and reports.
        </p>
      </section>

      <section>
        <h2>9. Children</h2>
        <p>The app is for business use by adults and is not directed to children.</p>
      </section>

      <section>
        <h2>10. Changes to this policy</h2>
        <p>
          If this policy changes, this page will be updated and the date at the top will change. Please check
          it from time to time.
        </p>
      </section>

      <Contact />
    </LegalPage>
  );
}
