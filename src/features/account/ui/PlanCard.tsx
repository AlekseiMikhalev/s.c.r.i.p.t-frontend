import { BookOpen, Check, Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button';
import type { Plan } from '../api/schemas';
import { formatMoney } from '../model/billing';
import styles from './PlanCard.module.css';

interface PlanCardProps {
  plan: Plan;
  current: boolean;
  disabled: boolean;
  onChoose: () => void;
}

/** One plan: what it includes, its price, and the action to switch to it. */
export function PlanCard({ plan, current, disabled, onChoose }: PlanCardProps) {
  const { t, i18n } = useTranslation('account');
  const free = plan.price.amount === 0;

  return (
    <article
      className={styles.card}
      data-highlighted={plan.highlighted}
      aria-labelledby={`plan-${plan.id}`}
    >
      {plan.highlighted && <p className={styles.flag}>{t('plans.popular')}</p>}
      <header className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          {free ? <BookOpen /> : <Crown />}
        </span>
        <div>
          <h3 id={`plan-${plan.id}`} className={styles.name}>
            {plan.name}
          </h3>
          <p className={styles.tagline}>{plan.tagline}</p>
        </div>
      </header>
      <ul className={styles.features}>
        {plan.features.map((feature) => (
          <li key={feature}>
            <Check aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
      <p className={styles.price}>
        <strong>{formatMoney(plan.price, i18n.language)}</strong>
        {plan.interval && <span> {t(`plans.per.${plan.interval}`)}</span>}
        {plan.compareAt && (
          <s className={styles.compare}>
            <span className="visually-hidden">{t('plans.insteadOf')} </span>
            {formatMoney(plan.compareAt, i18n.language)}
          </s>
        )}
      </p>
      {current ? (
        <p className={styles.current}>{t('plans.current')}</p>
      ) : (
        <Button
          variant={plan.highlighted ? 'primary' : 'glass'}
          disabled={disabled}
          aria-describedby={`plan-${plan.id}`}
          onClick={onChoose}
        >
          {t('plans.choose', { plan: plan.name })}
        </Button>
      )}
    </article>
  );
}
