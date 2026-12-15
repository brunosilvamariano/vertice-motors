"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check, Clock3, X } from "lucide-react";
import type { Vehicle } from "@/data/vehicles";
import { useSite } from "@/features/companies/SiteProvider";
import { buildVisitMessage } from "./messages";
import { maskPhone } from "./validation";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@clarideias/compartilhado/ui/Select";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import styles from "./VisitModal.module.css";
export function VisitModal({
  vehicle,
  onClose,
}: {
  vehicle?: Vehicle;
  onClose: () => void;
}) {
  const site = useSite();
  const dialog = useRef<HTMLDialogElement>(null);
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [minimum, setMinimum] = useState("");
  useEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    el?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const d = new Date();
    setMinimum(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    );
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (!/^\d{10,11}$/.test(String(data.get("phone")).replace(/\D/g, ""))) {
      setError("Informe um telefone válido com DDD.");
      return;
    }
    const date = String(data.get("date"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("Escolha uma data para sua visita.");
      return;
    }
    const now = new Date();
    if (!time) {
      setError("Escolha um horário para sua visita.");
      return;
    }
    const when = new Date(`${date}T${time}:00`);
    if (!Number.isFinite(when.getTime()) || when <= now) {
      setError("Escolha uma data e um horário futuros.");
      return;
    }
    setError("");
    const number = (vehicle?.whatsapp || site.whatsapp).replace(/\D/g, "");
    if (!number) {
      setDone(true);
      return;
    }
    const text = buildVisitMessage({
      name: String(data.get("name")),
      phone: String(data.get("phone")),
      date,
      time,
      vehicle,
      origin: window.location.origin,
      companyName: site.name,
    });
    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
    onClose();
  }
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      onCancel={onClose}
      aria-labelledby="visit-title"
    >
      <button
        className={styles.close}
        onClick={onClose}
        aria-label="Fechar agendamento"
      >
        <X size={23} />
      </button>
      {done ? (
        <div className={styles.done}>
          <Check size={40} />
          <h2 id="visit-title">VISITA PLANEJADA.</h2>
          <p>
            Esta é uma apresentação. Nenhuma visita foi agendada nem mensagem
            enviada. Com o WhatsApp da loja configurado, sua solicitação seguirá
            para a equipe confirmar o horário.
          </p>
          <button className="button" onClick={onClose}>
            Concluir
          </button>
        </div>
      ) : (
        <>
          <p className="eyebrow">Venha conhecer de perto</p>
          <h2 id="visit-title">
            SEU PRÓXIMO CARRO.
            <br />
            <span>NO SEU TEMPO.</span>
          </h2>
          <p className={styles.intro}>
            Escolha quando deseja visitar a loja. A equipe confirmará a
            disponibilidade pelo WhatsApp.
          </p>
          {vehicle && (
            <div className={styles.vehicle}>
              {vehicle.brand} {vehicle.model} <span>{vehicle.year}</span>
            </div>
          )}
          <form onSubmit={submit}>
            <label>
              Nome completo
              <input
                name="name"
                required
                minLength={5}
                autoComplete="name"
                placeholder="Seu nome e sobrenome"
              />
            </label>
            <label>
              Telefone com DDD
              <input
                name="phone"
                type="tel"
                required
                inputMode="tel"
                minLength={14}
                maxLength={15}
                onChange={(event) => {
                  event.currentTarget.value = maskPhone(
                    event.currentTarget.value,
                  );
                }}
                autoComplete="tel"
                placeholder="(47) 99999-9999"
              />
            </label>
            <DatePicker value={date} onChange={setDate} min={minimum} />
            <div className={styles.field}>
              <span>
                <Clock3 size={17} />
                Horário desejado
              </span>
              <Select
                label="Horário da visita"
                value={time}
                onChange={setTime}
                options={[
                  "09:00",
                  "10:00",
                  "11:00",
                  "14:00",
                  "15:00",
                  "16:00",
                  "17:00",
                ].map((t) => ({ value: t, label: t }))}
                placeholder="Escolha o horário"
              />
            </div>
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <label className={styles.consent}>
              <input type="checkbox" required />
              Autorizo o contato para confirmar minha visita.
            </label>
            <p className={styles.policy}>
              Saiba como usamos seus dados na{" "}
              <Link
                href="/privacidade"
                target="_blank"
                rel="noopener noreferrer"
              >
                Política de Privacidade
              </Link>
              .
            </p>
            <button className="button" type="submit">
              <WhatsAppIcon />
              Solicitar visita
            </button>
          </form>
        </>
      )}
    </dialog>
  );
}
