import { useSuspenseQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Check,
  ChevronRight,
  CircleCheck,
  CirclePlay,
  CreditCard,
  Crown,
  Layers,
  Mic,
  RefreshCw,
} from 'lucide-react';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { PageTitle } from '@/shared/ui/PageTitle';
import { plansQueryOptions, subscriptionQueryOptions } from '../api/queries';
import type { Plan, PortalFlow, Subscription } from '../api/schemas';
import { billingReturn, formatDate } from '../model/billing';
import panel from './Panel.module.css';
import { PlanCard } from './PlanCard';
import styles from './SubscriptionPage.module.css';
import { useBillingActions } from './useBillingActions';

const USAGE_ICONS: Record<Subscription['usage'][number]['id'], ReactNode> = {
  episodes: <CirclePlay />,
  speaking: <Mic />,
  words: <BookOpen />,
  practice: <Layers />,
};

const PORTAL_ACTIONS: { flow: PortalFlow; icon: ReactNode }[] = [
  { flow: 'payment_method_update', icon: <CreditCard /> },
  { flow: 'manage', icon: <RefreshCw /> },
];

const WEBHOOK_POLL_MS = 2_000;
const WEBHOOK_WAIT_MS = 30_000;

const isPaidPlan = (plans: readonly Plan[], planId: string | undefined) =>
  plans.some((plan) => plan.id === planId && plan.price.amount > 0);

/** Subscription & usage: the current plan, this month's usage, plan choice and billing. */
export function SubscriptionPage() {
  const { t, i18n } = useTranslation('account');
  const { data: plans } = useSuspenseQuery(plansQueryOptions());
  const [params] = useSearchParams();
  const returned = billingReturn(params);
  const [arrivedAt] = useState(() => Date.now());
  const { data: subscription } = useSuspenseQuery({
    ...subscriptionQueryOptions(),
    // Back from Stripe Checkout: the plan changes when Stripe's webhook reaches the backend,
    // which can be a few seconds after the redirect. Refresh until it shows, for up to 30 s.
    refetchInterval: ({ state }) =>
      returned === 'checkoutSuccess' &&
      !isPaidPlan(plans, state.data?.planId) &&
      Date.now() - arrivedAt < WEBHOOK_WAIT_MS
        ? WEBHOOK_POLL_MS
        : false,
  });
  const billing = useBillingActions();
  const plan = plans.find((candidate) => candidate.id === subscription.planId);
  const paid = isPaidPlan(plans, subscription.planId);

  return (
    <div className={styles.page}>
      <PageTitle eyebrow={t('eyebrow')} title={t('subscription.title')} />

      {returned && (
        <p className={styles.banner} role="status">
          <CircleCheck aria-hidden="true" />
          {t(`subscription.returned.${returned}`)}
        </p>
      )}
      {billing.failed && (
        <p className={`${styles.banner} ${styles.bannerError}`} role="alert">
          {t('subscription.billingFailed')}
        </p>
      )}

      <div className={styles.grid}>
        <section className={`${panel.panel} ${styles.current}`} aria-labelledby="your-plan">
          <h2 id="your-plan" className={panel.title}>
            {t('subscription.yourPlan')}
          </h2>
          <div className={styles.planHead}>
            <span className={styles.crown} aria-hidden="true">
              <Crown />
            </span>
            <div className={styles.planText}>
              <p className={styles.planName}>
                {plan?.name ?? subscription.planId}{' '}
                <span className={styles.status} data-status={subscription.status}>
                  {t(`subscription.status.${subscription.status}`)}
                </span>
              </p>
              {subscription.renewsOn && (
                <p className={styles.renews}>
                  {t(
                    subscription.cancelAtPeriodEnd
                      ? 'subscription.endsOn'
                      : 'subscription.renewsOn',
                    {
                      date: formatDate(subscription.renewsOn, i18n.language),
                    },
                  )}
                </p>
              )}
            </div>
          </div>
          <ul className={styles.features}>
            {subscription.features.map((feature) => (
              <li key={feature}>
                <Check aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
        </section>

        {subscription.promo && (
          <section className={styles.promo} aria-labelledby="promo">
            <img src={subscription.promo.imageUrl} alt="" className={styles.promoImage} />
            <div className={styles.promoText}>
              <h2 id="promo" className={styles.promoTitle}>
                {subscription.promo.title}
              </h2>
              <p>{subscription.promo.body}</p>
            </div>
          </section>
        )}

        <section className={`${panel.panel} ${styles.usage}`} aria-labelledby="usage">
          <h2 id="usage" className={panel.title}>
            {t('usage.title')}
          </h2>
          <ul className={styles.usageList}>
            {subscription.usage.map(({ id, used, limit }) => (
              <li key={id} className={styles.usageItem}>
                <span className={styles.usageIcon} aria-hidden="true">
                  {USAGE_ICONS[id]}
                </span>
                <span className={styles.usageLabel}>{t(`usage.${id}`)}</span>
                <span className={styles.usageValue}>
                  {limit === null
                    ? t(`usage.value.${id}`, { count: used })
                    : t(`usage.limited.${id}`, { count: used, limit })}
                </span>
                {limit !== null && (
                  <span className={styles.bar} aria-hidden="true">
                    <span
                      className={styles.fill}
                      style={
                        {
                          '--value': `${Math.min(100, (used / Math.max(limit, 1)) * 100)}%`,
                        } as CSSProperties
                      }
                    />
                  </span>
                )}
              </li>
            ))}
          </ul>
          {subscription.usage.every(({ limit }) => limit === null) && (
            <p className={styles.unlimited}>{t('usage.unlimited')}</p>
          )}
        </section>

        <section className={`${panel.panel} ${styles.plans}`} aria-labelledby="choose-plan">
          <h2 id="choose-plan" className={panel.title}>
            {t('plans.title')}
          </h2>
          <div className={styles.planGrid}>
            {plans.map((candidate) => (
              <PlanCard
                key={candidate.id}
                plan={candidate}
                current={candidate.id === subscription.planId}
                disabled={billing.pending}
                onChoose={() => {
                  // Moving to the free plan is a cancellation, which the Customer Portal handles.
                  if (candidate.price.amount === 0 && subscription.hasBillingAccount) {
                    billing.openPortal('subscription_cancel');
                  } else {
                    billing.choosePlan(candidate.id);
                  }
                }}
              />
            ))}
          </div>
          <p className={styles.hint}>{t('plans.promoHint')}</p>
        </section>

        {paid && subscription.hasBillingAccount && (
          <section className={`${panel.panel} ${styles.manage}`} aria-labelledby="manage">
            <h2 id="manage" className={panel.title}>
              {t('manage.title')}
            </h2>
            <ul className={panel.rows}>
              {PORTAL_ACTIONS.map(({ flow, icon }) => (
                <li key={flow}>
                  <button
                    type="button"
                    className={panel.row}
                    disabled={billing.pending}
                    onClick={() => {
                      billing.openPortal(flow);
                    }}
                  >
                    <span className={panel.rowIcon} aria-hidden="true">
                      {icon}
                    </span>
                    <span className={panel.rowText}>
                      <span className={panel.rowLabel}>{t(`manage.${flow}`)}</span>
                    </span>
                    <ChevronRight className={panel.chevron} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <p className={styles.hint}>{t('manage.hint')}</p>
          </section>
        )}
      </div>
    </div>
  );
}
