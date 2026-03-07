const REFERRAL_STORAGE_KEY = 'referral_code'
const MY_REFERRAL_STORAGE_KEY = 'my_referral_code'

/**
 * Captures a referral code from the URL query string (?ref=abc123)
 * and stores it in localStorage for later use in forms.
 */
export function captureReferralFromUrl() {
    try {
        const params = new URLSearchParams(window.location.search)
        const refCode = (params.get('ref') || '').trim()
        if (refCode) {
            localStorage.setItem(REFERRAL_STORAGE_KEY, refCode)

            // Clean the ref param from the URL without reload
            params.delete('ref')
            const cleanUrl = params.toString()
                ? `${window.location.pathname}?${params.toString()}`
                : window.location.pathname
            window.history.replaceState({}, '', cleanUrl)
        }
    } catch {
        // localStorage unavailable
    }
}

/**
 * Returns the stored referral code (from someone who referred this user), or empty string.
 */
export function getReferralCode() {
    try {
        return localStorage.getItem(REFERRAL_STORAGE_KEY) || ''
    } catch {
        return ''
    }
}

/**
 * Returns the user's own referral code (for sharing with others).
 * Generates one if it doesn't exist yet.
 */
export function getMyReferralCode() {
    try {
        let code = localStorage.getItem(MY_REFERRAL_STORAGE_KEY)
        if (!code) {
            code = generateReferralCode()
            localStorage.setItem(MY_REFERRAL_STORAGE_KEY, code)
        }
        return code
    } catch {
        return generateReferralCode()
    }
}

function generateReferralCode() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID().split('-')[0]
    }
    return Math.random().toString(36).substring(2, 10)
}
