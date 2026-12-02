import React from "react";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { SITE_CONFIG } from "@/lib/site-config";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { Lock, ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SignInPage() {
  return (
    <div className="min-h-dvh bg-[var(--surface-subtle)] flex flex-col justify-between p-4 sm:p-8 lg:p-12 kreva-surface-grid">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--navy)] transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Website</span>
        </Link>

        <div className="flex items-center gap-2 text-xs font-medium text-[var(--subtle)]">
          <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
          <span>Admin Access Portal</span>
        </div>
      </div>

      <div className="my-auto py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-6 flex flex-col items-center">
            <KrevaLogo variant="full" surface="light" size="lg" href="/" />
            <div className="inline-flex items-center gap-2 mt-4 px-3.5 py-1.5 rounded-full bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)]">
              <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Admin Sign In</span>
            </div>
          </div>

          <div className="flex justify-center">
            <SignIn
              path="/sign-in"
              routing="path"
              forceRedirectUrl="/admin/login/complete"
              fallbackRedirectUrl="/admin/login/complete"
              appearance={{
                variables: {
                  colorPrimary: "#0E4FCA",
                  colorBackground: "#FFFFFF",
                  borderRadius: "0.75rem",
                  fontFamily: "var(--font-sans)",
                },
                elements: {
                  rootBox: "w-full shadow-none",
                  card: "bg-white border border-[var(--border)] rounded-xl shadow-sm p-6 sm:p-8 w-full",
                  headerTitle: "text-xl font-bold text-[#0B1B4D]",
                  headerSubtitle: "text-xs text-[#475569]",
                  formButtonPrimary:
                    "bg-[#0E4FCA] hover:bg-[#0B3FA3] text-white rounded-lg text-sm font-semibold py-3 transition-colors shadow-none",
                  formFieldInput:
                    "rounded-lg border-[var(--border)] bg-white text-base sm:text-sm focus:border-[#0E4FCA] focus:ring-1 focus:ring-[#0E4FCA] shadow-none",
                  formFieldLabel:
                    "text-xs font-semibold text-[#0B1B4D]",
                  dividerLine: "bg-[var(--border)]",
                  dividerText: "text-xs text-[#64748B]",
                  socialButtonsBlockButton:
                    "rounded-lg border-[var(--border)] hover:bg-[#EEF4FF] text-sm text-[#0B1B4D]",
                  footerAction: "hidden",
                  footer: "hidden",
                },
              }}
            />
          </div>

          <p className="mt-6 text-center text-xs text-[var(--subtle)] max-w-xs mx-auto">
            Authorized {SITE_CONFIG.name} personnel only. Access attempts are
            logged for security.
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--subtle)]">
        <span>&copy; {new Date().getFullYear()} {SITE_CONFIG.name}</span>
        <span>Protected Admin Portal</span>
      </div>
    </div>
  );
}
