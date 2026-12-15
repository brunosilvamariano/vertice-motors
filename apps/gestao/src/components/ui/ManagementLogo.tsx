import Image from "next/image";
import styles from "./ManagementLogo.module.css";
export function ManagementLogo() {
  return (
    <span
      className={styles.logo}
      role="img"
      aria-label="Clarideias Digital · Gestão"
    >
      <Image
        src="/brands/clarideias.png"
        width={44}
        height={46}
        alt=""
        priority
      />
      <span>
        <strong>Clarideias</strong>
        <small>DIGITAL · GESTÃO</small>
      </span>
    </span>
  );
}
