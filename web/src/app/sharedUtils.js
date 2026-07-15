import { weekDays } from './availability'

const ADMIN_KEY_STORAGE_KEY = 'admin_api_key'
const purchaseCodePattern = /^cs_(test|live)_[A-Za-z0-9]+$/

export async function parseApiResponse(response) {
  const payload = await response.json()

  if (!response.ok || payload.ok === false) {
    const message = payload?.error?.message || 'Request failed'
    throw new Error(message)
  }

  return payload
}

export const inputClassName =
  'w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100'

export const primaryButtonClassName =
  'inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

export const secondaryButtonClassName =
  'inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

export { weekDays }

export function getStoredAdminKey() {
  try {
    return sessionStorage.getItem(ADMIN_KEY_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredAdminKey(value) {
  try {
    const cleaned = String(value || '').trim()
    if (!cleaned) {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE_KEY)
      return
    }
    sessionStorage.setItem(ADMIN_KEY_STORAGE_KEY, cleaned)
  } catch {
    return
  }
}

export function isValidPurchaseCode(value) {
  return purchaseCodePattern.test(String(value || '').trim())
}
