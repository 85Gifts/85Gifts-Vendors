"use client"

import { useEffect } from "react"
import { redirectToLogin } from "@/lib/authRedirect"

const SKIPPED_API_PREFIXES = [
  "/api/login",
  "/api/admin/login",
  "/api/register",
  "/api/logout",
  "/api/admin/logout",
  "/api/forgot-password",
  "/api/reset-password",
  "/api/verify-email",
  "/api/auth/",
  "/api/reseller/auth/",
]

function shouldSkip(url: URL) {
  return SKIPPED_API_PREFIXES.some(
    (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
  )
}

/**
 * Watches same-origin API responses for 401s so an expired vendor or admin
 * session sends the user back to the correct login page, even when a page
 * fetches directly instead of going through the shared API clients.
 */
export function AuthSessionGuard({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const originalFetch = window.fetch

    const wrappedFetch: typeof window.fetch = async (input, init) => {
      const response = await originalFetch(input, init)

      if (response.status === 401) {
        try {
          const requestUrl =
            typeof input === "string"
              ? input
              : input instanceof URL
                ? input.toString()
                : input.url
          const url = new URL(requestUrl, window.location.origin)
          if (
            url.origin === window.location.origin &&
            url.pathname.startsWith("/api/") &&
            !shouldSkip(url)
          ) {
            redirectToLogin()
          }
        } catch {
          // Ignore malformed URLs and let the caller handle the response.
        }
      }

      return response
    }

    window.fetch = wrappedFetch
    return () => {
      if (window.fetch === wrappedFetch) {
        window.fetch = originalFetch
      }
    }
  }, [])

  return <>{children}</>
}
