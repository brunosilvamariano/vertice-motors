import type { Metadata } from "next";
import { Activation } from "@/features/team/Activation";
export const metadata: Metadata = {
  title: "Ativar acesso",
  referrer: "no-referrer",
};
export default function ActivationPage() {
  return <Activation />;
}
