import type { ReactNode } from 'react';
import styles from './Badge.module.css';

interface BadgeProps {
  icon?: ReactNode;
  children: ReactNode;
}

/** Small glass pill for metadata such as a level or an episode count. */
export function Badge({ icon, children }: BadgeProps) {
  return (
    <span className={styles.badge}>
      {icon}
      {children}
    </span>
  );
}
