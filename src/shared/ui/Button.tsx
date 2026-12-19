import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './Button.module.css';

type Variant = 'primary' | 'glass';
type Size = 'md' | 'lg';

interface StyleProps {
  variant?: Variant;
  size?: Size;
  /** Leading icon, decorative. */
  icon?: ReactNode;
  /** Trailing icon, decorative. */
  trailingIcon?: ReactNode;
}

function classes({ variant = 'glass', size = 'md' }: StyleProps, className?: string) {
  return [styles.button, styles[variant], styles[size], className].filter(Boolean).join(' ');
}

function Content({ icon, trailingIcon, children }: StyleProps & { children: ReactNode }) {
  return (
    <>
      {icon && <span className={styles.icon}>{icon}</span>}
      <span>{children}</span>
      {trailingIcon && <span className={styles.icon}>{trailingIcon}</span>}
    </>
  );
}

type ButtonProps = StyleProps & ComponentProps<'button'>;

/** An action. For navigation use `ButtonLink`. */
export function Button({
  variant,
  size,
  icon,
  trailingIcon,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={classes({ variant, size }, className)} {...props}>
      <Content icon={icon} trailingIcon={trailingIcon}>
        {children}
      </Content>
    </button>
  );
}

type ButtonLinkProps = StyleProps & ComponentProps<typeof Link>;

/** Navigation styled as a button. */
export function ButtonLink({
  variant,
  size,
  icon,
  trailingIcon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={classes({ variant, size }, className)} {...props}>
      <Content icon={icon} trailingIcon={trailingIcon}>
        {children}
      </Content>
    </Link>
  );
}
