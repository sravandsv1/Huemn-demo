"use client";

export default function TermsOfServicePage() {
  const lastUpdated = "June 2026";
  return (
    <div className="min-h-screen px-6 py-24">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-2 text-white">Terms of Service</h1>
        <p className="text-white/50 text-sm mb-10">Last updated: {lastUpdated}</p>

        <div className="space-y-8 text-white/70 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Acceptance of Terms</h2>
            <p>
              By accessing or using HUEMN.Ai, you agree to be bound by these Terms of Service. If you
              do not agree, please do not use the platform.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Use of the Service</h2>
            <p>
              You agree to use the platform only for lawful purposes and in accordance with these
              terms. You are responsible for the activity that occurs under your account and for
              keeping your credentials secure.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Subscriptions and Billing</h2>
            <p>
              Paid plans are billed according to the pricing presented at checkout. Usage-based
              features may consume credits associated with your plan. Subscription changes take
              effect according to the terms shown at the time of purchase.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Intellectual Property</h2>
            <p>
              The platform, including its software, design, and content, is owned by HUEMN.Ai and
              protected by applicable laws. You retain ownership of the content and configurations
              you create using the platform.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Limitation of Liability</h2>
            <p>
              The service is provided on an "as is" basis. To the maximum extent permitted by law,
              HUEMN.Ai is not liable for indirect, incidental, or consequential damages arising from
              your use of the platform.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Contact</h2>
            <p>
              Questions about these terms? Reach out via our{" "}
              <a href="/demo-request" className="text-blue-400 hover:text-blue-300">contact form</a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
