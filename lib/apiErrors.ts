import { redirectToLogin } from '@/lib/authRedirect'

export interface FieldError {
  field: string
  message: string
}

export interface NormalizedError {
  message: string
  code?: string
  fieldErrors: FieldError[]
}

/**
 * The backend returns errors in two shapes:
 * - Shape A: `{ success: false, message, code, errors? }` (validation and auth)
 * - Shape B: `{ success: false, error: { message, code } }` (business rules and /v1)
 * Our own proxy routes may also return `{ error: "text" }`.
 */
export function normalizeError(body: any): NormalizedError {
  if (body?.error && typeof body.error === 'object') {
    return {
      message: body.error.message ?? 'Request failed',
      code: body.error.code,
      fieldErrors: [],
    }
  }

  const fieldErrors: FieldError[] = Array.isArray(body?.errors)
    ? body.errors.filter(
        (item: any) => item && typeof item.field === 'string'
      )
    : []

  const message =
    body?.message ??
    (typeof body?.error === 'string' ? body.error : undefined) ??
    'Request failed'

  return { message, code: body?.code, fieldErrors }
}

export class ApiRequestError extends Error {
  status: number
  code?: string
  fieldErrors: FieldError[]
  body: any

  constructor(status: number, normalized: NormalizedError, body: any) {
    super(normalized.message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = normalized.code
    this.fieldErrors = normalized.fieldErrors
    this.body = body
  }
}

export function isApiRequestError(error: unknown): error is ApiRequestError {
  return error instanceof ApiRequestError
}

/** Message plus any field errors, ready for a toast or inline notice. */
export function describeError(error: unknown, fallback = 'Request failed'): string {
  if (isApiRequestError(error)) {
    if (error.fieldErrors.length > 0) {
      const fields = error.fieldErrors
        .map((item) => `${item.field}: ${item.message}`)
        .join('; ')
      return `${error.message} (${fields})`
    }
    return error.message || fallback
  }
  if (error instanceof Error) return error.message || fallback
  return fallback
}

export interface JsonRequestOptions extends RequestInit {
  /** Called on a 401 before the error is thrown. */
  onUnauthorized?: () => void
}

/** Fetches a same-origin proxy route and returns the unwrapped `data` payload. */
export async function requestJson<T = any>(
  url: string,
  options: JsonRequestOptions = {}
): Promise<T> {
  const { onUnauthorized, headers, ...init } = options

  let response: Response
  try {
    response = await fetch(url, {
      credentials: 'include',
      ...init,
      headers: {
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
    })
  } catch (error: any) {
    throw new ApiRequestError(
      0,
      { message: error?.message || 'Network error', fieldErrors: [] },
      null
    )
  }

  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401) (onUnauthorized ?? redirectToLogin)()
    throw new ApiRequestError(response.status, normalizeError(body), body)
  }

  return (body?.data ?? body) as T
}
