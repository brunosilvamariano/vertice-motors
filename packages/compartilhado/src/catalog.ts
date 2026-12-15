export type Vehicle = {
  slug: string;
  brand: string;
  brandId: string;
  model: string;
  version: string;
  year: number;
  price: number;
  km: number;
  transmission: "Manual" | "Automático";
  fuel: string;
  color: string;
  image: string;
  photos?: string[];
  category:
    | "Hatch"
    | "SUV"
    | "Sedã"
    | "Picape"
    | "Perua"
    | "Van"
    | "Cupê"
    | "Conversível";
  badge?: string;
  power: string;
  whatsapp?: string;
  features: { comfort: string[]; safety: string[]; technology: string[] };
};
