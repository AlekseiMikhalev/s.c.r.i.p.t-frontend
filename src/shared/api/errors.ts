export type ApiErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'payment_required'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation'
  | 'rate_limited'
  | 'server'
  | 'network'
  | 'timeout';

/** The backend answered with an error status, or could not be reached at all (`status` 0). */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly status: number;
  readonly code: ApiErrorCode;
  /** The backend's machine-readable reason (`detail.code`, e.g. `premium_required`), if any. */
  readonly reason: string | undefined;
  /** Field path (e.g. `email`, `profile.goal`) → message, from FastAPI 422 responses. */
  readonly fieldErrors: Readonly<Record<string, string>>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    options: { fieldErrors?: Record<string, string>; reason?: string; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.status = status;
    this.code = code;
    this.reason = options.reason;
    this.fieldErrors = options.fieldErrors ?? {};
  }
}

/** Why the plan blocks a request (402): a Premium-only episode or a used-up monthly allowance. */
export type UpgradeReason = 'premium_required' | 'plan_limit_reached';

export function upgradeReason(error: unknown): UpgradeReason | null {
  if (!(error instanceof ApiError) || error.status !== 402) return null;
  return error.reason === 'plan_limit_reached' ? 'plan_limit_reached' : 'premium_required';
}

/** The backend answered successfully but with a body that breaks the agreed contract. */
export class ApiContractError extends Error {
  override readonly name = 'ApiContractError';
  readonly path: string;

  constructor(path: string, message: string, options: { cause?: unknown } = {}) {
    super(`Unexpected response from ${path}: ${message}`, { cause: options.cause });
    this.path = path;
  }
}

export function codeFromStatus(status: number): ApiErrorCode {
  switch (status) {
    case 401:
      return 'unauthorized';
    case 402:
      return 'payment_required';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return 'conflict';
    case 422:
      return 'validation';
    case 429:
      return 'rate_limited';
    default:
      return status >= 500 ? 'server' : 'bad_request';
  }
}
