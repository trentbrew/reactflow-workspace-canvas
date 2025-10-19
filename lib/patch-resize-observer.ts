// Runs at module import time in the browser.
// Defers ResizeObserver callbacks to the next animation frame to avoid
// "ResizeObserver loop completed with undelivered notifications." surfacing as uncaught errors.
if (typeof window !== "undefined") {
  const w = window as any
  const OriginalRO: typeof ResizeObserver | undefined = w.ResizeObserver
  if (OriginalRO && !(OriginalRO as any).__patched) {
    class ResizeObserverPatched {
      private _inner: ResizeObserver
      constructor(cb: ResizeObserverCallback) {
        const wrapped: ResizeObserverCallback = (entries, observer) => {
          // break sync layout/re-measure cycles
          requestAnimationFrame(() => {
            try {
              cb(entries, observer)
            } catch {
              // swallow benign errors from userland callbacks
            }
          })
        }
        this._inner = new OriginalRO(wrapped)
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
  }
}
