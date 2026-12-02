"use client"

import * as React from "react"
import { breakpoints, type SizeClass, type SizeClassValue } from "./breakpoints"

/** A size class and whether it has been measured yet. Before then it's the server value, regular. */
type SizeClassState = { sizeClass: SizeClass; resolved: boolean }

/** `horizontal` measures only the width and takes the height class from above; `both` measures both. */
type SizeClassAxis = "horizontal" | "both"

type SizeClassBoundaryOptions = { axis?: SizeClassAxis }

const cache = new Map<string, SizeClass>()
function sizeClass(horizontal: SizeClassValue, vertical: SizeClassValue): SizeClass {
  const key = `${horizontal} ${vertical}`
  let value = cache.get(key)
  if (!value) cache.set(key, (value = { horizontal, vertical }))
  return value
}

const REGULAR = sizeClass("regular", "regular")

// Media queries rather than innerWidth, so the hook agrees with CSS at every width.
let queries: { source: typeof matchMedia; width: MediaQueryList; height: MediaQueryList } | null = null
function viewportQueries() {
  if (queries?.source !== window.matchMedia) {
    queries = {
      source: window.matchMedia,
      width: window.matchMedia(`(min-width: ${breakpoints.regular}px)`),
      height: window.matchMedia(`(min-height: ${breakpoints.regularHeight}px)`),
    }
  }
  return queries
}

function subscribeViewport(onChange: () => void) {
  const { width, height } = viewportQueries()
  width.addEventListener("change", onChange)
  height.addEventListener("change", onChange)
  return () => {
    width.removeEventListener("change", onChange)
    height.removeEventListener("change", onChange)
  }
}

function viewportSizeClass() {
  const { width, height } = viewportQueries()
  return sizeClass(width.matches ? "regular" : "compact", height.matches ? "regular" : "compact")
}

const serverSizeClass = () => REGULAR
const subscribeNothing = () => () => {}
const onClient = () => true
const onServer = () => false

const SizeClassContext = React.createContext<SizeClassState | null>(null)

function useViewportSizeClass(): SizeClassState {
  const value = React.useSyncExternalStore(subscribeViewport, viewportSizeClass, serverSizeClass)
  const resolved = React.useSyncExternalStore(subscribeNothing, onClient, onServer)
  return React.useMemo(() => ({ sizeClass: value, resolved }), [value, resolved])
}

/**
 * The size class and whether it's been measured. For components that must not act on the
 * server's guess, such as a default that applies once.
 */
function useSizeClassState(): SizeClassState {
  const boundary = React.useContext(SizeClassContext)
  const viewport = useViewportSizeClass()
  return boundary ?? viewport
}

/**
 * The size class of the nearest boundary, or of the viewport when there's none. On the server
 * and during hydration it's regular in both directions; it updates before the first client paint
 * after that.
 */
function useSizeClass(): SizeClass {
  return useSizeClassState().sizeClass
}

function contentBox(element: HTMLElement) {
  const style = getComputedStyle(element)
  return {
    width: element.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0),
    height: element.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0),
  }
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

/**
 * Makes an element a size-class boundary: measures its content box with a ResizeObserver, writes
 * `data-size-class` and `data-vertical-size-class` on it, and returns the state to hand to
 * `<SizeClassProvider value={…}>` around its children.
 */
function useSizeClassBoundary(
  ref: React.RefObject<HTMLElement | null>,
  { axis = "horizontal" }: SizeClassBoundaryOptions = {}
): SizeClassState {
  const parent = useSizeClassState()
  const [size, setSize] = React.useState<{ horizontal: SizeClassValue; vertical: SizeClassValue } | null>(null)

  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const update = (width: number, height: number) => {
      const horizontal = width >= breakpoints.regular ? "regular" : "compact"
      const vertical = height >= breakpoints.regularHeight ? "regular" : "compact"
      setSize((current) =>
        current?.horizontal === horizontal && current.vertical === vertical ? current : { horizontal, vertical }
      )
    }
    // Measure now so the first paint is already right; the observer keeps it right after that.
    const first = contentBox(element)
    update(first.width, first.height)
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) update(entry.contentRect.width, entry.contentRect.height)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  const horizontal = size?.horizontal ?? parent.sizeClass.horizontal
  const vertical = axis === "both" && size ? size.vertical : parent.sizeClass.vertical
  const resolved = size !== null && (axis === "both" || parent.resolved)
  const value = sizeClass(horizontal, vertical)

  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element || !size) return
    element.setAttribute("data-size-class", value.horizontal)
    element.setAttribute("data-vertical-size-class", value.vertical)
  }, [ref, size, value])

  return React.useMemo(() => ({ sizeClass: value, resolved }), [value, resolved])
}

/** Hands a boundary's size class to everything inside it. */
function SizeClassProvider({ value, children }: { value: SizeClassState; children?: React.ReactNode }) {
  return <SizeClassContext.Provider value={value}>{children}</SizeClassContext.Provider>
}

export { SizeClassProvider, useSizeClass, useSizeClassBoundary, useSizeClassState }
export type { SizeClassAxis, SizeClassBoundaryOptions, SizeClassState }
