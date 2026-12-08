import { requestJson } from '@/lib/apiErrors'
import type {
  ApiApplication,
  ApiKey,
  ApplicationDetail,
  CreateApplicationBody,
  CreateKeyBody,
  CreatedKeyResponse,
  UpdateApplicationBody,
} from '@/app/types/apiAccess'

const BASE = '/api/developer/applications'

/** Vendor dashboard client. Manages applications and keys; never uses a key. */
export const apiAccessApi = {
  listApplications: async (): Promise<ApiApplication[]> => {
    const data = await requestJson<{ applications: ApiApplication[] }>(BASE)
    return data.applications ?? []
  },

  createApplication: async (body: CreateApplicationBody): Promise<ApiApplication> => {
    const data = await requestJson<{ application: ApiApplication }>(BASE, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    return data.application
  },

  getApplication: (applicationId: string): Promise<ApplicationDetail> =>
    requestJson<ApplicationDetail>(`${BASE}/${encodeURIComponent(applicationId)}`),

  updateApplication: async (
    applicationId: string,
    body: UpdateApplicationBody
  ): Promise<ApiApplication> => {
    const data = await requestJson<{ application: ApiApplication }>(
      `${BASE}/${encodeURIComponent(applicationId)}`,
      { method: 'PATCH', body: JSON.stringify(body) }
    )
    return data.application
  },

  deleteApplication: async (applicationId: string): Promise<void> => {
    await requestJson(`${BASE}/${encodeURIComponent(applicationId)}`, {
      method: 'DELETE',
    })
  },

  listKeys: async (applicationId: string): Promise<ApiKey[]> => {
    const data = await requestJson<{ keys: ApiKey[] }>(
      `${BASE}/${encodeURIComponent(applicationId)}/keys`
    )
    return data.keys ?? []
  },

  /** The returned `secret` is shown once. Do not store it. */
  createKey: (applicationId: string, body: CreateKeyBody): Promise<CreatedKeyResponse> =>
    requestJson<CreatedKeyResponse>(
      `${BASE}/${encodeURIComponent(applicationId)}/keys`,
      { method: 'POST', body: JSON.stringify(body) }
    ),

  revokeKey: async (applicationId: string, keyId: string): Promise<ApiKey> => {
    const data = await requestJson<{ key: ApiKey }>(
      `${BASE}/${encodeURIComponent(applicationId)}/keys/${encodeURIComponent(keyId)}`,
      { method: 'DELETE' }
    )
    return data.key
  },
}
