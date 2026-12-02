"use client";

import React, { useState } from "react";
import { SITE_CONFIG } from "@/lib/site-config";

interface WhatsAppButtonProps {
  whatsappUrl?: string;
  siteName?: string;
}

export function WhatsAppButton({
  whatsappUrl = SITE_CONFIG.contact.whatsappUrl,
  siteName = SITE_CONFIG.name,
}: WhatsAppButtonProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <aside
      aria-label="WhatsApp quick contact"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 pb-[env(safe-area-inset-bottom)]"
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group flex items-center gap-2.5 bg-white text-[var(--navy)] min-h-[44px] pl-2 pr-4 py-1.5 rounded-full border border-[var(--border)] hover:border-[#25D366] shadow-[0_10px_28px_-6px_rgba(11,27,77,0.22)] transition-all duration-200 hover:-translate-y-0.5"
        aria-label={`Chat with ${siteName} on WhatsApp`}
      >
        <span className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover:scale-105">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.77 14.08c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.31.38-.44.51-.14.14-.3.3-.13.59.17.29.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.35 1.46.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
          </svg>
        </span>

        <span className="text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap">
          {isHovered ? "Chat on WhatsApp" : "Quick Chat"}
        </span>
      </a>
    </aside>
  );
}
