export const currency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);
export const mileage = (value: number) => `${new Intl.NumberFormat('pt-BR').format(value)} km`;
