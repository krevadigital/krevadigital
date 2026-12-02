import React from "react";
import Image from "next/image";
import type { ClientItemDTO } from "@/lib/data";
import { SectionHeader } from "@/components/site/section-header";

interface ClientsMarqueeProps {
  clients: ClientItemDTO[];
}

function buildRepeatedClients(clients: ClientItemDTO[]) {
  if (clients.length === 0) return [];
  const items: Array<{ client: ClientItemDTO; isFiller: boolean }> = [];
  while (items.length < 6) {
    const isFiller = items.length >= clients.length;
    for (const c of clients) {
      items.push({ client: c, isFiller });
    }
  }
  return items;
}

export function ClientsMarquee({ clients }: ClientsMarqueeProps) {
  if (!clients || clients.length === 0) {
    return null;
  }

  const baseTrack = buildRepeatedClients(clients);

  const renderClientCard = (
    entry: { client: ClientItemDTO; isFiller: boolean },
    index: number,
    isClone: boolean
  ) => {
    const { client, isFiller } = entry;
    const decorative = isClone || isFiller;
    const altText = client.logoAlt || `${client.name} logo`;

    const cardBody = (
      <div className="kreva-marquee-item group w-40 sm:w-52 shrink-0 rounded-xl bg-white border border-[var(--border)] hover:border-[var(--accent)] px-4 sm:px-5 py-3.5 sm:py-4 flex flex-col items-center justify-center text-center gap-2 transition-all duration-200 hover:shadow-sm">
        <div className="relative h-8 sm:h-10 w-28 sm:w-36 flex items-center justify-center">
          <Image
            src={client.logoUrl}
            alt={decorative ? "" : altText}
            fill
            sizes="144px"
            loading="eager"
            className="object-contain grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 group-focus-within:grayscale-0 group-focus-within:opacity-100 transition-all duration-200"
          />
        </div>
        <span className="text-xs font-semibold text-[var(--navy)] tracking-tight line-clamp-1">
          {client.name}
        </span>
      </div>
    );

    if (client.websiteUrl) {
      return (
        <a
          key={`${isClone ? "clone" : "base"}-${client.id}-${index}`}
          href={client.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={decorative ? -1 : undefined}
          aria-hidden={decorative ? "true" : undefined}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
        >
          {cardBody}
        </a>
      );
    }

    return (
      <div
        key={`${isClone ? "clone" : "base"}-${client.id}-${index}`}
        aria-hidden={decorative ? "true" : undefined}
        tabIndex={decorative ? -1 : 0}
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
      >
        {cardBody}
      </div>
    );
  };

  return (
    <section className="section-pad border-b border-[var(--border)] bg-[var(--surface-subtle)] overflow-hidden">
      <div className="container-kreva mb-10">
        <SectionHeader
          title="Trusted by growing businesses."
          description="Partnering with ambitious founders and established organizations across industries."
        />
      </div>

      <div
        className="kreva-marquee-viewport kreva-marquee-mask"
        aria-label="Client partners"
      >
        <div
          className="kreva-marquee-track"
          style={
            {
              "--marquee-duration": "34s",
              "--marquee-duration-mobile": "48s",
            } as React.CSSProperties
          }
        >
          <div className="kreva-marquee-group">
            {baseTrack.map((entry, idx) => renderClientCard(entry, idx, false))}
          </div>
          <div className="kreva-marquee-group kreva-marquee-clone" aria-hidden="true">
            {baseTrack.map((entry, idx) => renderClientCard(entry, idx, true))}
          </div>
        </div>
      </div>
    </section>
  );
}
