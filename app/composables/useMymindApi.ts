import { createMymindApi, type MymindApi } from '~/lib/api'

// The single accessor for the shared backend. Reads `apiBase` from public runtime
// config and the caller's JWT from the session cookie, then builds a fresh Eden
// client. Isomorphic: on the server the cookie is read from the incoming request,
// so SSR fetches are scoped to the same user as the browser. Fail-closed is the
// server's job — an absent/expired JWT simply yields 401s the callers surface.
export function useMymindApi(): MymindApi {
  const { public: { apiBase } } = useRuntimeConfig()
  const token = useCookie<string | null>('mymind_jwt')
  return createMymindApi(apiBase, token.value ?? undefined)
}
