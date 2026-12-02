"use client";

import React, { useState, useRef } from "react";
import { HireRole } from "@prisma/client";
import { submitEnquiry } from "@/actions/enquiries";
import { SITE_CONFIG } from "@/lib/site-config";
import { normalizeHireQueryToLabel } from "@/lib/service-icons";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Check,
  Loader2,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";

export interface EnquiryFormServiceOption {
  id: string;
  title: string;
  slug: string;
  shortDescription?: string;
  icon?: string | null;
  hireRole?: HireRole | null;
  hireLabel?: string | null;
}

interface QuoteFormProps {
  services?: EnquiryFormServiceOption[];
  initialService?: string;
  initialHire?: string;
}

export function QuoteForm({
  services = SITE_CONFIG.services,
  initialService,
  initialHire,
}: QuoteFormProps) {
  const matchedInitial = initialService
    ? services.find(
        (s) =>
          s.slug.toLowerCase() === initialService.toLowerCase() ||
          s.title.toLowerCase() === initialService.toLowerCase()
      )
    : undefined;

  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successReference, setSuccessReference] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceType, setServiceType] = useState(
    matchedInitial?.title ||
      (initialService?.toLowerCase() === "other" ? "Other" : services[0]?.title || "")
  );
  const [hireType, setHireType] = useState<string | null>(() => {
    const fromQuery = normalizeHireQueryToLabel(initialHire);
    if (fromQuery) return fromQuery;
    if (matchedInitial?.hireRole === HireRole.DEVELOPER) return "Developer";
    if (matchedInitial?.hireRole === HireRole.DESIGNER) return "Designer";
    return null;
  });
  const [description, setDescription] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");

  const handleServiceChange = (value: string) => {
    setServiceType(value);
    const matched = services.find((s) => s.title === value);
    if (hireType !== null && matched) {
      if (matched.hireRole === HireRole.DEVELOPER) setHireType("Developer");
      else if (matched.hireRole === HireRole.DESIGNER) setHireType("Designer");
      else if (matched.hireRole === HireRole.NONE) setHireType(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg("Please enter a valid phone number.");
      return;
    }
    if (!serviceType.trim()) {
      setErrorMsg("Please select the service you need.");
      return;
    }
    if (description.trim().length < 10) {
      setErrorMsg(
        "Please provide at least 10 characters in your project description."
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const res = await submitEnquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        serviceType: serviceType.trim(),
        hireType,
        description: description.trim(),
        website_hp: websiteHp,
      });

      if (res.success && res.referenceNumber) {
        setSuccessReference(res.referenceNumber);
      } else {
        setErrorMsg(
          res.error || "Unable to submit your enquiry. Please try again."
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to submit enquiry. Please try again."
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (successReference) {
    return (
      <div className="p-6 sm:p-10 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] shadow-sm text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
          <Check className="w-7 h-7" />
        </div>

        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] block">
          Enquiry Submitted
        </span>

        <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
          Thank you, {name}.
        </h2>

        <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed max-w-lg mx-auto">
          Your request for <strong>{serviceType}</strong> has been received and a
          confirmation email has been sent to <strong>{email}</strong>.
        </p>

        <div className="p-4 rounded-lg bg-white border border-[var(--border)] inline-block">
          <span className="text-xs text-[var(--subtle)] block uppercase tracking-wider mb-1">
            Reference Number
          </span>
          <span className="text-base font-bold font-mono text-[var(--navy)]">
            {successReference}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[var(--muted)] max-w-md mx-auto">
          Our team at {SITE_CONFIG.name} will review your requirements and get
          back to you within one business day.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl p-5 sm:p-7 lg:p-8 shadow-sm space-y-5"
    >
      <div className="pb-3 border-b border-[var(--border)]">
        <h2 className="text-fluid-h3 font-bold text-[var(--navy)]">
          Request a Quote
        </h2>
        <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
          Fill in your details below and we will respond within one business day.
        </p>
      </div>

      {hireType && (
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--navy)] text-white text-xs font-semibold">
          <UserCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
          <span>Hiring: {hireType}</span>
          <button
            type="button"
            onClick={() => setHireType(null)}
            aria-label="Clear hiring focus"
            className="ml-1 rounded-full p-0.5 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* Honeypot anti-spam trap */}
      <input
        type="text"
        name="website_hp"
        value={websiteHp}
        onChange={(e) => setWebsiteHp(e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="quote-name"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--navy)] mb-1.5"
          >
            Full Name *
          </label>
          <input
            id="quote-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="quote-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--navy)] mb-1.5"
          >
            Email Address *
          </label>
          <input
            id="quote-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="quote-phone"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--navy)] mb-1.5"
          >
            Phone Number *
          </label>
          <input
            id="quote-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 555 234 8910"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="quote-service"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--navy)] mb-1.5"
          >
            Service Required *
          </label>
          <select
            id="quote-service"
            required
            value={serviceType}
            onChange={(e) => handleServiceChange(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
          >
            {services.map((srv) => (
              <option key={srv.id} value={srv.title}>
                {srv.title}
              </option>
            ))}
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="quote-description"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--navy)] mb-1.5"
        >
          Project Description / Message *
        </label>
        <textarea
          id="quote-description"
          rows={5}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tell us about your brand, project goals, key features, or any deadlines..."
          className="w-full p-3.5 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none leading-relaxed"
        />
      </div>

      <div className="p-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2.5 text-xs text-[var(--navy)]">
        <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
        <span>Your contact details and project brief remain strictly confidential.</span>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting}
        className="w-full sm:w-auto min-w-[210px] min-h-[48px] flex items-center justify-center gap-2"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Submitting...</span>
          </>
        ) : (
          <>
            <span>Submit Enquiry</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </Button>
    </form>
  );
}
