"use client"

import { useEffect } from "react"

/**
 * Patches window.ResizeObserver so callback runs in requestAnimationFrame,
 * avoiding synchronous re-measure feedback loops that can trigger:
 * "ResizeObserver loop completed with undelivered notifications."
 */
export default function ResizeObserverPatch() {
  useEffect(() => {
    const w = window as any
    const OriginalRO: typeof ResizeObserver | undefined = w.ResizeObserver
    if (!OriginalRO || (w.ResizeObserver as any).__patched) return

    class ResizeObserverPatched {
      private _inner: ResizeObserver

      constructor(cb: ResizeObserverCallback) {
        // Wrap the callback in rAF and guard errors
        this._inner = new OriginalRO((entries, observer) => {
          // schedule next frame to break sync layout cycles
          requestAnimationFrame(() => {
            try {
              cb(entries, observer)
            } catch {
              // swallow benign errors from userland callbacks
            }
          })
        })
      }

      observe(target: Element, options?: ResizeObserverOptions) {
        return this._inner.observe(target, options)
      }

      unobserve(target: Element) {
        return this._inner.unobserve(target)
      }

      disconnect() {
        return this._inner.disconnect()
      }
    }
    ;(ResizeObserverPatched as any).__patched = true
    w.ResizeObserver = ResizeObserverPatched as unknown as typeof ResizeObserver

    return () => {
      // restore original
      if (OriginalRO) w.ResizeObserver = OriginalRO
    }
  }, [])

  return null
}
