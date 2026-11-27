import type { ApiClient } from './contract'


/** Thrown when `VITE_API_MODE=live` but no live client exists yet. */
export class ApiNotAvailableError extends Error {
  readonly method: string
  constructor(method: string) {
    super(
      `API method "${method}" has no live implementation. The backend contract ` +
        'is not integrated yet — see docs/API-INTEGRATION.md.',
    )
    this.name = 'ApiNotAvailableError'
    this.method = method
  }
}

/**
 * A stand-in that satisfies `ApiClient` structurally, so the type check proves
 * the seam is sound, but refuses to fabricate a response.
 *
 * It is a path-aware proxy: `api.projects.list(...)` throws naming
 * "projects.list", not just "list". It resolves lazily so that merely
 * importing `api` never throws — only calling it does.
 */
function unavailable(path: string): unknown {
  return new Proxy(() => undefined, {
    get: (_target, prop: string) => {
      if (prop === 'then') return undefined // not thenable; avoids await traps
      return unavailable(path ? `${path}.${prop}` : prop)
    },
    // Reject rather than throw: queryFns and event handlers await these
    // calls, and a rejected promise flows through the app's normal error
    // path instead of escaping the call site.
    apply: () => Promise.reject(new ApiNotAvailableError(path)),
  })
}

export const api: ApiClient = unavailable('') as ApiClient
export type { ApiClient }
