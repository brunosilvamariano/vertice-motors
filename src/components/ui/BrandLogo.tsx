"use client";
import { useSite } from "@/features/companies/SiteProvider";
export function BrandLogo() {
  const site = useSite();
  if (
    site.slug !== "vertice-motors" ||
    site.name !== "Vértice Motors" ||
    site.logoUrl !== "/logo.svg"
  )
    return site.logoUrl ? (
      <img
        src={site.logoUrl}
        alt={site.name}
        width={190}
        height={44}
        style={{ objectFit: "contain", objectPosition: "left" }}
        referrerPolicy="no-referrer"
      />
    ) : (
      <span
        style={{
          fontFamily: "var(--font-body)",
          fontWeight: 700,
          fontSize: 22,
          color: "var(--text)",
          display: "inline-block",
          maxWidth: 190,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          verticalAlign: "middle",
        }}
        title={site.name}
      >
        {site.name}
      </span>
    );
  return (
    <svg
      width="190"
      height="44"
      viewBox="0 0 270 62"
      fill="none"
      role="img"
      aria-label="Vértice Motors"
    >
      <path d="M4 8h14l17 32L52 8h14L39 56h-8L4 8Z" fill="var(--accent)" />
      <path d="m31 8 8 15 8-15H31Z" fill="var(--accent)" />
      <text
        x="80"
        y="34"
        fill="currentColor"
        fontFamily="Arial,sans-serif"
        fontSize="29"
        fontWeight="700"
        letterSpacing="2"
      >
        VÉRTICE
      </text>
      <text
        x="82"
        y="53"
        fill="var(--muted)"
        fontFamily="Arial,sans-serif"
        fontSize="10"
        letterSpacing="7"
      >
        MOTORS
      </text>
    </svg>
  );
}
