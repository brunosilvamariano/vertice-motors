import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { FloatingWhatsApp } from "@/features/contact/FloatingWhatsApp";
import { PrivacyProvider } from "@/features/privacy/PrivacyProvider";
import { ContactProvider } from "@/features/contact/ContactProvider";
import { CatalogProvider } from "@/features/inventory/CatalogProvider";
import { getCatalog } from "@/server/catalog";
export const dynamic = "force-dynamic";
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const vehicles = await getCatalog();
  return (
    <CatalogProvider vehicles={vehicles}>
      <div id="topo" aria-hidden="true" />
      <PrivacyProvider>
        <ContactProvider>
          <a className="skip-link" href="#conteudo">
            Pular para o conteúdo
          </a>
          <Header />
          <ThemeToggle />
          {children}
          <Footer />
          <FloatingWhatsApp />
        </ContactProvider>
      </PrivacyProvider>
    </CatalogProvider>
  );
}
