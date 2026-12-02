"use client";

import React, { useState } from "react";
import {
  updateEnquiryStatus,
  addEnquiryNote,
  deleteEnquiry,
} from "@/actions/enquiries";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet } from "@/components/ui/sheet";
import { EnquiryStatus } from "@prisma/client";
import {
  Download,
  Search,
  Trash2,
  ExternalLink,
  Plus,
  Inbox,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

export interface AdminEnquiryNote {
  id: string;
  authorEmail: string;
  note: string;
  createdAt: string | Date;
}

export interface AdminEnquiryRow {
  id: string;
  referenceNumber: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  serviceType: string;
  hireType?: string | null;
  budgetRange: string;
  timeline: string;
  description: string;
  attachmentUrl?: string | null;
  status: EnquiryStatus;
  createdAt: string | Date;
  notes?: AdminEnquiryNote[];
}

export function EnquiriesTableClient({
  initialEnquiries,
}: {
  initialEnquiries: AdminEnquiryRow[];
}) {
  const [enquiries, setEnquiries] = useState<AdminEnquiryRow[]>(initialEnquiries);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [hireFilter, setHireFilter] = useState<string>("ALL");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [activeEnquiry, setActiveEnquiry] = useState<AdminEnquiryRow | null>(null);
  const [newNote, setNewNote] = useState("");
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const filtered = enquiries.filter((e) => {
    const q = query.toLowerCase();
    const matchesQuery =
      e.referenceNumber.toLowerCase().includes(q) ||
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      (e.company && e.company.toLowerCase().includes(q)) ||
      e.serviceType.toLowerCase().includes(q) ||
      (e.hireType && e.hireType.toLowerCase().includes(q));

    const matchesStatus = statusFilter === "ALL" || e.status === statusFilter;
    const hireVal = (e.hireType || "").toLowerCase();
    const matchesHire =
      hireFilter === "ALL" ||
      (hireFilter === "GENERAL" && !hireVal) ||
      (hireFilter === "DESIGNER" && hireVal.includes("designer")) ||
      (hireFilter === "DEVELOPER" && hireVal.includes("developer")) ||
      (hireFilter === "OTHER" &&
        Boolean(hireVal) &&
        !hireVal.includes("designer") &&
        !hireVal.includes("developer"));

    return matchesQuery && matchesStatus && matchesHire;
  });

  const handleStatusChange = async (id: string, newStatus: EnquiryStatus) => {
    try {
      await updateEnquiryStatus(id, newStatus);
      setEnquiries(
        enquiries.map((e) => (e.id === id ? { ...e, status: newStatus } : e))
      );
      if (activeEnquiry?.id === id) {
        setActiveEnquiry({ ...activeEnquiry, status: newStatus });
      }
      setNotification(`Status updated to ${newStatus}`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !activeEnquiry) return;

    setIsSubmittingNote(true);
    try {
      const res = await addEnquiryNote(activeEnquiry.id, newNote);
      if (res?.success && res.note) {
        const updatedNotes = [res.note, ...(activeEnquiry.notes || [])];
        setActiveEnquiry({ ...activeEnquiry, notes: updatedNotes });
        setEnquiries(
          enquiries.map((enq) =>
            enq.id === activeEnquiry.id ? { ...enq, notes: updatedNotes } : enq
          )
        );
        setNewNote("");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to add note");
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleDelete = async (id: string, refNum: string) => {
    if (!confirm(`Permanently delete enquiry ${refNum}?`)) return;

    try {
      await deleteEnquiry(id);
      setEnquiries(enquiries.filter((e) => e.id !== id));
      if (activeEnquiry?.id === id) setActiveEnquiry(null);
      setNotification(`Enquiry ${refNum} deleted.`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete enquiry");
    }
  };

  const exportCSV = () => {
    const headers = [
      "Reference",
      "Date",
      "Name",
      "Email",
      "Phone",
      "Company",
      "Service",
      "Hire Focus",
      "Budget",
      "Timeline",
      "Status",
    ];

    const rows = filtered.map((e) => [
      e.referenceNumber,
      new Date(e.createdAt).toISOString().split("T")[0],
      `"${e.name.replace(/"/g, '""')}"`,
      e.email,
      e.phone || "",
      `"${(e.company || "").replace(/"/g, '""')}"`,
      `"${e.serviceType.replace(/"/g, '""')}"`,
      `"${(e.hireType || "General").replace(/"/g, '""')}"`,
      `"${e.budgetRange.replace(/"/g, '""')}"`,
      `"${e.timeline.replace(/"/g, '""')}"`,
      e.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `kreva-enquiries-${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {notification && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Search, Filter Sheet Trigger & CSV Bar */}
      <Card className="p-3.5 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, client, email..."
              className="pl-9"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => setFilterSheetOpen(true)}
            className="md:hidden gap-1.5 shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </Button>
        </div>

        <div className="hidden md:flex items-center gap-3">
          <select
            value={hireFilter}
            onChange={(e) => setHireFilter(e.target.value)}
            aria-label="Filter by hire intent"
            className="min-h-[40px] px-3 rounded-lg bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)]"
          >
            <option value="ALL">All Hire Types</option>
            <option value="DESIGNER">Hire Designer</option>
            <option value="DEVELOPER">Hire Developer</option>
            <option value="OTHER">Custom Hire</option>
            <option value="GENERAL">General Quote</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="min-h-[40px] px-3 rounded-lg bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)]"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="QUOTED">Quoted</option>
            <option value="WON">Won</option>
            <option value="LOST">Lost</option>
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportCSV}
            className="gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </Button>
        </div>
      </Card>

      {/* Mobile Filters Bottom Sheet */}
      <Sheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        title="Filter & Export Enquiries"
        side="bottom"
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block">
              Lead Status
            </span>
            <div className="grid grid-cols-2 gap-2">
              {["ALL", "NEW", "CONTACTED", "QUOTED", "WON", "LOST"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setFilterSheetOpen(false);
                  }}
                  className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold border ${
                    statusFilter === st
                      ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                      : "bg-white text-[var(--navy)] border-[var(--border)]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block">
              Hire Type
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: "ALL", label: "All Types" },
                { val: "DESIGNER", label: "Designer" },
                { val: "DEVELOPER", label: "Developer" },
                { val: "GENERAL", label: "General" },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setHireFilter(opt.val);
                    setFilterSheetOpen(false);
                  }}
                  className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold border ${
                    hireFilter === opt.val
                      ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                      : "bg-white text-[var(--navy)] border-[var(--border)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="primary"
              size="default"
              onClick={() => {
                exportCSV();
                setFilterSheetOpen(false);
              }}
              className="w-full gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Filtered CSV</span>
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <Inbox className="w-8 h-8 text-[var(--subtle)] mx-auto mb-2 opacity-60" />
          <span className="text-sm font-semibold text-[var(--navy)] block">
            No Enquiries Found
          </span>
        </Card>
      ) : (
        <>
          {/* Desktop Table (>= 768px) */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--subtle)] text-xs uppercase tracking-wider bg-[var(--surface-subtle)]">
                    <th className="p-4 font-semibold">Ref</th>
                    <th className="p-4 font-semibold">Client</th>
                    <th className="p-4 font-semibold">Service</th>
                    <th className="p-4 font-semibold">Hire Type</th>
                    <th className="p-4 font-semibold">Budget</th>
                    <th className="p-4 font-semibold">Timeline</th>
                    <th className="p-4 font-semibold">Status</th>
                    <th className="p-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filtered.map((enq) => {
                    const dateStr = new Date(enq.createdAt).toLocaleDateString(
                      "en-US",
                      { day: "numeric", month: "short" }
                    );

                    return (
                      <tr
                        key={enq.id}
                        className="hover:bg-[var(--surface-subtle)]/70 cursor-pointer transition-colors"
                        onClick={() => setActiveEnquiry(enq)}
                      >
                        <td className="p-4 font-mono text-xs font-semibold text-[var(--navy)]">
                          {enq.referenceNumber}
                          <span className="block text-[11px] text-[var(--subtle)] font-sans font-normal">
                            {dateStr}
                          </span>
                        </td>

                        <td className="p-4">
                          <span className="font-semibold text-[var(--navy)] block">
                            {enq.name}
                          </span>
                          <span className="text-xs text-[var(--muted)] block">
                            {enq.company ? `${enq.company} • ` : ""}
                            {enq.email}
                          </span>
                        </td>

                        <td className="p-4 text-[var(--accent)] font-medium">
                          {enq.serviceType}
                        </td>

                        <td className="p-4">
                          {enq.hireType ? (
                            <Badge variant="default">{enq.hireType}</Badge>
                          ) : (
                            <span className="text-xs text-[var(--subtle)]">
                              General
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-[var(--navy)] font-medium">
                          {enq.budgetRange}
                        </td>
                        <td className="p-4 text-[var(--muted)]">{enq.timeline}</td>

                        <td className="p-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={enq.status}
                            onChange={(e) =>
                              handleStatusChange(
                                enq.id,
                                e.target.value as EnquiryStatus
                              )
                            }
                            aria-label={`Change status for ${enq.name}`}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] bg-white text-[var(--navy)]"
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="QUOTED">QUOTED</option>
                            <option value="WON">WON</option>
                            <option value="LOST">LOST</option>
                          </select>
                        </td>

                        <td
                          className="p-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(enq.id, enq.referenceNumber)
                            }
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Delete enquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Stacked Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {filtered.map((enq) => {
              const dateStr = new Date(enq.createdAt).toLocaleDateString(
                "en-US",
                { day: "numeric", month: "short" }
              );

              return (
                <Card
                  key={enq.id}
                  className="p-4 space-y-3 cursor-pointer"
                  onClick={() => setActiveEnquiry(enq)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                      {enq.referenceNumber} &bull; {dateStr}
                    </span>
                    <Badge variant={enq.status === "WON" ? "success" : "secondary"}>
                      {enq.status}
                    </Badge>
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-[var(--navy)]">
                      {enq.name}
                    </h3>
                    <p className="text-xs text-[var(--muted)] truncate">
                      {enq.company ? `${enq.company} • ` : ""}
                      {enq.email}
                    </p>
                  </div>

                  <div className="text-xs text-[var(--navy)] font-medium flex flex-wrap items-center gap-2">
                    <span>
                      {enq.serviceType} &bull; {enq.budgetRange}
                    </span>
                    {enq.hireType && (
                      <Badge variant="default">Hiring: {enq.hireType}</Badge>
                    )}
                  </div>

                  <div
                    className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      value={enq.status}
                      onChange={(e) =>
                        handleStatusChange(enq.id, e.target.value as EnquiryStatus)
                      }
                      aria-label={`Change status for ${enq.name}`}
                      className="min-h-[44px] flex-1 px-3 rounded-lg border border-[var(--border)] bg-white text-sm font-semibold text-[var(--navy)]"
                    >
                      <option value="NEW">NEW</option>
                      <option value="CONTACTED">CONTACTED</option>
                      <option value="QUOTED">QUOTED</option>
                      <option value="WON">WON</option>
                      <option value="LOST">LOST</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleDelete(enq.id, enq.referenceNumber)}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 bg-red-50/50"
                      aria-label="Delete enquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Enquiry Detail Sheet */}
      <Sheet
        open={Boolean(activeEnquiry)}
        onOpenChange={(open) => !open && setActiveEnquiry(null)}
        title={activeEnquiry?.name || "Enquiry Details"}
        description={activeEnquiry?.referenceNumber}
        side="right"
      >
        {activeEnquiry && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs">
              <div>
                <span className="text-[var(--subtle)] block uppercase font-semibold mb-1">
                  Email
                </span>
                <a
                  href={`mailto:${activeEnquiry.email}`}
                  className="text-[var(--accent)] underline font-semibold break-all"
                >
                  {activeEnquiry.email}
                </a>
              </div>

              <div>
                <span className="text-[var(--subtle)] block uppercase font-semibold mb-1">
                  Phone
                </span>
                <span className="text-[var(--navy)]">
                  {activeEnquiry.phone || "Not provided"}
                </span>
              </div>

              <div>
                <span className="text-[var(--subtle)] block uppercase font-semibold mb-1">
                  Company
                </span>
                <span className="text-[var(--navy)]">
                  {activeEnquiry.company || "Not provided"}
                </span>
              </div>

              <div>
                <span className="text-[var(--subtle)] block uppercase font-semibold mb-1">
                  Submitted
                </span>
                <span className="text-[var(--navy)]">
                  {new Date(activeEnquiry.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div>
                <span className="text-[var(--subtle)] block uppercase font-semibold mb-1">
                  Service
                </span>
                <span className="text-[var(--accent)] font-semibold block">
                  {activeEnquiry.serviceType}
                </span>
                {activeEnquiry.hireType && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[var(--surface)] text-[var(--navy)] font-semibold">
                    Hiring: {activeEnquiry.hireType}
                  </span>
                )}
              </div>

              <div>
                <span className="text-[var(--subtle)] block uppercase font-semibold mb-1">
                  Budget &amp; Timeline
                </span>
                <span className="text-[var(--navy)]">
                  {activeEnquiry.budgetRange} ({activeEnquiry.timeline})
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)] block">
                Project Brief
              </span>
              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-sm text-[var(--navy)] leading-relaxed whitespace-pre-wrap">
                {activeEnquiry.description}
              </div>
            </div>

            {activeEnquiry.attachmentUrl && (
              <div className="p-3.5 rounded-xl bg-white border border-[var(--border)] flex items-center justify-between text-xs">
                <span className="text-[var(--muted)]">Attachment:</span>
                <a
                  href={activeEnquiry.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent)] underline inline-flex items-center gap-1 font-semibold"
                >
                  <span>Open Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="space-y-4 pt-4 border-t border-[var(--border)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)] block">
                Internal Notes
              </span>

              <form onSubmit={handleAddNote} className="space-y-3">
                <Textarea
                  rows={3}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add note about quotation, call, or timeline..."
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmittingNote || !newNote.trim()}
                  className="w-full sm:w-auto gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Note</span>
                </Button>
              </form>

              {activeEnquiry.notes && activeEnquiry.notes.length > 0 ? (
                <div className="space-y-2.5 pt-2">
                  {activeEnquiry.notes.map((note) => (
                    <div
                      key={note.id}
                      className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--subtle)]">
                        <span className="truncate">{note.authorEmail}</span>
                        <span className="shrink-0">
                          {new Date(note.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--navy)] leading-relaxed">
                        {note.note}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-[var(--subtle)] block pt-1">
                  No notes recorded yet.
                </span>
              )}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
