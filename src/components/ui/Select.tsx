"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import styles from "./Select.module.css";
export type SelectOption = { value: string; label: string };
export function Select({
  value,
  onChange,
  options,
  label,
  placeholder = "Selecione",
  invalid = false,
  disabled = false,
  className = "",
  popupClassName = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label: string;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  popupClassName?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });
  const [host, setHost] = useState<HTMLElement | null>(null);
  function show() {
    const el = trigger.current;
    if (!el || el.matches(":disabled")) return;
    const rect = el.getBoundingClientRect();
    setPosition({
      top:
        rect.bottom + 8 + Math.min(options.length * 43 + 14, 320) >
        innerHeight - 12
          ? Math.max(12, rect.top - Math.min(options.length * 43 + 14, 320) - 8)
          : rect.bottom + 8,
      left: Math.min(rect.left, innerWidth - Math.max(rect.width, 190) - 12),
      width: Math.max(rect.width, 190),
    });
    setHost(el.closest("dialog") || document.body);
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  }
  function choose(index: number) {
    onChange(options[index].value);
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (
        !trigger.current?.contains(e.target as Node) &&
        !popup.current?.contains(e.target as Node)
      )
        setOpen(false);
    }
    function resize() {
      setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", resize);
    };
  }, [open]);
  useEffect(() => {
    if (open)
      popup.current
        ?.querySelector(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  return (
    <div className={`${styles.root} ${className}`}>
      <button
        ref={trigger}
        disabled={disabled}
        type="button"
        className={styles.trigger}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="listbox"
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-invalid={invalid}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            if (!open) {
              show();
              return;
            }
            setActive((i) =>
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? options.length - 1
                  : (i + (e.key === "ArrowDown" ? 1 : -1) + options.length) %
                    options.length,
            );
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (open) choose(active);
            else show();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
          } else if (e.key === "Tab") setOpen(false);
          else if (e.key.length === 1) {
            const index = options.findIndex((o) =>
              o.label.toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()),
            );
            if (index >= 0) {
              if (open) setActive(index);
              else onChange(options[index].value);
            }
          }
        }}
      >
        <span>
          {options.find((o) => o.value === value)?.label || placeholder}
        </span>
        <ChevronDown size={17} className={open ? styles.rotated : ""} />
      </button>
      {open &&
        host &&
        createPortal(
          <div
            ref={popup}
            id={id}
            role="listbox"
            aria-label={label}
            className={`${styles.options} ${popupClassName}`}
            style={position}
          >
            {options.map((option, index) => (
              <div
                id={`${id}-${index}`}
                data-index={index}
                role="option"
                aria-selected={value === option.value}
                key={option.value}
                className={`${styles.option} ${active === index ? styles.active : ""}`}
                onPointerMove={() => setActive(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {value === option.value && <Check size={16} />}
              </div>
            ))}
          </div>,
          host,
        )}
    </div>
  );
}
