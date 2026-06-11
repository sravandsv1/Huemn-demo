"use client";

export default function PrivacyPolicyPage() {
  const lastUpdated = "June 2026";
  return (
    <div className="min-h-screen px-6 py-24">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-2 text-white">Privacy Policy</h1>
        <p className="text-white/50 text-sm mb-10">Last updated: {lastUpdated}</p>

        <div className="space-y-8 text-white/70 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Information We Collect</h2>
            <p>
              We collect information you provide directly, such as your name, email address, and
              account details, as well as usage data generated when you interact with the HUEMN.Ai
              platform (agents, conversations, and configuration settings).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. How We Use Your Information</h2>
            <p>
              Your information is used to operate, maintain, and improve the platform, to provide
              support, to secure your account, and to communicate important service updates. We do
              not sell your personal data.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Data Security</h2>
            <p>
              We apply industry-standard safeguards, including encryption in transit, access
              controls, and audited administrative operations, to protect your data. No method of
              transmission or storage is completely secure, and we continuously work to strengthen
              our protections.
            </p>
          </section>

          <section id="cookies">
            <h2 className="text-xl font-semibold text-white mb-3">4. Cookies</h2>
            <p>
              We use essential cookies and local storage to keep you signed in and to remember your
              preferences. You can control cookies through your browser settings, though disabling
              them may affect platform functionality.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Your Rights</h2>
            <p>
              You may request access to, correction of, or deletion of your personal data. To make
              a request, contact us through the demo request form.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Contact</h2>
            <p>
              For privacy questions, reach out via our{" "}
              <a href="/demo-request" className="text-blue-400 hover:text-blue-300">contact form</a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
