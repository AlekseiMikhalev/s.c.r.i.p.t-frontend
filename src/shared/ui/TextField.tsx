import { type ComponentProps, type ReactNode, useId } from 'react';
import styles from './TextField.module.css';

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'placeholder'> {
  label: string;
  /** Decorative leading icon. */
  icon?: ReactNode;
  /** Validation message; marks the input invalid and is announced with it. */
  error?: string;
  /** Control rendered inside the field's right edge, e.g. a "show password" toggle. */
  trailing?: ReactNode;
}

/**
 * A glass pill input. The design shows the label as the placeholder only, so the label is
 * visually hidden but still the accessible name, and stays as the placeholder text.
 */
export function TextField({ label, icon, error, trailing, className, ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={`${styles.field} ${className ?? ''}`}>
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <div className={styles.control} data-invalid={error ? true : undefined}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          id={id}
          className={styles.input}
          placeholder={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {trailing}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
