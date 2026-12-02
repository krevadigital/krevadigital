"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LayoutDashboard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminAccessDeniedActions({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await fetch("/api/admin/session/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ reason: "manual" }),
    }).catch(() => null);
    window.location.replace("/admin/login?reason=signed_out");
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      {isAuthenticated ? (
        <>
          <Link href="/admin" className="w-full sm:w-auto">
            <Button
              variant="primary"
              size="default"
              className="w-full sm:w-auto flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Return to Dashboard</span>
            </Button>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={signingOut}
            onClick={handleSignOut}
            className="w-full sm:w-auto flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
          </Button>
        </>
      ) : (
        <>
          <Link href="/admin/login" className="w-full sm:w-auto">
            <Button variant="primary" size="default" className="w-full sm:w-auto">
              Sign In
            </Button>
          </Link>
          <Link href="/" className="w-full sm:w-auto">
            <Button variant="outline" size="default" className="w-full sm:w-auto">
              Return Home
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}
