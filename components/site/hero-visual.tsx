import React from "react";
import Image from "next/image";
import { Palette, Code2, BookOpen, CheckCircle2 } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site-config";

export function HeroVisual() {
  return (
    <div className="relative w-full max-w-xl mx-auto lg:max-w-none pt-4 pb-6 sm:pt-6 sm:pb-8 px-1 sm:px-4">
      {/* Subtle Ambient Blue Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-3xl bg-gradient-to-br from-[var(--accent)]/15 via-[var(--surface)] to-transparent blur-2xl -z-10"
      />

      <div className="relative min-h-[250px] sm:min-h-[360px] flex items-center justify-center">
        {/* Back Layer: Print Brochure & Brand Identity Card */}
        <div
          aria-hidden="true"
          className="hidden sm:flex absolute left-0 top-3 w-44 rounded-xl bg-[var(--navy)] text-white p-3.5 shadow-xl border border-white/10 -rotate-3 z-0 flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-200">
              Brand Folio
            </span>
            <BookOpen className="w-3.5 h-3.5 text-blue-300" />
          </div>
          <div className="h-14 rounded-lg bg-gradient-to-br from-[var(--accent)] to-[#1068F8] p-2.5 flex flex-col justify-between">
            <span className="w-6 h-1 rounded-full bg-white/70" />
            <span className="text-[11px] font-bold tracking-tight text-white">
              Identity Guidelines
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-[#05164B] ring-1 ring-white/30" />
            <span className="w-4 h-4 rounded-full bg-[#0E4FCA] ring-1 ring-white/30" />
            <span className="w-4 h-4 rounded-full bg-[#EEF4FF] ring-1 ring-white/30" />
          </div>
        </div>

        {/* Centerpiece: Laptop Flagship Web Mockup */}
        <div className="relative z-10 w-full max-w-[440px] sm:ml-10 sm:mr-6">
          <div className="rounded-2xl bg-[var(--navy)] p-2 sm:p-2.5 shadow-2xl border border-[var(--navy)]/20">
            {/* Browser Top Chrome */}
            <div className="flex items-center justify-between px-2.5 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white/30" />
                <span className="w-2 h-2 rounded-full bg-white/30" />
                <span className="w-2 h-2 rounded-full bg-white/30" />
              </div>
              <div className="px-3 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-blue-100/80">
                krevadigital.com
              </div>
              <span className="w-6" />
            </div>

            {/* Laptop Screen Surface */}
            <div className="rounded-xl bg-white p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <div className="relative w-5 h-5 shrink-0">
                    <Image
                      src={SITE_CONFIG.logo.mark}
                      alt=""
                      fill
                      sizes="20px"
                      className="object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-[var(--navy)]">
                    Brand &amp; Web System
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                  99 Lighthouse
                </span>
              </div>

              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-7 rounded-lg bg-[var(--surface)] p-3 space-y-2">
                  <span className="inline-block w-14 h-2 rounded-full bg-[var(--accent)]" />
                  <div className="space-y-1.5">
                    <span className="block w-full h-2.5 rounded bg-[var(--navy)]/85" />
                    <span className="block w-4/5 h-2.5 rounded bg-[var(--navy)]/75" />
                    <span className="block w-3/5 h-2 rounded bg-[var(--muted)]/35" />
                  </div>
                  <div className="pt-1 flex gap-1.5">
                    <span className="h-5 w-16 rounded bg-[var(--accent)]" />
                    <span className="h-5 w-12 rounded border border-[var(--border)] bg-white" />
                  </div>
                </div>

                <div className="col-span-5 rounded-lg bg-gradient-to-br from-[var(--navy)] to-[var(--accent)] p-3 text-white flex flex-col justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-blue-200 font-semibold">
                    System
                  </span>
                  <div>
                    <span className="text-lg font-bold block leading-none">
                      1.1s
                    </span>
                    <span className="text-[10px] text-blue-100/80">
                      Edge LCP
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] p-2 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shrink-0" />
                  <span className="w-full h-1.5 rounded bg-[var(--navy)]/20" />
                </div>
                <div className="h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] p-2 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--navy)] shrink-0" />
                  <span className="w-full h-1.5 rounded bg-[var(--navy)]/20" />
                </div>
                <div className="h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] p-2 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="w-full h-1.5 rounded bg-[var(--navy)]/20" />
                </div>
              </div>
            </div>
          </div>

          {/* Laptop Base Lip */}
          <div className="mx-auto w-[92%] h-2.5 rounded-b-xl bg-[#1E2E62] shadow-md" />
        </div>

        {/* Foreground Right: Mobile App / Responsive Phone Mockup */}
        <div
          aria-hidden="true"
          className="hidden sm:flex absolute right-0 -bottom-1 z-20 w-32 rounded-2xl bg-[var(--navy-deep)] p-1.5 shadow-2xl border border-white/15 flex-col"
        >
          <div className="rounded-xl bg-white p-2.5 space-y-2">
            <div className="w-8 h-1 rounded-full bg-[var(--navy)]/20 mx-auto" />
            <div className="rounded-lg bg-[var(--surface)] p-2 space-y-1">
              <span className="block w-10 h-1.5 rounded bg-[var(--accent)]" />
              <span className="block w-full h-2 rounded bg-[var(--navy)]" />
              <span className="block w-3/4 h-1.5 rounded bg-[var(--muted)]/40" />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <span className="h-6 rounded bg-[var(--navy)]" />
              <span className="h-6 rounded bg-[var(--accent)]" />
            </div>
          </div>
        </div>

        {/* Floating Badge: Top Right */}
        <div className="absolute -top-2 right-1 sm:right-6 z-30 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white border border-[var(--border)] px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-lg">
          <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <Palette className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
          <span className="text-[11px] sm:text-xs font-semibold text-[var(--navy)] whitespace-nowrap">
            Logo &amp; Branding
          </span>
        </div>

        {/* Floating Badge: Bottom Left */}
        <div className="absolute -bottom-2 left-1 sm:left-8 z-30 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white border border-[var(--border)] px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-lg">
          <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
            <Code2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
          <span className="text-[11px] sm:text-xs font-semibold text-[var(--navy)] whitespace-nowrap">
            Web Development
          </span>
          <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
        </div>
      </div>
    </div>
  );
}
