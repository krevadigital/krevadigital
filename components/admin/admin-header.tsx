"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { AdminAvatar } from "@/components/admin/admin-avatar";
import { cn } from "@/lib/utils";
import {
  ADMIN_BROADCAST_CHANNEL,
  type AdminBroadcastMessage,
} from "@/lib/admin-session-constants";
import {
  LayoutDashboard,
  Briefcase,
  Wrench,
  FolderTree,
  Quote,
  Users,
  Inbox,
  FileText,
  Image as ImageIcon,
  Settings,
  BarChart3,
  ChevronDown,
  Menu,
  X,
  ExternalLink,
  MoreHorizontal,
  Shield,
  LogOut,
  ShieldOff,
  UserCog,
  UserCheck,
} from "lucide-react";

interface AdminHeaderProps {
  userEmail?: string;
  userName?: string | null;
  userRole?: string;
  userAvatarUrl?: string | null;
}

const PRIMARY_NAV = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { name: "Projects", href: "/admin/projects", icon: Briefcase },
  { name: "Services", href: "/admin/services", icon: Wrench },
  { name: "Enquiries", href: "/admin/enquiries", icon: Inbox },
  { name: "Blog", href: "/admin/blog", icon: FileText },
];

const MORE_NAV = [
  { name: "Statistics", href: "/admin/statistics", icon: BarChart3 },
  { name: "Categories", href: "/admin/categories", icon: FolderTree },
  { name: "Clients", href: "/admin/clients", icon: Users },
  { name: "Testimonials", href: "/admin/testimonials", icon: Quote },
  { name: "Media", href: "/admin/media", icon: ImageIcon },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

const ALL_NAV = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { name: "Statistics", href: "/admin/statistics", icon: BarChart3 },
  { name: "Projects", href: "/admin/projects", icon: Briefcase },
  { name: "Services", href: "/admin/services", icon: Wrench },
  { name: "Categories", href: "/admin/categories", icon: FolderTree },
  { name: "Testimonials", href: "/admin/testimonials", icon: Quote },
  { name: "Clients", href: "/admin/clients", icon: Users },
  { name: "Enquiries", href: "/admin/enquiries", icon: Inbox },
  { name: "Blog", href: "/admin/blog", icon: FileText },
  { name: "Media", href: "/admin/media", icon: ImageIcon },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminHeader({
  userEmail,
  userName,
  userRole = "ADMIN",
  userAvatarUrl,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const isSuperAdmin = userRole === "SUPER_ADMIN";

  const handleSignOut = async (allDevices = false) => {
    if (signingOut) return;
    setSigningOut(true);

    try {
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
        const msg: AdminBroadcastMessage = {
          type: "SIGNED_OUT",
          reason: "manual",
        };
        channel.postMessage(msg);
        channel.close();
      }
    } catch {
      // Ignore broadcast errors
    }

    await fetch("/api/admin/session/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ reason: "manual", allDevices }),
    }).catch(() => null);

    window.location.replace("/admin/login?reason=signed_out");
  };

  const isRouteActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const isMoreActive = MORE_NAV.some((item) => isRouteActive(item.href));

  // Close menus automatically when route changes
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      setDrawerOpen(false);
      setMoreOpen(false);
      setAccountOpen(false);
    }
  }, [pathname]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close drawer/dropdown on Escape + lock body scroll when drawer open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setMoreOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  return (
    <>
      {/* ─── STICKY TOP ADMIN HEADER (NAVY + BLUE ACCENTS) ───────── */}
      <header className="sticky top-0 z-40 w-full bg-[var(--navy)] text-white border-b border-white/10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Kreva Digital Logo */}
          <div className="flex items-center gap-4 shrink-0">
            <KrevaLogo variant="full" surface="dark" size="sm" href="/admin" />
          </div>

          {/* Center: Desktop Horizontal Nav (1024px+) */}
          <nav
            aria-label="Admin primary navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {PRIMARY_NAV.map((item) => {
              const active = isRouteActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap",
                    active
                      ? "text-white font-semibold bg-white/10"
                      : "text-blue-100/80 hover:text-white hover:bg-white/5"
                  )}
                >
                  {item.name}
                  {active && (
                    <span className="absolute left-3 right-3 -bottom-[11px] h-[2px] bg-[#60A5FA] rounded-full" />
                  )}
                </Link>
              );
            })}

            {isSuperAdmin && (
              <Link
                href="/admin/admins"
                className={cn(
                  "relative px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap",
                  isRouteActive("/admin/admins")
                    ? "text-white font-semibold bg-white/10"
                    : "text-blue-100/80 hover:text-white hover:bg-white/5"
                )}
              >
                Admins
                {isRouteActive("/admin/admins") && (
                  <span className="absolute left-3 right-3 -bottom-[11px] h-[2px] bg-[#60A5FA] rounded-full" />
                )}
              </Link>
            )}

            {/* More Dropdown */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={cn(
                  "relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer",
                  isMoreActive || moreOpen
                    ? "text-white font-semibold bg-white/10"
                    : "text-blue-100/80 hover:text-white hover:bg-white/5"
                )}
              >
                <span>Website Content</span>
                <ChevronDown
                  className={cn(
                    "w-4 h-4 transition-transform duration-150",
                    moreOpen && "rotate-180"
                  )}
                />
                {isMoreActive && (
                  <span className="absolute left-3 right-3 -bottom-[11px] h-[2px] bg-[#60A5FA] rounded-full" />
                )}
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white text-[var(--navy)] border border-[var(--border)] shadow-xl py-1.5 z-50"
                >
                  {MORE_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        className={cn(
                          "flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-[var(--surface)] text-[var(--accent)] font-semibold"
                            : "text-[var(--navy)] hover:bg-[var(--surface-subtle)]"
                        )}
                      >
                        <Icon className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}

                  <div className="my-1 border-t border-[var(--border)]" />

                  <Link
                    href="/"
                    target="_blank"
                    role="menuitem"
                    className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--navy)] hover:bg-[var(--surface-subtle)]"
                  >
                    <span>View Live Website</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Admin Avatar, Identity & Account Menu + Mobile Hamburger */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label="Administrator account menu"
                className="flex items-center gap-2.5 rounded-full sm:rounded-xl p-1 sm:px-2.5 sm:py-1.5 bg-white/10 hover:bg-white/15 ring-1 ring-white/20 transition-colors cursor-pointer"
              >
                <AdminAvatar
                  name={userName}
                  email={userEmail}
                  src={userAvatarUrl}
                  size="sm"
                />
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-xs font-semibold text-white truncate max-w-[140px]">
                    {userName || userEmail || "Administrator"}
                  </span>
                  <span className="text-[10px] font-medium text-blue-200/80 uppercase tracking-wider">
                    {userRole}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    "hidden sm:block w-3.5 h-3.5 text-blue-100 transition-transform",
                    accountOpen && "rotate-180"
                  )}
                />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-xl bg-white text-[var(--navy)] border border-[var(--border)] shadow-xl py-1.5 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center gap-2.5">
                    <AdminAvatar
                      name={userName}
                      email={userEmail}
                      src={userAvatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--navy)] truncate">
                        {userName || "Administrator"}
                      </p>
                      <p className="text-[11px] text-[var(--subtle)] truncate">
                        {userEmail}
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/admin/profile"
                    role="menuitem"
                    className={cn(
                      "flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors",
                      isRouteActive("/admin/profile")
                        ? "bg-[var(--surface)] text-[var(--accent)] font-semibold"
                        : "text-[var(--navy)] hover:bg-[var(--surface-subtle)]"
                    )}
                  >
                    <UserCog className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>Profile &amp; Security</span>
                  </Link>

                  {isSuperAdmin && (
                    <Link
                      href="/admin/admins"
                      role="menuitem"
                      className={cn(
                        "flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors",
                        isRouteActive("/admin/admins")
                          ? "bg-[var(--surface)] text-[var(--accent)] font-semibold"
                          : "text-[var(--navy)] hover:bg-[var(--surface-subtle)]"
                      )}
                    >
                      <UserCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span>Manage Administrators</span>
                    </Link>
                  )}

                  <div className="my-1 border-t border-[var(--border)]" />

                  <button
                    type="button"
                    role="menuitem"
                    disabled={signingOut}
                    onClick={() => void handleSignOut(false)}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[var(--navy)] hover:bg-[var(--surface-subtle)] transition-colors text-left cursor-pointer disabled:opacity-50"
                  >
                    <LogOut className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={signingOut}
                    onClick={() => void handleSignOut(true)}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors text-left cursor-pointer disabled:opacity-50"
                  >
                    <ShieldOff className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Sign out of all devices</span>
                  </button>
                </div>
              )}
            </div>

            {/* Hamburger Trigger (Tablet & Mobile < 1024px) */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              aria-expanded={drawerOpen}
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 active:bg-white/15 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* ─── MOBILE & TABLET FULL-HEIGHT DRAWER ──────────────────── */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
          className="fixed inset-0 z-50 h-dvh w-full bg-[var(--navy)] text-white flex flex-col justify-between overflow-y-auto animate-in fade-in duration-150 lg:hidden"
        >
          {/* Drawer Top */}
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
            <KrevaLogo variant="full" surface="dark" size="sm" href="/admin" />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Navigation Items (48px+ Tap Targets) */}
          <nav aria-label="Admin mobile menu" className="flex-1 px-4 sm:px-6 py-4 space-y-1.5">
            {ALL_NAV.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={cn(
                    "min-h-[48px] px-4 rounded-xl flex items-center gap-3 text-base font-medium transition-colors",
                    active
                      ? "bg-[var(--accent)] text-white font-semibold shadow-sm"
                      : "text-blue-100/85 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}

            {isSuperAdmin && (
              <Link
                href="/admin/admins"
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  "min-h-[48px] px-4 rounded-xl flex items-center gap-3 text-base font-medium transition-colors",
                  isRouteActive("/admin/admins")
                    ? "bg-[var(--accent)] text-white font-semibold shadow-sm"
                    : "text-blue-100/85 hover:bg-white/10 hover:text-white"
                )}
              >
                <UserCheck className="w-5 h-5 shrink-0" />
                <span>Administrators</span>
              </Link>
            )}

            <Link
              href="/admin/profile"
              onClick={() => setDrawerOpen(false)}
              className={cn(
                "min-h-[48px] px-4 rounded-xl flex items-center gap-3 text-base font-medium transition-colors",
                isRouteActive("/admin/profile")
                  ? "bg-[var(--accent)] text-white font-semibold shadow-sm"
                  : "text-blue-100/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <UserCog className="w-5 h-5 shrink-0" />
              <span>Profile &amp; Security</span>
            </Link>
          </nav>

          {/* Drawer Bottom Meta */}
          <div className="px-4 sm:px-6 py-4 border-t border-white/10 space-y-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs text-blue-200/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <AdminAvatar
                  name={userName}
                  email={userEmail}
                  src={userAvatarUrl}
                  size="sm"
                />
                <span className="truncate">{userName || userEmail}</span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-white font-semibold uppercase shrink-0">
                <Shield className="w-3 h-3" />
                {userRole}
              </span>
            </div>

            <Link
              href="/"
              target="_blank"
              onClick={() => setDrawerOpen(false)}
              className="min-h-[48px] px-4 rounded-xl border border-white/20 flex items-center justify-between text-sm font-medium text-white hover:bg-white/10"
            >
              <span>View Public Website</span>
              <ExternalLink className="w-4 h-4" />
            </Link>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut(false)}
                className="min-h-[48px] px-4 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center gap-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut(true)}
                className="min-h-[48px] px-4 rounded-xl bg-red-600/80 hover:bg-red-600 flex items-center justify-center gap-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                <ShieldOff className="w-4 h-4" />
                <span>Sign out all devices</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MOBILE BOTTOM TAB BAR (< 768px) ─────────────────────── */}
      <nav
        aria-label="Mobile quick admin tabs"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[var(--border)] shadow-[0_-4px_20px_-8px_rgba(11,27,77,0.12)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          <Link
            href="/admin"
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
              pathname === "/admin"
                ? "text-[var(--accent)] font-semibold"
                : "text-[var(--muted)]"
            )}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/admin/projects"
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
              pathname.startsWith("/admin/projects")
                ? "text-[var(--accent)] font-semibold"
                : "text-[var(--muted)]"
            )}
          >
            <Briefcase className="w-5 h-5" />
            <span>Projects</span>
          </Link>

          <Link
            href="/admin/enquiries"
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
              pathname.startsWith("/admin/enquiries")
                ? "text-[var(--accent)] font-semibold"
                : "text-[var(--muted)]"
            )}
          >
            <Inbox className="w-5 h-5" />
            <span>Enquiries</span>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer",
              drawerOpen ? "text-[var(--accent)] font-semibold" : "text-[var(--muted)]"
            )}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
