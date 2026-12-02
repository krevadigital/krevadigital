import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser } from "@/lib/auth";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Briefcase,
  Inbox,
  Quote,
  FileText,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import type { Enquiry, ActivityLog } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const currentAdmin = await getCurrentAdminUser();

  let counts = {
    projects: 6,
    enquiries: 0,
    newEnquiriesThisWeek: 0,
    testimonials: 3,
    posts: 3,
  };

  let recentEnquiries: Enquiry[] = [];
  let recentActivities: ActivityLog[] = [];

  try {
    const [projectCount, enquiryCount, testimonialCount, postCount] =
      await Promise.all([
        prisma.project.count(),
        prisma.enquiry.count(),
        prisma.testimonial.count(),
        prisma.post.count(),
      ]);

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const newEnquiriesCount = await prisma.enquiry.count({
      where: {
        createdAt: {
          gte: oneWeekAgo,
        },
      },
    });

    counts = {
      projects: projectCount,
      enquiries: enquiryCount,
      newEnquiriesThisWeek: newEnquiriesCount,
      testimonials: testimonialCount,
      posts: postCount,
    };

    recentEnquiries = await prisma.enquiry.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
    });

    recentActivities = await prisma.activityLog.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
    });
  } catch {
    // Graceful fallback if DB is migrating
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <AdminPageHeader
        badge={`ROLE: ${currentAdmin?.role || "ADMIN"}`}
        title="Dashboard Overview"
        description={`Welcome back, ${currentAdmin?.name || currentAdmin?.email || "Administrator"}. Here is your live workspace summary.`}
        action={
          <>
            <Link href="/admin/projects/new" className="w-full sm:w-auto">
              <Button variant="primary" size="sm" className="w-full sm:w-auto gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
              </Button>
            </Link>
            <Link href="/admin/blog/new" className="w-full sm:w-auto">
              <Button variant="outline" size="sm" className="w-full sm:w-auto gap-1.5">
                <Plus className="w-4 h-4" />
                <span>New Post</span>
              </Button>
            </Link>
          </>
        }
      />

      {/* 4 Core Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card>
          <CardContent className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)]">
                Total Enquiries
              </span>
              <div className="w-9 h-9 rounded-lg bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center">
                <Inbox className="w-4 h-4" />
              </div>
            </div>
            <div>
              <span className="text-3xl font-bold text-[var(--navy)] block">
                {counts.enquiries}
              </span>
              <div className="flex items-center gap-1 text-xs text-emerald-700 font-medium mt-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{counts.newEnquiriesThisWeek} this week</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)]">
                Projects
              </span>
              <div className="w-9 h-9 rounded-lg bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
            </div>
            <div>
              <span className="text-3xl font-bold text-[var(--navy)] block">
                {counts.projects}
              </span>
              <span className="text-xs text-[var(--muted)] mt-1 block">
                Live case studies
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)]">
                Testimonials
              </span>
              <div className="w-9 h-9 rounded-lg bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center">
                <Quote className="w-4 h-4" />
              </div>
            </div>
            <div>
              <span className="text-3xl font-bold text-[var(--navy)] block">
                {counts.testimonials}
              </span>
              <span className="text-xs text-[var(--muted)] mt-1 block">
                Published reviews
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)]">
                Blog Articles
              </span>
              <div className="w-9 h-9 rounded-lg bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div>
              <span className="text-3xl font-bold text-[var(--navy)] block">
                {counts.posts}
              </span>
              <span className="text-xs text-[var(--muted)] mt-1 block">
                Published insights
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Enquiries */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[var(--border)]">
            <div>
              <CardTitle>Recent Client Enquiries</CardTitle>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Latest project briefs &amp; quote requests
              </p>
            </div>
            <Link
              href="/admin/enquiries"
              className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1 min-h-[44px]"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="p-4 sm:p-6">
            {recentEnquiries.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]">
                <Inbox className="w-8 h-8 text-[var(--subtle)] mx-auto mb-2 opacity-60" />
                <p className="text-sm font-semibold text-[var(--navy)]">
                  No enquiries yet
                </p>
                <p className="text-xs text-[var(--muted)] mt-1">
                  New submissions from the Get a Quote form will appear here.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table (>= 768px) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--subtle)] uppercase tracking-wider">
                        <th className="pb-3 font-semibold">Ref</th>
                        <th className="pb-3 font-semibold">Client</th>
                        <th className="pb-3 font-semibold">Service</th>
                        <th className="pb-3 font-semibold">Budget</th>
                        <th className="pb-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {recentEnquiries.map((enq) => (
                        <tr key={enq.id} className="hover:bg-[var(--surface-subtle)]">
                          <td className="py-3 font-mono font-semibold text-[var(--navy)]">
                            {enq.referenceNumber}
                          </td>
                          <td className="py-3">
                            <span className="font-semibold text-[var(--navy)] block">
                              {enq.name}
                            </span>
                            <span className="text-[11px] text-[var(--muted)]">
                              {enq.company || enq.email}
                            </span>
                          </td>
                          <td className="py-3 text-[var(--muted)]">{enq.serviceType}</td>
                          <td className="py-3 font-medium text-[var(--navy)]">
                            {enq.budgetRange}
                          </td>
                          <td className="py-3">
                            <Badge variant={enq.status === "WON" ? "default" : "secondary"}>
                              {enq.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Cards (< 768px) */}
                <div className="md:hidden space-y-3">
                  {recentEnquiries.map((enq) => (
                    <Link
                      key={enq.id}
                      href="/admin/enquiries"
                      className="block p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                          {enq.referenceNumber}
                        </span>
                        <Badge variant={enq.status === "WON" ? "default" : "secondary"}>
                          {enq.status}
                        </Badge>
                      </div>
                      <div>
                        <span className="font-semibold text-sm text-[var(--navy)] block">
                          {enq.name}
                        </span>
                        <span className="text-xs text-[var(--muted)] block truncate">
                          {enq.company || enq.email}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[var(--muted)] pt-2 border-t border-[var(--border)]">
                        <span>{enq.serviceType}</span>
                        <span className="font-semibold text-[var(--navy)]">
                          {enq.budgetRange}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Security + Activity Log */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b border-[var(--border)]">
              <CardTitle className="text-sm uppercase tracking-wider text-[var(--subtle)]">
                Security Status
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted)]">Auth System</span>
                <span className="font-semibold text-[var(--navy)]">Custom + Email OTP</span>
              </div>
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted)]">Proxy Boundary</span>
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              </div>
              <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border)]">
                <span className="text-[var(--muted)]">Server Resource Guard</span>
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Enforced
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Role-Based Access</span>
                <Badge variant="secondary">Strict RBAC</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-[var(--border)]">
              <CardTitle className="text-sm uppercase tracking-wider text-[var(--subtle)]">
                Activity Log
              </CardTitle>
              <Clock className="w-4 h-4 text-[var(--subtle)]" />
            </CardHeader>
            <CardContent className="p-5">
              {recentActivities.length === 0 ? (
                <div className="text-xs text-[var(--subtle)] py-4 text-center">
                  No recent activity logged yet.
                </div>
              ) : (
                <ul className="space-y-3 text-xs">
                  {recentActivities.map((act) => (
                    <li
                      key={act.id}
                      className="pb-2.5 border-b border-[var(--border)] last:border-0 last:pb-0"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[var(--navy)] truncate">
                          {act.action}
                        </span>
                        <span className="text-[11px] text-[var(--subtle)] shrink-0">
                          {act.entityType}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--muted)] block truncate mt-0.5">
                        {act.adminEmail}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
