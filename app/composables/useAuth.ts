// Session seam. The shared mymind-api is the only thing that can mint a Surreal
// JWT (thin clients hold no DB handle), so login/signup POST credentials to
// `/v1/auth/*` and we persist the returned token. The JWT *is* the whole auth
// state — every subsequent request carries it as a Bearer header (see
// useMymindApi). The email is kept alongside purely to label the Settings screen.
const COOKIE_OPTS = { maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' as const, path: '/' }

export function useAuth() {
  const token = useCookie<string | null>('mymind_jwt', COOKIE_OPTS)
  const email = useCookie<string | null>('mymind_email', COOKIE_OPTS)
  const api = useMymindApi()
  const isAuthenticated = computed(() => !!token.value)

  async function signin(em: string, password: string) {
    const { data, error } = await api.v1.auth.signin.post({ email: em, password })
    if (error || !data) throw new Error('Invalid email or password')
    token.value = data.token
    email.value = em
  }

  async function signup(em: string, password: string) {
    const { data, error } = await api.v1.auth.signup.post({ email: em, password })
    if (error || !data) throw new Error('Could not sign up — that email may already exist')
    token.value = data.token
    email.value = em
  }

  function signout() {
    token.value = null
    email.value = null
  }

  return { token, email, isAuthenticated, signin, signup, signout }
}
