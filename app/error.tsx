"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Runtime exception captured:", error);
  }, [error]);

  return (
    <div className="min-h-[80dvh] flex items-center justify-center section-pad px-4 sm:px-6 kreva-surface-grid">
      <div className="max-w-xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-700 bg-red-50 px-4 py-1.5 rounded-full border border-red-200">
          <AlertTriangle className="w-4 h-4" />
          <span>Unexpected Error</span>
        </div>

        <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
          Something went wrong.
        </h1>

        <p className="text-base text-[var(--muted)] leading-relaxed">
          We encountered a temporary issue while rendering this page. Please try
          reloading or return to the homepage.
        </p>

        {error?.digest && (
          <p className="font-mono text-xs text-[var(--subtle)] bg-[var(--surface)] px-3 py-1.5 rounded-md border border-[var(--border)] inline-block">
            Reference: {error.digest}
          </p>
        )}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            variant="primary"
            size="default"
            onClick={() => reset()}
            className="w-full sm:w-auto gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </Button>

          <Link href="/" className="w-full sm:w-auto">
            <Button variant="outline" size="default" className="w-full sm:w-auto gap-2">
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
