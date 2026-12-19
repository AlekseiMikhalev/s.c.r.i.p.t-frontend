import styles from './Backdrop.module.css';

interface BackdropProps {
  src: string;
  /** `photo` keeps the image sharp (hero screens); `blur` turns it into ambient colour. */
  mode?: 'photo' | 'blur';
}

/** Full-viewport decorative background photo behind a page. */
export function Backdrop({ src, mode = 'photo' }: BackdropProps) {
  return (
    <div className={`${styles.backdrop} ${styles[mode]}`} aria-hidden="true">
      <img className={styles.image} src={src} alt="" fetchPriority="high" />
    </div>
  );
}
