"use client"

import { useEffect } from "react"

/**
 * Suppresses benign Chrome ResizeObserver errors:
 * "ResizeObserver loop completed with undelivered notifications."
 * and "ResizeObserver loop limit exceeded"
 *
 * These can occur when UI updates trigger reflows while ResizeObserver
 * is measuring. We ignore them to prevent noisy uncaught errors.
 */
export default function ResizeObserverErrorSuppressor() {
  useEffect(() => {
    const shouldIgnore = (msg: string) =>
      msg?.includes("ResizeObserver loop completed with undelivered notifications.") ||
      msg?.includes("ResizeObserver loop limit exceeded")

    const onError = (e: ErrorEvent) => {
      const msg = e?.message || ""
      if (shouldIgnore(msg)) {
        e.preventDefault?.()
        e.stopImmediatePropagation?.()
      }
    }

    const onRejection = (e: PromiseRejectionEvent) => {
      const reason = e?.reason
      const msg = (reason && (reason.message || String(reason))) || ""
      if (shouldIgnore(msg)) {
        e.preventDefault?.()
        e.stopImmediatePropagation?.()
      }
    }

    // Patch console.error to silence noisy RO messages that sometimes show as "uncaught" in dev overlays
    const originalConsoleError = console.error
    console.error = (...args: any[]) => {
      try {
        const joined = args.map((a) => (typeof a === "string" ? a : a?.message || "")).join(" | ")
        if (shouldIgnore(joined)) return
      } catch {
        // noop
      }
      originalConsoleError(...args)
    }

    window.addEventListener("error", onError)
    window.addEventListener("unhandledrejection", onRejection)

    return () => {
      window.removeEventListener("error", onError)
      window.removeEventListener("unhandledrejection", onRejection)
      console.error = originalConsoleError
    }
  }, [])

  return null
}
