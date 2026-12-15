"use client";
import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type SelectHTMLAttributes,
  type ReactNode,
  type ReactElement,
  type OptionHTMLAttributes,
} from "react";
import { Select } from "@clarideias/compartilhado/ui/Select";
import styles from "./AdminSelect.module.css";
function optionText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) =>
      typeof child === "string" || typeof child === "number"
        ? String(child)
        : isValidElement<{ children?: ReactNode }>(child)
          ? optionText(child.props.children)
          : "",
    )
    .join("");
}
const labels: Record<string, string> = {
  role: "Perfil",
  personType: "Tipo de cliente",
  state: "Estado",
  transmission: "Câmbio",
  category: "Categoria",
  status: "Situação",
  vehicleId: "Veículo",
  customerId: "Cliente",
  parentId: "Venda de origem",
  method: "Forma de pagamento",
};
export function AdminSelect({
  children,
  onChange,
  onInvalid,
  defaultValue,
  value: controlledValue,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const root = useRef<HTMLSpanElement>(null),
    native = useRef<HTMLSelectElement>(null);
  const options = Children.toArray(children)
    .filter(isValidElement)
    .map((child) => {
      const option = child as ReactElement<
        OptionHTMLAttributes<HTMLOptionElement>
      >;
      const label = optionText(option.props.children);
      return { value: String(option.props.value ?? label), label };
    });
  const initial = String(defaultValue ?? options[0]?.value ?? "");
  const [internal, setInternal] = useState(initial),
    [invalid, setInvalid] = useState(false);
  const value =
    controlledValue === undefined ? internal : String(controlledValue);
  useEffect(() => {
    const form = native.current?.form;
    function reset() {
      setInternal(initial);
      setInvalid(false);
    }
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [initial]);
  return (
    <span ref={root} className={styles.field}>
      <Select
        value={value}
        onChange={(value) => {
          const el = native.current;
          if (!el) return;
          el.value = value;
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }}
        options={options}
        label={
          props["aria-label"] ||
          labels[props.name || ""] ||
          "Selecione uma opção"
        }
        invalid={invalid}
        disabled={props.disabled}
        className={styles.control}
        popupClassName={styles.popup}
      />
      <select
        {...props}
        ref={native}
        value={value}
        aria-hidden="true"
        tabIndex={-1}
        className={styles.native}
        onChange={(event) => {
          setInternal(event.target.value);
          setInvalid(false);
          onChange?.(event);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          setInvalid(true);
          root.current?.querySelector("button")?.focus();
          onInvalid?.(event);
        }}
      >
        {children}
      </select>
      {invalid && (
        <small className={styles.error} role="alert">
          Selecione uma opção.
        </small>
      )}
    </span>
  );
}
