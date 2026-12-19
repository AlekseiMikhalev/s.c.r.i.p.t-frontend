import type { ReactNode } from 'react';
import styles from './FeatureList.module.css';

export interface Feature {
  id: string;
  icon: ReactNode;
  title: string;
  body?: string;
}

interface FeatureListProps {
  items: readonly Feature[];
  /** `tiles`: a row of glass cards; `list`: a vertical list with round icons. */
  variant?: 'tiles' | 'list';
  label?: string;
}

/** Product promises shown beside heroes and forms. Purely informational, not interactive. */
export function FeatureList({ items, variant = 'tiles', label }: FeatureListProps) {
  return (
    <ul className={`${styles.list} ${styles[variant]}`} aria-label={label}>
      {items.map(({ id, icon, title, body }) => (
        <li key={id} className={styles.item}>
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
          <span>
            <strong className={styles.title}>{title}</strong>
            {body && <span className={styles.body}>{body}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
