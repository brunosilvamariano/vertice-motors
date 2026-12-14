import { Hero } from "@/features/hero/Hero";
import { BrandMarquee } from "@/features/brands/BrandMarquee";
import { About } from "@/features/about/About";
import { Inventory } from "@/features/inventory/Inventory";
export default function Home() {
  return (
    <main id="conteudo">
      <Hero />
      <BrandMarquee />
      <About />
      <Inventory />
    </main>
  );
}
