import React from "react";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { STUDIO_TEAM } from "@/lib/fallback-data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Card } from "@/components/ui/card";
import { Users, Briefcase } from "lucide-react";
import {
  ClientsManagerClient,
  AdminClientRow,
} from "./clients-manager-client";

export const dynamic = "force-dynamic";

interface TeamRow {
  id: string;
  name: string;
  role: string;
  bio?: string | null;
  photoUrl?: string | null;
}

export default async function AdminClientsPage() {
  let clients: AdminClientRow[] = [];
  let team: TeamRow[] = [];

  try {
    clients = await prisma.client.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    team = await prisma.teamMember.findMany({ orderBy: { sortOrder: "asc" } });
  } catch {}

  if (team.length === 0) {
    team = STUDIO_TEAM.map((m, idx) => ({
      id: `t-${idx + 1}`,
      name: m.name,
      role: m.role,
      bio: m.bio,
      photoUrl: m.photoUrl,
    }));
  }

  return (
    <div className="space-y-10">
      <AdminPageHeader
        badge="People & Clients"
        title="Clients & Team"
        description="Manage client partner logos for the marquee and review team leadership profiles."
      />

      {/* Interactive Clients Manager */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--navy)] flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-[var(--accent)]" />
          <span>Client Partners Marquee</span>
        </h2>

        <ClientsManagerClient initialClients={clients} />
      </section>

      {/* Team Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--navy)] flex items-center gap-2">
          <Users className="w-5 h-5 text-[var(--accent)]" />
          <span>Team Leadership</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {team.map((member) => (
            <Card key={member.id} className="overflow-hidden flex flex-col">
              <div className="relative aspect-[4/3] w-full bg-[var(--surface)] overflow-hidden">
                {member.photoUrl ? (
                  <Image
                    src={member.photoUrl}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[var(--subtle)] text-xs">
                    No photo
                  </div>
                )}
              </div>

              <div className="p-4 flex-1">
                <h3 className="font-bold text-base text-[var(--navy)]">
                  {member.name}
                </h3>
                <div className="text-xs font-semibold text-[var(--accent)] mt-0.5">
                  {member.role}
                </div>
                {member.bio && (
                  <p className="text-xs text-[var(--muted)] mt-2 leading-relaxed">
                    {member.bio}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
