"use client";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CarFront, Check, LockKeyhole, X } from "lucide-react";
import type { Vehicle } from "@/data/vehicles";
import { useSite } from "@/features/companies/SiteProvider";
import { buildContactMessage } from "./messages";
import { currency } from "@/lib/format";
import { contactSchema, ContactData, maskPhone } from "./validation";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import Link from "next/link";
import styles from "./ContactModal.module.css";
export function ContactModal({
  vehicle,
  onClose,
}: {
  vehicle?: Vehicle;
  onClose: () => void;
}) {
  const site = useSite();
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactData>({ resolver: zodResolver(contactSchema) });
  useEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    el?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  function submit(data: ContactData) {
    const number = (vehicle?.whatsapp || site.whatsapp).replace(/\D/g, "");
    if (!number) {
      setPreview(true);
      return;
    }
    const message = buildContactMessage({
      name: data.name,
      phone: data.phone,
      vehicle,
      origin: window.location.origin,
      companyName: site.name,
    });
    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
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
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="contact-title"
    >
      <div className={styles.inner}>
        <button
          className={styles.close}
          onClick={onClose}
          aria-label="Fechar formulário"
        >
          <X size={22} />
        </button>
        {preview ? (
          <div className={styles.success}>
            <div>
              <Check size={30} />
            </div>
            <p className="eyebrow">Tudo pronto para o próximo passo</p>
            <h2 id="contact-title">VAMOS CONVERSAR?</h2>
            <p>
              Este é o modo de apresentação. O WhatsApp da loja ainda não foi
              configurado e seus dados não foram enviados nem armazenados.
            </p>
            <button className="button" onClick={onClose}>
              Voltar ao estoque <CarFront size={20} />
            </button>
          </div>
        ) : (
          <>
            <p className="eyebrow">Seu próximo capítulo começa aqui</p>
            <h2 id="contact-title">
              GOSTOU? É SEU
              <br />
              <span>PRÓXIMO PASSO.</span>
            </h2>
            <p className={styles.intro}>
              Preencha seus dados e continue a conversa pelo WhatsApp.
            </p>
            {vehicle && (
              <div className={styles.vehicle}>
                <span>
                  {vehicle.brand} {vehicle.model}{" "}
                  <small>
                    {vehicle.year} · {vehicle.transmission}
                  </small>
                </span>
                <strong>{currency(vehicle.price)}</strong>
              </div>
            )}
            <form onSubmit={handleSubmit(submit)} noValidate>
              <div className={styles.fields}>
                <label className={styles.full}>
                  Nome completo
                  <input
                    autoComplete="name"
                    placeholder="Como podemos chamar você?"
                    {...register("name")}
                    aria-invalid={!!errors.name}
                  />
                  {errors.name && (
                    <span role="alert">{errors.name.message}</span>
                  )}
                </label>
                <label>
                  Telefone com DDD
                  <input
                    type="tel"
                    autoComplete="tel-national"
                    placeholder="(11) 99999-9999"
                    {...register("phone", {
                      onChange: (e) => {
                        e.target.value = maskPhone(e.target.value);
                      },
                    })}
                    aria-invalid={!!errors.phone}
                  />
                  {errors.phone && (
                    <span role="alert">{errors.phone.message}</span>
                  )}
                </label>
              </div>
              <label className={styles.consent}>
                <input type="checkbox" {...register("consent")} />
                <span>
                  Autorizo o uso dos meus dados para o atendimento sobre este
                  veículo. Nome, telefone e veículo serão incluídos na mensagem
                  preparada no WhatsApp. Consulte a{" "}
                  <Link
                    href="/privacidade"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Política de Privacidade
                  </Link>
                  .
                </span>
              </label>
              {errors.consent && (
                <p className={styles.error} role="alert">
                  {errors.consent.message}
                </p>
              )}
              <button type="submit" className={`button ${styles.submit}`}>
                <WhatsAppIcon size={22} />
                Continuar no WhatsApp
              </button>
              <p className={styles.privacy}>
                <LockKeyhole size={12} /> O site não salva seu cadastro. Ao
                continuar, você poderá abrir o WhatsApp.
              </p>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
