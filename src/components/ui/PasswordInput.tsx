"use client";
import { useId, useRef, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./PasswordInput.module.css";
export function PasswordInput({
  label,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string }) {
  const [visible, setVisible] = useState(false),
    id = useId(),
    input = useRef<HTMLInputElement>(null);
  return (
    <span className={styles.field}>
      <input
        {...props}
        id={props.id || id}
        ref={input}
        aria-label={label}
        type={visible ? "text" : "password"}
      />
      <button
        type="button"
        className={styles.toggle}
        disabled={props.disabled}
        aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLocaleLowerCase("pt-BR")}`}
        aria-pressed={visible}
        aria-controls={props.id || id}
        onClick={() => {
          setVisible(!visible);
          input.current?.focus();
        }}
      >
        {visible ? (
          <EyeOff size={19} strokeWidth={1.7} />
        ) : (
          <Eye size={19} strokeWidth={1.7} />
        )}
      </button>
    </span>
  );
}
