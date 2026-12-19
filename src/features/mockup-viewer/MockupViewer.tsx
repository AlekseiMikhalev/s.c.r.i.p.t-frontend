import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LocaleSwitcher } from '@/shared/i18n/LocaleSwitcher';
import { formatScreenNumber, MOCKUPS_BASE, mockupUrl, screenManifest } from './screenManifest';
import styles from './MockupViewer.module.css';

const total = screenManifest.length;

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
  );
}

/**
 * Shows one approved mockup at full fidelity, with previous/next navigation across all screens.
 * Navigation always stays inside `/mockups/*`, where every design can be compared with the app.
 */
export function MockupViewer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation('mockupViewer');
  const currentPath = pathname.slice(MOCKUPS_BASE.length) || '/';

  const currentIndex = Math.max(
    0,
    screenManifest.findIndex((screen) => screen.path === currentPath),
  );
  const current = screenManifest[currentIndex] ?? screenManifest[0];
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex < total - 1;

  // Navigations commit inside a transition, so a fast second press can run before this component
  // re-renders. Track the last *requested* index so every press moves exactly one screen.
  const requestedIndex = useRef(currentIndex);
  useEffect(() => {
    requestedIndex.current = currentIndex;
  }, [currentIndex]);

  const step = useCallback(
    (delta: -1 | 1) => {
      const targetIndex = requestedIndex.current + delta;
      const target = screenManifest[targetIndex];
      if (!target) return;
      requestedIndex.current = targetIndex;
      void navigate(mockupUrl(target.path));
    },
    [navigate],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isEditableTarget(event.target)) return;
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [step]);

  return (
    <main
      className={styles.viewer}
      aria-label={t('screenLabel', { title: current.title, number: current.id, total })}
    >
      <div className={styles.canvas}>
        <img
          className={styles.image}
          src={current.image}
          alt={`${current.title} — ${current.description}`}
          draggable={false}
        />
      </div>
      <nav className={styles.controls} aria-label={t('navigation')}>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => {
            step(-1);
          }}
          disabled={!hasPrevious}
          aria-label={t('previous')}
        >
          <ChevronLeft size={17} aria-hidden />
        </button>
        <label className={styles.picker}>
          <span className={styles.counter}>
            {formatScreenNumber(current.id)} / {total}
          </span>
          <select
            aria-label={t('choose')}
            value={current.path}
            onChange={(event) => void navigate(mockupUrl(event.target.value))}
          >
            {screenManifest.map((screen) => (
              <option key={screen.path} value={screen.path}>
                {formatScreenNumber(screen.id)} · {screen.title}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => {
            step(1);
          }}
          disabled={!hasNext}
          aria-label={t('next')}
        >
          <ChevronRight size={17} aria-hidden />
        </button>
        <LocaleSwitcher className={styles.locale} />
      </nav>
    </main>
  );
}
