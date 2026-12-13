import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Header } from '@/components/layout/Header';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Footer } from '@/components/layout/Footer';
import { FloatingWhatsApp } from '@/features/contact/FloatingWhatsApp';
import { PrivacyProvider } from '@/features/privacy/PrivacyProvider';
import { ContactProvider } from '@/features/contact/ContactProvider';
import '@/styles/globals.css';
import '@/styles/themes.css';
const chakra = localFont({ src: [{ path: '../../public/fonts/chakra-petch-0.ttf', weight: '400' }, { path: '../../public/fonts/chakra-petch-1.ttf', weight: '500' }, { path: '../../public/fonts/chakra-petch-2.ttf', weight: '600' }, { path: '../../public/fonts/chakra-petch-3.ttf', weight: '700' }], variable: '--font-heading', display: 'swap' });
const poppins = localFont({ src: [{ path: '../../public/fonts/poppins-400.ttf', weight: '400' }, { path: '../../public/fonts/poppins-500.ttf', weight: '500' }, { path: '../../public/fonts/poppins-600.ttf', weight: '600' }, { path: '../../public/fonts/poppins-700.ttf', weight: '700' }], variable: '--font-body', display: 'swap' });
export const metadata: Metadata = { title: { default: 'Vértice Motors | Seu próximo capítulo começa aqui', template: '%s | Vértice Motors' }, description: 'Encontre seu próximo carro. Explore o estoque de seminovos da Vértice Motors e conheça cada detalhe.', icons: { icon: '/icon.svg' }, robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR" suppressHydrationWarning><body className={`${chakra.variable} ${poppins.variable}`}><script dangerouslySetInnerHTML={{ __html: "try{var p=JSON.parse(localStorage.getItem('vertice-privacy')||'null');document.documentElement.dataset.theme=p&&p.version===1&&p.preferences===true&&p.expiresAt>Date.now()&&localStorage.getItem('vertice-theme')==='dark'?'dark':'light'}catch(e){}" }}/><div id="topo" aria-hidden="true"/><PrivacyProvider><ContactProvider><a className="skip-link" href="#conteudo">Pular para o conteúdo</a><Header /><ThemeToggle />{children}<Footer /><FloatingWhatsApp /></ContactProvider></PrivacyProvider></body></html>;
}


