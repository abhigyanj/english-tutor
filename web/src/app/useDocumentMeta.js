import { useEffect } from 'react'

const SITE_NAME = 'English Conversation Practice'
const DEFAULT_DESCRIPTION =
    'Affordable private English tutoring sessions online. Book 1-on-1 conversation practice with qualified tutors and build real speaking confidence.'

/**
 * Sets document.title and updates the meta description tag on mount.
 * Falls back to site-wide defaults when arguments are omitted.
 *
 * @param {string} [title] - Page-specific title (appended with site name)
 * @param {string} [description] - Page-specific meta description
 */
export function useDocumentMeta(title, description) {
    useEffect(() => {
        document.title = title ? `${title} — ${SITE_NAME}` : `${SITE_NAME} — Affordable Private English Tutoring Online`

        const metaDescription = document.querySelector('meta[name="description"]')
        if (metaDescription) {
            metaDescription.setAttribute('content', description || DEFAULT_DESCRIPTION)
        }
    }, [title, description])
}
