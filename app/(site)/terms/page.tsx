import React from "react";
import { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of Service for ${SITE_CONFIG.name}. Review terms governing website usage and service engagements.`,
};

export default function TermsOfServicePage() {
  return (
    <div className="section-pad bg-white">
      <div className="container-kreva max-w-3xl space-y-8">
        <div className="pb-6 border-b border-[var(--border)]">
          <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
            Terms of Service
          </h1>
          <p className="mt-3 text-sm text-[var(--subtle)]">
            Effective Date: January 1, 2026 &bull; {SITE_CONFIG.name}
          </p>
        </div>

        <div className="space-y-6 text-base text-[var(--muted)] leading-relaxed max-w-[65ch]">
          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing {SITE_CONFIG.domain}, you agree to comply with these
              Terms of Service and all applicable laws. Client engagements are
              further governed by a mutually signed Statement of Work (SOW).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              2. Intellectual Property
            </h2>
            <p>
              All trademarks, visual systems, case study media, and source code
              displayed on this site belong to {SITE_CONFIG.name} or our
              respective clients. Client deliverables transfer upon full final
              payment as defined in your project contract.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              3. Quotes &amp; Proposals
            </h2>
            <p>
              Submitting an inquiry form does not constitute a binding contract.
              Project timelines and pricing become binding only upon written
              approval of an official {SITE_CONFIG.name} proposal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
              4. Inquiries &amp; Notices
            </h2>
            <p>
              For legal inquiries, please email{" "}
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
