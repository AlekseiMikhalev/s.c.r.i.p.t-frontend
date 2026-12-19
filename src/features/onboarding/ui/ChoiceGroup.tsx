import { CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './ChoiceGroup.module.css';

export interface Choice {
  value: string;
  label: string;
  /** Second line, e.g. "Beginner" under "A1". */
  detail?: string;
  /** Decorative icon above the label. */
  icon?: ReactNode;
}

interface ChoiceGroupProps {
  /** Form field name. */
  name: string;
  legend: ReactNode;
  /** Extra content beside the legend, e.g. a help toggle. */
  legendExtra?: ReactNode;
  hint?: string;
  choices: readonly Choice[];
  /** `single` renders radios, `multiple` checkboxes. */
  type?: 'single' | 'multiple';
  defaultValue?: readonly string[];
  /** `compact`: short centred cards (levels, minutes); `large`: taller cards with icons. */
  size?: 'compact' | 'large';
}

/**
 * Native radios or checkboxes styled as selectable cards. Being real inputs inside a fieldset,
 * they get arrow-key navigation, form submission and screen reader semantics for free.
 */
export function ChoiceGroup({
  name,
  legend,
  legendExtra,
  hint,
  choices,
  type = 'single',
  defaultValue = [],
  size = 'compact',
}: ChoiceGroupProps) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <fieldset className={styles.group} aria-describedby={hintId}>
      {/* The legend must stay the fieldset's first child to name the group. */}
      <legend className={styles.legend}>{legend}</legend>
      {legendExtra}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      <div className={`${styles.choices} ${styles[size]}`}>
        {choices.map((choice) => (
          <label key={choice.value} className={styles.choice}>
            <input
              className={styles.input}
              type={type === 'single' ? 'radio' : 'checkbox'}
              name={name}
              value={choice.value}
              defaultChecked={defaultValue.includes(choice.value)}
            />
            {choice.icon && (
              <span className={styles.icon} aria-hidden="true">
                {choice.icon}
              </span>
            )}
            <span className={styles.label}>{choice.label}</span>
            {/* The space keeps "A1 Beginner" two words in the accessible name; grid hides it. */}
            {choice.detail && (
              <>
                {' '}
                <span className={styles.detail}>{choice.detail}</span>
              </>
            )}
            {size === 'large' && <CircleCheck className={styles.check} aria-hidden="true" />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
