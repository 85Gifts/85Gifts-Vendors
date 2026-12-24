import type { LogisticsQuote, LogisticsState } from '@/app/types/adminOrder'

const PREVIEW = process.env.NEXT_PUBLIC_ADMIN_PREVIEW === 'true'

const PREVIEW_STATES: LogisticsState[] = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
].map((name) => ({ name, country: 'NG' }))

async function publicRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.message || 'Request failed')
  }
  return (data?.data ?? data) as T
}

export async function fetchLogisticsStates(
  provider = 'fez'
): Promise<LogisticsState[]> {
  if (PREVIEW) return PREVIEW_STATES
  const payload = await publicRequest<{ states?: LogisticsState[] }>(
    `/api/public/logistics/states?provider=${encodeURIComponent(provider)}`
  )
  return Array.isArray(payload?.states) ? payload.states : []
}

export async function quoteLogistics(input: {
  pickupState: string
  dropoffState: string
  weightKg: number
}): Promise<LogisticsQuote> {
  if (PREVIEW) {
    const sameState = input.pickupState === input.dropoffState
    return {
      provider: 'fez',
      currency: 'NGN',
      amount: (sameState ? 2500 : 4500) + input.weightKg * 400,
      eta: sameState ? '1 - 3 day(s)' : '2 - 5 day(s)',
    }
  }

  return publicRequest<LogisticsQuote>('/api/public/logistics/quote', {
    method: 'POST',
    body: JSON.stringify({
      pickup: { state: input.pickupState },
      dropoff: { state: input.dropoffState },
      weightKg: input.weightKg,
    }),
  })
}
