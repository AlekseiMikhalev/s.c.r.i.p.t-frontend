interface LogoProps {
  className?: string;
}

/** The S.C.R.I.P.T. mark: a rounded play symbol. Decorative; the link around it has the name. */
export function Logo({ className }: LogoProps) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        d="M9 7.5v25a2 2 0 0 0 3 1.7l21-12.5a2 2 0 0 0 0-3.4L12 5.8a2 2 0 0 0-3 1.7Z"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M9 7.5v25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
