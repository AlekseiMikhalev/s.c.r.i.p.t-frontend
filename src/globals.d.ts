/** True when the dev server or a `--mode mock` build serves `/api` from the MSW mock backend. */
declare const __API_MOCKING__: boolean;

interface ImportMetaEnv {
  /** Root-relative path (same-origin, the default `/api/v1`) or https URL of the FastAPI backend. */
  readonly VITE_API_BASE_URL?: string;
}
