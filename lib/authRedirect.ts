let hasRedirectedToLogin = false

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/auth/",
  "/reset-password",
  "/verify-email",
  "/verifyEmail",
  "/admin/login",
]

const PUBLIC_PREFIXES = [
  "/events",
  "/event/",
  "/booking-success",
  "/storefronts",
  "/store/",
  "/order/",
  "/reseller-dashboard",
]

function isPublicPath(pathname: string) {
  if (pathname === "/") return true
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  )
}

export const redirectToLogin = () => {
  if (typeof window === "undefined") return

  const currentPath = window.location.pathname

  // Don't redirect if already on an auth page.
  if (AUTH_PATHS.some((path) => currentPath === path || currentPath.startsWith(path))) {
    return
  }
  
  // Don't redirect from public routes
  if (currentPath?.startsWith("/events") ||
      currentPath?.startsWith("/event/") ||
      currentPath === "/" ||
      currentPath === "/developer" ||
      currentPath?.startsWith("/developer/") ||
      currentPath?.startsWith("/booking-success") ||
      currentPath?.startsWith("/inventory/") ||
      currentPath?.startsWith("/dashboard") ||
      currentPath?.startsWith("/reseller-dashboard") ||
      currentPath?.startsWith("/admin")) {
    return
  }
  
  // Prevent multiple redirects

  // Don't redirect from public marketplace/storefront/order pages.
  if (isPublicPath(currentPath)) return

  if (hasRedirectedToLogin) return

  const target = currentPath.startsWith("/admin") ? "/admin/login" : "/login"
  if (currentPath === target) return

  hasRedirectedToLogin = true
  window.location.href = target

  // Reset flag after a delay to allow navigation.
  setTimeout(() => {
    hasRedirectedToLogin = false
  }, 1000)
}
