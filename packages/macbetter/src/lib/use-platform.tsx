"use client"

import * as React from "react"

type Platform = "macos" | "ipados" | "ios"

const PlatformContext = React.createContext<Platform | null>(null)

function asPlatform(value: string | null | undefined): Platform | null {
  return value === "macos" || value === "ipados" || value === "ios" ? value : null
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-platform"], subtree: true })
  return () => observer.disconnect()
}

/**
 * Tells `usePlatform()` the platform of a subtree without a ref. A component that sets
 * `data-platform` on an element (a device frame, a preview) wraps its children in this.
 */
function PlatformProvider({ platform, children }: { platform: Platform; children?: React.ReactNode }) {
  return <PlatformContext.Provider value={platform}>{children}</PlatformContext.Provider>
}

/**
 * The platform the component renders as: the nearest `data-platform`, updated when it changes.
 * Pass a ref to read it from that element's ancestors, which also finds a platform set by plain
 * markup. Without one it reads the nearest `PlatformProvider`, then `<html>`. On the server and
 * during hydration it's the provider's platform or `macos`.
 */
function usePlatform(ref?: React.RefObject<Element | null>): Platform {
  const provided = React.useContext(PlatformContext)
  const read = React.useCallback((): Platform => {
    const element = ref?.current
    if (element) {
      const found = asPlatform(element.closest("[data-platform]")?.getAttribute("data-platform"))
      if (found) return found
    }
    return provided ?? asPlatform(document.documentElement.getAttribute("data-platform")) ?? "macos"
  }, [ref, provided])
  const server = React.useCallback(() => provided ?? "macos", [provided])
  return React.useSyncExternalStore(subscribe, read, server)
}

export { PlatformProvider, usePlatform }
