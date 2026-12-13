import styles from './WhatsAppIcon.module.css';

export function WhatsAppIcon({ size = 22 }: { size?: number }) {
  return <span className={styles.badge} aria-hidden="true" style={{ width:size+14, height:size+14 }}><span className={styles.mark} style={{ width:size, height:size }}/></span>;
}
