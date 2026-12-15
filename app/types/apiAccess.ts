export interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

export type ApiScope = 'catalog:read' | 'orders:read' | 'orders:write'
export type ApplicationStatus = 'active' | 'suspended'
export type ApiKeyStatus = 'active' | 'revoked' | 'expired'

export interface ApiApplication {
  id: string
  name: string
  description: string
  status: ApplicationStatus
  scopes: ApiScope[]
  /** Read-only, shown to the vendor. */
  rateLimitPerMinute: number
  activeKeyCount?: number
  createdAt: string
  updatedAt: string
}

export interface AdminApiApplication extends ApiApplication {
  vendorId: string
}

export interface ApiKey {
  id: string
  applicationId: string
  name: string
  /** e.g. "85g_ab12cd34". Safe to display. */
  prefix: string
  scopes: ApiScope[]
  status: ApiKeyStatus
  lastUsedAt: string | null
  expiresAt: string | null
  revokedAt: string | null
  createdAt: string
}

export interface CreateApplicationBody {
  name: string
  description?: string
  /** Omitted means catalog:read only. */
  scopes?: ApiScope[]
}

export type UpdateApplicationBody = Partial<CreateApplicationBody>

export interface CreateKeyBody {
  name: string
  expiresAt?: string
  /** Subset of the application's scopes. Omitted means all of them. */
  scopes?: ApiScope[]
}

export interface CreatedKeyResponse {
  key: ApiKey
  /** Full key. Returned once and never retrievable again. */
  secret: string
  message: string
}

export interface ApplicationDetail {
  application: ApiApplication
  keys: ApiKey[]
}

export interface AdminApplicationListQuery {
  page?: number
  limit?: number
  vendorId?: string
  status?: ApplicationStatus
}

export const MAX_APPLICATIONS_PER_VENDOR = 10
export const MAX_ACTIVE_KEYS_PER_APPLICATION = 5
