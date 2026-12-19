import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import styles from './BrandLink.module.css';
import { Logo } from './Logo';

interface BrandLinkProps {
  to: string;
  /** Hide the "S.C.R.I.P.T. Learner Studio" wordmark below this width (compact headers). */
  compact?: boolean;
  className?: string;
}

/** Logo and wordmark linking home; its accessible name is the product name. */
export function BrandLink({ to, compact = false, className }: BrandLinkProps) {
  const { t } = useTranslation();
  return (
    <Link
      to={to}
      className={`${styles.brand} ${compact ? styles.compact : ''} ${className ?? ''}`}
      aria-label={t('brand.home')}
    >
      <Logo className={styles.logo} />
      <span className={styles.text} aria-hidden="true">
        <strong>{t('brand.name')}</strong>
        <span>{t('brand.product')}</span>
      </span>
    </Link>
  );
}
