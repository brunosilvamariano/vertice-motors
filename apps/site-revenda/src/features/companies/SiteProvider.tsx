"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { PublicCompany } from "@clarideias/compartilhado/company";
const SiteContext = createContext<PublicCompany | null>(null);
export function SiteProvider({
  site,
  children,
}: {
  site: PublicCompany;
  children: ReactNode;
}) {
  function theme(color: string) {
    const rgb = [1, 3, 5]
      .map((offset) => parseInt(color.slice(offset, offset + 2), 16) / 255)
      .map((value) =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
      );
    const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    const ink = luminance > 0.179 ? "#102033" : "#ffffff";
    return `--accent:${color};--accent-ink:${ink};--accent-hover:color-mix(in srgb,${color} 85%,${ink});--accent-soft:${color}10;--accent-line:${color}45;--cta-background:linear-gradient(135deg,${color},color-mix(in srgb,${color} 88%,${ink}));`;
  }
  return (
    <SiteContext.Provider value={site}>
      <style>{`:root[data-theme='light']{${theme(site.accentLight)}}:root[data-theme='dark']{${theme(site.accentDark)}}`}</style>
      {children}
    </SiteContext.Provider>
  );
}
export function useSite() {
  const site = useContext(SiteContext);
  if (!site) throw new Error("Site sem revenda configurada.");
  return site;
}
