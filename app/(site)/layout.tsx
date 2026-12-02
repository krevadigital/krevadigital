import React from "react";
import { getAllServices, getPublicSiteSettings } from "@/lib/data";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { CookieBanner } from "@/components/site/cookie-banner";

export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [services, siteSettings] = await Promise.all([
    getAllServices(),
    getPublicSiteSettings(),
  ]);

  const compactServices = services.map((s) => ({
    id: s.id,
    title: s.title,
    slug: s.slug,
    shortDescription: s.shortDescription,
  }));

  return (
    <div id="top" className="relative flex flex-col min-h-dvh overflow-x-hidden">
      <Navbar services={compactServices} siteSettings={siteSettings} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer siteSettings={siteSettings} />
      <WhatsAppButton
        whatsappUrl={siteSettings.whatsappUrl}
        siteName={siteSettings.name}
      />
      <CookieBanner />
    </div>
  );
}
