import type { CSSProperties, ReactNode } from 'react';
import styles from './ProgressRing.module.css';

interface ProgressRingProps {
  /** 0–100. */
  value: number;
  /** What the ring shows in its centre. */
  children: ReactNode;
  className?: string;
}

/**
 * A circular progress indicator. It is decoration: callers state the value in text that assistive
 * technology reads (e.g. a visually hidden suffix on the nearby heading).
 */
export function ProgressRing({ value, children, className }: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <span
      className={`${styles.ring} ${className ?? ''}`}
      style={{ '--value': clamped } as CSSProperties}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}
