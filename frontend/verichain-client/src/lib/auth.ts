type AuthStorageShape = {
  accessToken?: string
  tokenType?: string
  expiresIn?: number
  role?: string
  user?: {
    username?: string
    fullName?: string
    email?: string
    roles?: string[]
    facilityId?: number | null
  }
}

function parseAuth(raw: string | null): AuthStorageShape | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AuthStorageShape
    return parsed
  } catch {
    return null
  }
}

export function getStoredAuth(): AuthStorageShape | null {
  const session = parseAuth(sessionStorage.getItem('vc_auth'))
  if (session?.accessToken) return session

  const local = parseAuth(localStorage.getItem('vc_auth'))
  if (local?.accessToken) return local

  return null
}

export function getAuthorizationHeader(): string | null {
  const auth = getStoredAuth()
  if (!auth?.accessToken) return null
  const tokenType = auth.tokenType || 'Bearer'
  return `${tokenType} ${auth.accessToken}`
}

export function authHeaders(extra: HeadersInit = {}): HeadersInit {
  const headers = new Headers(extra)
  const authorization = getAuthorizationHeader()
  if (authorization) {
    headers.set('Authorization', authorization)
  }
  return headers
}

export function clearStoredAuth(): void {
  sessionStorage.removeItem('vc_auth')
  localStorage.removeItem('vc_auth')
}

export function handleUnauthorized(): void {
  clearStoredAuth()
  if (typeof window === 'undefined') return
  if (window.location.pathname === '/login') return
  window.location.replace('/login')
}
