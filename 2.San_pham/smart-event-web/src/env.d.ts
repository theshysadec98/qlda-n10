/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `mock` (default: in-browser demo data) or `http` (the Spring Boot backend). */
  readonly VITE_API_MODE?: string
  /** Backend base URL in http mode, default `http://localhost:8080/api/v1`. */
  readonly VITE_API_BASE_URL?: string
  /** Tests only: when set, the contract suite also runs against this running backend. */
  readonly CONTRACT_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
