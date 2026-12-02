import React from "react";
import { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${SITE_CONFIG.name}. Learn how we collect, use, and protect your personal information.`,
};

export default function PrivacyPolicyPage() {
  return (
    <div className="section-pad bg-white">
      <div className="container-kreva max-w-3xl space-y-8">
        <div className="pb-6 border-b border-[var(--border)]">
          <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-[var(--subtle)]">
            Effective Date: January 1, 2026 &bull; {SITE_CONFIG.name}
          </p>
        </div>

        <div className="space-y-6 text-base text-[var(--muted)] leading-relaxed max-w-[65ch]">
          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              1. Information We Collect
            </h2>
            <p>
              When you submit a project enquiry or contact {SITE_CONFIG.name},
              we collect the contact and project details you provide, such as
              your name, business email address, phone number, organization name,
              and project scope summary.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              2. How We Use Your Data
            </h2>
            <p>
              We use your submitted details strictly to evaluate your project
              inquiry, prepare proposals, communicate with you regarding your
              commission, and maintain essential security and performance of our
              website.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              3. Cookies &amp; Essential Storage
            </h2>
            <p>
              {SITE_CONFIG.name} uses essential cookies for security and session
              stability. Optional analytics preferences can be accepted or
              declined via our cookie notice at any time.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              4. Contact Regarding Privacy
            </h2>
            <p>
              If you wish to request access, correction, or deletion of your
              personal information, please contact{" "}
              <a
                href={`mailto:${SITE_CONFIG.contact.email}`}
                className="text-[var(--accent)] font-semibold underline"
              >
                {SITE_CONFIG.contact.email}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
