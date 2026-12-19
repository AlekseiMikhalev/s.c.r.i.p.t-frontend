import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import styles from './BackLink.module.css';

interface BackLinkProps {
  to: string;
  children: string;
  /** Icon-only round button (immersive headers); the text becomes its accessible name. */
  iconOnly?: boolean;
}

export function BackLink({ to, children, iconOnly = false }: BackLinkProps) {
  return (
    <Link
      to={to}
      className={iconOnly ? styles.round : styles.link}
      aria-label={iconOnly ? children : undefined}
    >
      <span className={styles.icon} aria-hidden="true">
        <ArrowLeft />
      </span>
      {!iconOnly && children}
    </Link>
  );
}
