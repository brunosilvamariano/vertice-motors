import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { FloatingWhatsApp } from "@/features/contact/FloatingWhatsApp";
import { PrivacyProvider } from "@/features/privacy/PrivacyProvider";
import { ContactProvider } from "@/features/contact/ContactProvider";
import { CatalogProvider } from "@/features/inventory/CatalogProvider";
import { getCatalog } from "@/server/catalog";
import { getPublicCompany } from "@/server/public-company";
import { SiteProvider } from "@/features/companies/SiteProvider";
export async function generateMetadata() {
  const company = await getPublicCompany();
  return {
    title: {
      default: `${company.name} | Seu próximo carro`,
      template: `%s | ${company.name}`,
    },
    description: `Conheça o estoque de veículos da ${company.name}.`,
  };
}
export const dynamic = "force-dynamic";
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const vehicles = await getCatalog();
  const company = await getPublicCompany();
  return (
    <SiteProvider site={company}>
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
    </SiteProvider>
  );
}
