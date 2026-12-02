"use client"

import { announce, ariaKeyshortcuts, matchesShortcut } from "@ui-sdk/core"
import { rubberBand } from "@ui-sdk/core/gesture"
import * as React from "react"
import { join } from "../lib/cx"
import { ActivityIndicator } from "./activity-indicator"

type PullToRefreshProps = React.ComponentProps<"div"> & {
  /** Runs when someone pulls past the threshold or presses the shortcut. Return a promise; the spinner turns until it settles. */
  onRefresh?: () => unknown
  /** A shortcut that refreshes while focus is inside, like `"mod+r"`. `null` turns it off. */
  refreshShortcut?: string | null
  /** What screen readers hear when a refresh starts. */
  refreshLabel?: string
}

// How far the content has to come down before a refresh starts, and where it rests while one runs.
const threshold = 64
const hold = 56

function scrollerOf(el: HTMLElement): HTMLElement {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") return node
  }
  return (el.ownerDocument.scrollingElement as HTMLElement | null) ?? el.ownerDocument.documentElement
}

/**
 * SwiftUI's `.refreshable`: pull the content down from the top to refresh it.
 * The spinner fills in spoke by spoke as you pull and turns while `onRefresh`'s
 * promise is pending. Touch only; with a keyboard, `refreshShortcut` does the same.
 */
function PullToRefresh({
  onRefresh,
  refreshShortcut = "mod+r",
  refreshLabel = "Refreshing",
  className,
  children,
  ...props
}: PullToRefreshProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [refreshing, setRefreshing] = React.useState(false)
  const busy = React.useRef(false)
  const touching = React.useRef(false)
  const latest = React.useRef({ onRefresh, refreshLabel })
  latest.current = { onRefresh, refreshLabel }

  const settled = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  // The content is only translated while it's pulled, so at rest it doesn't become a containing block for fixed descendants.
  const place = React.useCallback((offset: number, progress: number) => {
    const el = ref.current
    if (!el) return
    clearTimeout(settled.current)
    if (offset > 0) el.setAttribute("data-pulled", "")
    el.style.setProperty("--mb-pull", `${offset}px`)
    el.style.setProperty("--mb-pull-progress", String(progress))
    if (offset === 0) settled.current = setTimeout(() => el.removeAttribute("data-pulled"), 700)
  }, [])

  const refresh = React.useCallback(async () => {
    const run = latest.current.onRefresh
    if (busy.current || !run) return
    busy.current = true
    setRefreshing(true)
    if (!touching.current) place(hold, 1)
    announce(latest.current.refreshLabel)
    try {
      await run()
    } finally {
      busy.current = false
      setRefreshing(false)
      if (!touching.current) place(0, 0)
    }
  }, [place])

  const enabled = onRefresh !== undefined
  // Inside a ScrollView the shortcut also works with focus on the view itself.
  React.useEffect(() => {
    const el = ref.current
    if (!el || !enabled || !refreshShortcut) return
    const target = el.closest<HTMLElement>(".mb-scroll-view-viewport") ?? el
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !matchesShortcut(event, refreshShortcut)) return
      event.preventDefault()
      void refresh()
    }
    target.addEventListener("keydown", onKeyDown)
    return () => target.removeEventListener("keydown", onKeyDown)
  }, [enabled, refreshShortcut, refresh])

  // Set after hydration: the shortcut's name depends on the platform, which the server can't see.
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (enabled && refreshShortcut) el.setAttribute("aria-keyshortcuts", ariaKeyshortcuts(refreshShortcut))
    else el.removeAttribute("aria-keyshortcuts")
  }, [enabled, refreshShortcut])

  React.useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let scroller: HTMLElement = el
    let startX = 0
    let startY = 0
    let tracking = false
    let pulling = false

    const onStart = (event: TouchEvent) => {
      touching.current = true
      const platform = el.closest("[data-platform]")?.getAttribute("data-platform") ?? "macos"
      tracking = event.touches.length === 1 && !busy.current && platform !== "macos"
      if (!tracking) return
      scroller = scrollerOf(el)
      tracking = scroller.scrollTop <= 0
      pulling = false
      startX = event.touches[0]!.clientX
      startY = event.touches[0]!.clientY
    }

    const onMove = (event: TouchEvent) => {
      if (!tracking) return
      const touch = event.touches[0]!
      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      if (!pulling) {
        if (dy < -4 || (Math.abs(dx) > 8 && Math.abs(dx) > dy)) tracking = false
        if (!tracking || dy < 6) return
        // Once the browser has started scrolling it won't let go of the touch; leave that one to it.
        if (scroller.scrollTop > 0 || !event.cancelable) {
          tracking = false
          return
        }
        pulling = true
        startY = touch.clientY
        el.setAttribute("data-pulling", "")
      }
      // Holding the touch here keeps the browser's own pull-to-refresh and bounce out of it.
      event.preventDefault()
      const offset = rubberBand(Math.max(0, touch.clientY - startY), scroller.clientHeight || 600)
      place(offset, Math.min(1, offset / threshold))
      if (offset >= threshold) void refresh()
    }

    const onEnd = (event: TouchEvent) => {
      if (event.touches.length > 0) return
      touching.current = false
      tracking = false
      if (!pulling) return
      pulling = false
      el.removeAttribute("data-pulling")
      place(busy.current ? hold : 0, busy.current ? 1 : 0)
    }

    el.addEventListener("touchstart", onStart, { passive: true })
    el.addEventListener("touchmove", onMove, { passive: false })
    el.addEventListener("touchend", onEnd)
    el.addEventListener("touchcancel", onEnd)
    return () => {
      el.removeEventListener("touchstart", onStart)
      el.removeEventListener("touchmove", onMove)
      el.removeEventListener("touchend", onEnd)
      el.removeEventListener("touchcancel", onEnd)
    }
  }, [enabled, place, refresh])

  return (
    <div
      ref={ref}
      aria-busy={refreshing || undefined}
      data-refreshing={refreshing ? "" : undefined}
      className={join("mb-pull-to-refresh", className)}
      {...props}
    >
      {enabled ? (
        <div className="mb-pull-to-refresh-indicator" aria-hidden="true">
          <ActivityIndicator />
        </div>
      ) : null}
      <div className="mb-pull-to-refresh-content">{children}</div>
    </div>
  )
}

export { PullToRefresh }
export type { PullToRefreshProps }
