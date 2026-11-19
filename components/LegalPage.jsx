import Link from "next/link";

// Shared look for the public Privacy Policy / Terms pages.
export const LEGAL = {
  app: "MD Invoice",
  owner: "MD Consultancy",
  updated: "19 November 2026",
  // Contact email shown on both pages (email only, no phone number).
  // Can be overridden with NEXT_PUBLIC_CONTACT_EMAIL in the environment.
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "mdconsultancy896@gmail.com",
};

export function LegalPage({ title, intro, children }) {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 text-gray-800">
      <article className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
        <nav className="mb-6 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/" className="text-blue-700 hover:underline">
            ← Back to login
          </Link>
          <span className="text-gray-300">|</span>
          <Link href="/privacy-policy" className="text-blue-700 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms-and-conditions" className="text-blue-700 hover:underline">
            Terms &amp; Conditions
          </Link>
        </nav>

        <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {LEGAL.app} · Last updated: {LEGAL.updated}
        </p>
        <p className="mt-5 rounded-lg bg-blue-50 p-4 text-[15px] leading-relaxed text-blue-950">{intro}</p>

        <div className="mt-6 space-y-6 text-[15px] leading-relaxed [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-gray-900 [&_li]:ml-5 [&_li]:list-disc [&_li]:py-0.5">
          {children}
        </div>

        <footer className="mt-10 border-t pt-4 text-xs text-gray-500">
          © {new Date().getFullYear()} {LEGAL.owner}. {LEGAL.app} is a private business tool.
        </footer>
      </article>
    </main>
  );
}

export function Contact() {
  return (
    <section>
      <h2>Contact</h2>
      <p>
        Questions about this page or your data? Contact the owner of the app, {LEGAL.owner}
        {LEGAL.email ? (
          <>
            {" "}
            at{" "}
            <a className="text-blue-700 underline" href={`mailto:${LEGAL.email}`}>
              {LEGAL.email}
            </a>
          </>
        ) : null}
        .
      </p>
    </section>
  );
}
