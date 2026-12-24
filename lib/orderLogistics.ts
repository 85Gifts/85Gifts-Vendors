import type {
  ApiFieldError,
  DispatchLogisticsBody,
  LogisticsPrefill,
  ShipmentContactSnapshot,
} from '@/app/types/adminOrder'

export interface DispatchFormState {
  pickup: ShipmentContactSnapshot
  dropoff: ShipmentContactSnapshot
  weightKg: string
  declaredValue: string
  itemDescription: string
  additionalDetails: string
  fragile: boolean
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const DISPATCH_FIELDS = new Set([
  'pickup.state',
  'pickup.address',
  'pickup.name',
  'pickup.phone',
  'pickup.email',
  'pickup.city',
  'dropoff.state',
  'dropoff.address',
  'dropoff.name',
  'dropoff.phone',
  'dropoff.email',
  'dropoff.city',
  'weightKg',
  'declaredValue',
  'itemDescription',
  'additionalDetails',
  'fragile',
])

function blankContact(): ShipmentContactSnapshot {
  return { state: '', address: '', name: '', phone: '', email: '', city: '' }
}

export function formFromPrefill(prefill?: LogisticsPrefill | null): DispatchFormState {
  const pickup = prefill?.pickup
  const dropoff = prefill?.dropoff
  return {
    pickup: {
      ...blankContact(),
      ...pickup,
      state: pickup?.state ?? '',
      address: pickup?.address ?? '',
      name: pickup?.name ?? '',
      phone: pickup?.phone ?? '',
      email: pickup?.email ?? '',
      city: pickup?.city ?? '',
    },
    dropoff: {
      ...blankContact(),
      ...dropoff,
      state: dropoff?.state ?? '',
      address: dropoff?.address ?? '',
      name: dropoff?.name ?? '',
      phone: dropoff?.phone ?? '',
      email: dropoff?.email ?? '',
      city: dropoff?.city ?? '',
    },
    weightKg: String(prefill?.weightKg ?? 1),
    declaredValue: String(prefill?.declaredValue ?? 0),
    itemDescription: prefill?.itemDescription ?? '',
    additionalDetails: prefill?.additionalDetails ?? '',
    fragile: Boolean(prefill?.fragile),
  }
}

function contactErrors(
  side: 'pickup' | 'dropoff',
  contact: ShipmentContactSnapshot
): ApiFieldError[] {
  const errors: ApiFieldError[] = []
  const address = contact.address.trim()
  const name = contact.name.trim()
  const phone = contact.phone.trim()
  const email = contact.email?.trim() ?? ''

  if (!contact.state.trim()) {
    errors.push({ field: `${side}.state`, message: 'Select a state' })
  }
  if (!address) {
    errors.push({ field: `${side}.address`, message: 'Enter an address' })
  } else if (address.length > 500) {
    errors.push({
      field: `${side}.address`,
      message: 'Address must be 500 characters or fewer',
    })
  }
  if (!name) {
    errors.push({ field: `${side}.name`, message: 'Enter a name' })
  } else if (name.length > 200) {
    errors.push({
      field: `${side}.name`,
      message: 'Name must be 200 characters or fewer',
    })
  }
  if (phone.length < 7 || phone.length > 30) {
    errors.push({
      field: `${side}.phone`,
      message: phone ? 'Phone must be 7–30 characters' : 'Enter a phone number',
    })
  }
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.push({ field: `${side}.email`, message: 'Enter a valid email' })
  }
  return errors
}

export function validateDispatchForm(form: DispatchFormState): ApiFieldError[] {
  const errors = [
    ...contactErrors('pickup', form.pickup),
    ...contactErrors('dropoff', form.dropoff),
  ]

  const weight = Number(form.weightKg)
  if (
    !form.weightKg.trim() ||
    !Number.isInteger(weight) ||
    weight < 1 ||
    weight > 1000
  ) {
    errors.push({
      field: 'weightKg',
      message: 'Enter a whole number from 1 to 1000',
    })
  }

  const declared = Number(form.declaredValue)
  if (
    form.declaredValue.trim() === '' ||
    !Number.isFinite(declared) ||
    declared < 0
  ) {
    errors.push({
      field: 'declaredValue',
      message: 'Enter a value of 0 or more',
    })
  }

  const description = form.itemDescription.trim()
  if (!description) {
    errors.push({ field: 'itemDescription', message: 'Enter a description' })
  } else if (description.length > 1000) {
    errors.push({
      field: 'itemDescription',
      message: 'Description must be 1000 characters or fewer',
    })
  }

  if (form.additionalDetails.trim().length > 500) {
    errors.push({
      field: 'additionalDetails',
      message: 'Additional details must be 500 characters or fewer',
    })
  }

  return errors
}

function compactContact(contact: ShipmentContactSnapshot): ShipmentContactSnapshot {
  const payload: ShipmentContactSnapshot = {
    state: contact.state.trim(),
    address: contact.address.trim(),
    name: contact.name.trim(),
    phone: contact.phone.trim(),
  }
  const email = contact.email?.trim()
  const city = contact.city?.trim()
  if (email) payload.email = email
  if (city) payload.city = city
  return payload
}

export function toDispatchBody(form: DispatchFormState): DispatchLogisticsBody {
  const details = form.additionalDetails.trim()
  return {
    provider: 'fez',
    pickup: compactContact(form.pickup),
    dropoff: compactContact(form.dropoff),
    weightKg: Number(form.weightKg),
    declaredValue: Number(form.declaredValue),
    itemDescription: form.itemDescription.trim(),
    ...(details ? { additionalDetails: details } : {}),
    fragile: form.fragile,
  }
}

export function fieldErrorMap(errors: ApiFieldError[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const error of errors) {
    const field = error.field.replace(/^(body|payload)\./, '')
    if (field) map[field] = error.message
  }
  return map
}

export function splitFieldErrors(errors: ApiFieldError[]): {
  fields: Record<string, string>
  extra: string[]
} {
  const fields: Record<string, string> = {}
  const extra: string[] = []
  for (const [field, message] of Object.entries(fieldErrorMap(errors))) {
    if (DISPATCH_FIELDS.has(field)) fields[field] = message
    else extra.push(message)
  }
  return { fields, extra }
}
