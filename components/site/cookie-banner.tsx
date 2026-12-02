"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("kreva_cookie_consent");
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("kreva_cookie_consent", "all");
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem("kreva_cookie_consent", "essential");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent banner"
      className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-md z-40 bg-[var(--navy)] text-white p-5 rounded-xl border border-white/15 shadow-2xl animate-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="w-2 h-2 rounded-full bg-[var(--accent-bright)]" />
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
          Privacy &amp; Cookies
        </span>
      </div>

      <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed mb-4">
        We use essential cookies to keep our site secure and optional analytics
        to improve your experience. Read our{" "}
        <Link
          href="/privacy"
          className="text-white underline underline-offset-2 hover:text-blue-200"
        >
          Privacy Policy
        </Link>
        .
      </p>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="primary"
          size="sm"
          onClick={handleAccept}
          className="bg-white text-[var(--navy)] hover:bg-blue-50"
        >
          Accept All
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDecline}
          className="bg-transparent text-white border-white/25 hover:border-white hover:text-white hover:bg-white/10"
        >
          Essential Only
        </Button>
      </div>
    </div>
  );
}
