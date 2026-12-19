import type { CSSProperties, ReactNode } from 'react';
import styles from './Meter.module.css';

interface MeterProps {
  icon: ReactNode;
  label: string;
  /** 0–100. */
  value: number;
}

/**
 * A labelled score with a bar, rendered as a list item of a `<ul>`. The number is the content, the
 * bar is decoration.
 */
export function Meter({ icon, label, value }: MeterProps) {
  return (
    <li className={styles.meter}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.label}>{label}</span>
      <span className={styles.bar} aria-hidden="true">
        <span className={styles.fill} style={{ '--value': `${value}%` } as CSSProperties} />
      </span>
      <span className={styles.percent}>{value}%</span>
    </li>
  );
}
