import type { Vehicle } from "@/data/vehicles";
import { currency } from "@/lib/format";
import { maskPhone } from "./validation";

type Customer = {
  name: string;
  phone: string;
  vehicle?: Vehicle;
  origin: string;
  companyName?: string;
};
const singleLine = (value: string) =>
  value
    .replace(/[\r\n*_`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const customerBlock = ({ name, phone }: Customer) =>
  [
    "*Dados do cliente*",
    `Nome: ${singleLine(name)}`,
    `Telefone: ${maskPhone(phone)}`,
  ].join("\n");

function vehicleBlocks({ vehicle, origin }: Customer): string[] {
  if (!vehicle) return [];
  return [
    [
      "*Veículo de interesse*",
      `Modelo: ${vehicle.brand} ${vehicle.model}`,
      `Versão: ${vehicle.version}`,
      `Ano: ${vehicle.year}`,
      `Valor anunciado: ${currency(vehicle.price)}`,
    ].join("\n"),
    `*Link do anúncio*\n${origin.replace(/\/$/, "")}/veiculos/${vehicle.slug}`,
  ];
}

export function buildContactMessage(data: Customer): string {
  return [
    `*${singleLine(data.companyName || "Vértice Motors").toLocaleUpperCase("pt-BR")} | INTERESSE*`,
    customerBlock(data),
    ...vehicleBlocks(data),
    data.vehicle
      ? "Gostaria de saber mais sobre este veículo e sua disponibilidade."
      : "Gostaria de conhecer os veículos disponíveis e receber atendimento da equipe.",
  ].join("\n\n");
}

export function buildVisitMessage(
  data: Customer & { date: string; time: string },
): string {
  const [year, month, day] = data.date.split("-");
  return [
    `*${singleLine(data.companyName || "Vértice Motors").toLocaleUpperCase("pt-BR")} | SOLICITAÇÃO DE VISITA*`,
    customerBlock(data),
    [
      "*Visita desejada*",
      `Data: ${day}/${month}/${year}`,
      `Horário: ${data.time}`,
    ].join("\n"),
    ...vehicleBlocks(data),
    "Aguardo a confirmação da disponibilidade de data e horário pela equipe.",
  ].join("\n\n");
}
