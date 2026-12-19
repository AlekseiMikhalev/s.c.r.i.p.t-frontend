import styles from './PageTitle.module.css';

interface PageTitleProps {
  /** The area, e.g. "My Spanish" or "My Profile". */
  eyebrow: string;
  title: string;
}

/** The page's h1: the area over the screen's name, read as one heading. */
export function PageTitle({ eyebrow, title }: PageTitleProps) {
  return (
    <h1 className={styles.title}>
      <span className={styles.eyebrow}>{eyebrow}</span>{' '}
      <span className={styles.subtitle}>{title}</span>
    </h1>
  );
}
