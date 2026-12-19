import type { ReactNode } from 'react';
import { type Feature, FeatureList } from '@/shared/ui/FeatureList';
import styles from './StepFrame.module.css';

interface StepFrameProps {
  title: string;
  lead: string;
  promisesLabel: string;
  promises: readonly Feature[];
  children: ReactNode;
}

/** A setup step: the pitch on the left, the glass card with the questions on the right. */
export function StepFrame({ title, lead, promisesLabel, promises, children }: StepFrameProps) {
  return (
    <div className={styles.frame}>
      <div className={styles.aside}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.lead}>{lead}</p>
        <div className={styles.promises}>
          <FeatureList variant="list" label={promisesLabel} items={promises} />
        </div>
      </div>
      <div className={styles.card}>{children}</div>
    </div>
  );
}
