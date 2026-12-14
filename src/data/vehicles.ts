export type Vehicle = {
  slug: string; brand: string; brandId: string; model: string; version: string;
  year: number; price: number; km: number; transmission: 'Manual' | 'Automático';
  fuel: string; color: string; image: string; photos?: string[]; category: 'Hatch' | 'SUV' | 'Sedã' | 'Picape' | 'Perua' | 'Van' | 'Cupê' | 'Conversível';
  badge?: string; power: string; whatsapp?: string;
  features: { comfort: string[]; safety: string[]; technology: string[] };
};
const features = {
  comfort: ['Ar-condicionado', 'Direção assistida', 'Vidros elétricos', 'Travas elétricas'],
  safety: ['Freios ABS', 'Airbags frontais', 'Cintos de três pontos', 'Fixação ISOFIX'],
  technology: ['Conexão Bluetooth', 'Entrada USB', 'Computador de bordo'],
};
export const vehicles: Vehicle[] = [
  { slug: 'chevrolet-onix-lt-2023', brand: 'Chevrolet', brandId: 'chevrolet', model: 'Onix', version: '1.0 Turbo LT • Flex', year: 2023, price: 72900, km: 32400, transmission: 'Manual', fuel: 'Flex', color: 'Prata', image: 'onix', category: 'Hatch', badge: 'RECÉM-CHEGADO', power: '116 cv', features },
  { slug: 'volkswagen-polo-highline-2024', brand: 'Volkswagen', brandId: 'volkswagen', model: 'Polo', version: '1.0 170 TSI Highline • Flex', year: 2024, price: 98900, km: 18700, transmission: 'Automático', fuel: 'Flex', color: 'Cinza', image: 'polo', category: 'Hatch', badge: 'DESTAQUE', power: '116 cv', features },
  { slug: 'fiat-argo-drive-2023', brand: 'Fiat', brandId: 'fiat', model: 'Argo', version: '1.0 Firefly Drive • Flex', year: 2023, price: 64900, km: 28600, transmission: 'Manual', fuel: 'Flex', color: 'Branco', image: 'argo', category: 'Hatch', power: '75 cv', features },
  { slug: 'hyundai-hb20-comfort-2024', brand: 'Hyundai', brandId: 'hyundai', model: 'HB20', version: '1.0 Comfort • Flex', year: 2024, price: 76900, km: 21200, transmission: 'Manual', fuel: 'Flex', color: 'Azul', image: 'hb20', category: 'Hatch', badge: 'BAIXA KM', power: '80 cv', features },
  { slug: 'jeep-renegade-longitude-2022', brand: 'Jeep', brandId: 'jeep', model: 'Renegade', version: '1.3 T270 Longitude • Flex', year: 2022, price: 109900, km: 41800, transmission: 'Automático', fuel: 'Flex', color: 'Verde', image: 'renegade', category: 'SUV', badge: 'DESTAQUE', power: '185 cv', features },
  { slug: 'renault-kwid-intense-2023', brand: 'Renault', brandId: 'renault', model: 'Kwid', version: '1.0 SCe Intense • Flex', year: 2023, price: 49900, km: 24300, transmission: 'Manual', fuel: 'Flex', color: 'Branco', image: 'kwid', category: 'Hatch', power: '71 cv', features },
  { slug: 'chevrolet-onix-lt-2022', brand: 'Chevrolet', brandId: 'chevrolet', model: 'Onix', version: '1.0 Turbo LT • Flex', year: 2022, price: 69900, km: 45600, transmission: 'Automático', fuel: 'Flex', color: 'Prata', image: 'onix', category: 'Hatch', power: '116 cv', features },
  { slug: 'fiat-argo-drive-2022', brand: 'Fiat', brandId: 'fiat', model: 'Argo', version: '1.0 Firefly Drive • Flex', year: 2022, price: 59900, km: 39500, transmission: 'Manual', fuel: 'Flex', color: 'Branco', image: 'argo', category: 'Hatch', power: '75 cv', features },
];
export const brands = [...new Map(vehicles.map(v => [v.brandId, { id: v.brandId, name: v.brand }])).values()];
