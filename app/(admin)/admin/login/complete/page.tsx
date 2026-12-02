import React from "react";
import { AdminLoginCompleteClient } from "@/components/admin/admin-login-complete-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Securing Admin Session",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginCompletePage() {
  return <AdminLoginCompleteClient />;
}
