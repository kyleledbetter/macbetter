"use client"

import { announce } from "@ui-sdk/core"
import { createVelocityTracker, projectDistance, solveSpring } from "@ui-sdk/core/gesture"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import * as React from "react"
import { cx, join } from "../lib/cx"

const supportsScrollTimeline = () => typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()")

/** Marks the element that scrolls inside a `NavigationScreen` with `scroll={false}`: the bar follows it. */
const SCROLLER = "[data-navigation-scroller]"

/**
 * Browsers without scroll-driven animations (Safari before 26) get the bar's states from a scroll
 * listener. A screen that doesn't scroll itself follows the scroller its content marks.
 */
function useScrollFallback(ref: React.RefObject<HTMLElement | null>, enabled: boolean, own = true) {
  React.useEffect(() => {
    const root = ref.current
    // A screen that follows a marked scroller always uses the listener: a scroll timeline on a
    // scroller with nothing to scroll reads as finished, which would show the bar's material at rest.
    if (!enabled || !root || (own && supportsScrollTimeline())) return
    let frame = 0
    let scroller: HTMLElement | null = own ? root : root.querySelector<HTMLElement>(SCROLLER)
    const update = () => {
      frame = 0
      const top = scroller?.scrollTop ?? 0
      const large = root.querySelector<HTMLElement>(".mb-navigation-bar-large-title")
      // A hidden panel lays the title out at 0px; never call that "scrolled".
      const threshold = Math.max(1, large ? large.offsetHeight - 8 : 1)
      root.style.setProperty("--mb-navigation-offset", `${Math.max(0, top)}px`)
      root.toggleAttribute("data-scrolled", top > threshold)
    }
    const schedule = (event?: Event) => {
      // Scroll events don't bubble, but they reach a capturing ancestor, so a marked scroller the
      // content mounts later is still followed.
      if (!own && event?.target instanceof HTMLElement && event.target.matches(SCROLLER)) scroller = event.target
      else if (!own && event && event.target !== scroller) return
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    root.addEventListener("scroll", schedule, { passive: true, capture: !own })
    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener("scroll", schedule, { capture: !own })
    }
  }, [ref, enabled, own])
}

/* ---------------------------------------------------------------------------------------------- */
/* Stack                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

const ROOT = "\u0000root"
/** How far from the leading edge a swipe back may start, in CSS pixels. */
const EDGE = 24
/** Movement before the stack decides between a swipe back and a scroll. */
const SLOP = 8
const keyOf = (path: readonly string[]) => path.join("\u0001")
const isPrefix = (short: readonly string[], long: readonly string[]) => short.every((value, i) => long[i] === value)

type Phase = "idle" | "push" | "pop" | "drag"

type StackContextValue = {
  shown: readonly string[]
  swipeBack: boolean | undefined
  titles: ReadonlyMap<string, React.ReactNode>
  setTitle: (key: string, title: React.ReactNode) => void
  pop: () => void
}

type ScreenContextValue = {
  title: React.ReactNode
  previousTitle: React.ReactNode
  pop: (() => void) | undefined
}

const StackContext = React.createContext<StackContextValue | null>(null)
const ScreenContext = React.createContext<ScreenContextValue | null>(null)

type NavigationStackProps = React.ComponentProps<"div"> & {
  /**
   * The values of the screens pushed on the root, as in SwiftUI's `NavigationStack(path:)`.
   * With a path, each `NavigationScreen` is its own scroll view and the stack animates pushes and pops.
   */
  path?: readonly string[]
  /** Called with the shorter path when someone goes back with the back button, a swipe or ⌘[. */
  onPathChange?: (path: string[]) => void
  /** Swipe from the leading edge to go back. On by default on iOS and iPadOS, off on macOS. */
  swipeBack?: boolean
}

/**
 * The scroll view a navigation bar belongs to. Its scroll position drives the
 * bar: the material fades in and a large title collapses as content passes under.
 * Given a `path`, it holds a stack of `NavigationScreen`s instead and owns the
 * transitions between them, including the interactive swipe back.
 */
function NavigationStack(props: NavigationStackProps) {
  if (props.path !== undefined) return <PathStack {...props} path={props.path} />
  const { path: _path, onPathChange: _onPathChange, swipeBack: _swipeBack, ...rest } = props
  return <ScrollStack {...rest} />
}

function ScrollStack({ className, ref: forwardedRef, ...props }: React.ComponentProps<"div">) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(forwardedRef, () => ref.current as HTMLDivElement)
  useScrollFallback(ref, true)
  return <div {...props} ref={ref} className={join("mb-navigation-stack", className)} />
}

function prefersReducedMotion(el: Element) {
  if (typeof matchMedia === "undefined" || !matchMedia("(prefers-reduced-motion: reduce)").matches) return false
  return !el.ownerDocument.documentElement.matches('[data-motion="full"]')
}

/**
 * Something under the finger that wants this drag: a control that drags sideways, or a horizontal
 * scroller that can still scroll back toward the leading edge. A scroller already at its start
 * has nothing to do with the drag, so the swipe back takes it.
 */
function claimsHorizontalDrag(target: Element | null, boundary: Element) {
  for (let el = target; el && el !== boundary; el = el.parentElement) {
    if (el.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [draggable="true"], [data-swipe-back="off"]')) {
      return true
    }
    const style = getComputedStyle(el)
    if (style.touchAction === "none" || (style.touchAction.includes("pan-x") && !style.touchAction.includes("pan-y"))) return true
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(style.overflowX) && Math.abs(el.scrollLeft) > 0.5) return true
  }
  return false
}

function PathStack({
  path,
  onPathChange,
  swipeBack,
  className,
  children,
  onKeyDown,
  ref: forwardedRef,
  ...props
}: NavigationStackProps & { path: readonly string[] }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(forwardedRef, () => ref.current as HTMLDivElement)

  // `shown` trails `path` while a pop animates, so the leaving screen stays on the page.
  const [shown, setShown] = React.useState<readonly string[]>(path)
  const [titles, setTitles] = React.useState<ReadonlyMap<string, React.ReactNode>>(() => new Map())
  const shownRef = React.useRef(shown)
  shownRef.current = shown
  const onPathChangeRef = React.useRef(onPathChange)
  onPathChangeRef.current = onPathChange

  const phase = React.useRef<Phase>("idle")
  const progress = React.useRef(0)
  const frame = React.useRef(0)
  /** The path this stack asked for after a pop, so its arrival doesn't animate again. */
  const committed = React.useRef<string | null>(null)
  /** What had focus on each level when a screen was pushed over it. */
  const focusMemory = React.useRef(new Map<number, HTMLElement>())
  const afterShown = React.useRef<(() => void) | null>(null)

  const setTitle = React.useCallback((key: string, title: React.ReactNode) => {
    setTitles((current) => {
      if (current.get(key) === title) return current
      const next = new Map(current)
      if (title === undefined) next.delete(key)
      else next.set(key, title)
      return next
    })
  }, [])

  const setProgress = React.useCallback((value: number) => {
    progress.current = value
    ref.current?.style.setProperty("--mb-navigation-progress", String(Math.round(value * 10000) / 10000))
  }, [])

  const begin = React.useCallback((next: Exclude<Phase, "idle">) => {
    phase.current = next
    ref.current?.setAttribute("data-transition", next)
  }, [])

  const end = React.useCallback(() => {
    cancelAnimationFrame(frame.current)
    phase.current = "idle"
    setProgress(0)
    ref.current?.removeAttribute("data-transition")
  }, [setProgress])

  /** Settles the progress on `target`, continuing from `velocity` (px/ms toward popping). */
  const settle = React.useCallback(
    (target: 0 | 1, velocity: number, done: () => void) => {
      const stack = ref.current
      cancelAnimationFrame(frame.current)
      if (!stack) return done()
      const width = stack.getBoundingClientRect().width || 1
      const from = progress.current
      const start = performance.now()
      let step: (elapsed: number) => [number, boolean]
      if (prefersReducedMotion(stack)) {
        // A cross-fade, not a slide: linear and short.
        const duration = 220 * Math.abs(target - from)
        step = (t) => (t >= duration ? [target, true] : [from + (target - from) * (t / duration), false])
      } else {
        const spring = solveSpring(0.42, 1, (from - target) * width, velocity)
        step = (t) => {
          const offset = spring.position(t)
          const settled = (Math.abs(offset) < 0.5 && Math.abs(spring.velocity(t)) < 0.05) || t > 1200
          return settled ? [target, true] : [target + offset / width, false]
        }
      }
      const tick = (now: number) => {
        const [value, finished] = step(now - start)
        setProgress(Math.min(1, Math.max(0, value)))
        if (finished) done()
        else frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [setProgress]
  )

  const screens = React.useCallback(() => {
    const stack = ref.current
    if (!stack) return { top: null, below: null }
    const own = [...stack.querySelectorAll<HTMLElement>(".mb-navigation-screen")].filter(
      (screen) => screen.closest(".mb-navigation-stack") === stack
    )
    return {
      top: own.find((screen) => screen.dataset.position === "top") ?? null,
      below: own.find((screen) => screen.dataset.position === "below") ?? null,
    }
  }, [])

  const focusScreen = React.useCallback((screen: HTMLElement | null, restore?: HTMLElement) => {
    if (!screen) return
    if (restore?.isConnected && screen.contains(restore)) return restore.focus({ preventScroll: true })
    const heading = screen.querySelector<HTMLElement>(".mb-navigation-bar-large-title, .mb-large-title-text, .mb-navigation-bar-title:not([aria-hidden])")
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    } else screen.focus({ preventScroll: true })
  }, [])

  /** The pop has landed: the revealed screen gets focus back and is announced. */
  const revealed = React.useCallback(() => {
    end()
    const { top } = screens()
    focusScreen(top, focusMemory.current.get(shownRef.current.length))
    focusMemory.current.delete(shownRef.current.length)
    const name = top?.getAttribute("aria-label") ?? top?.querySelector(".mb-navigation-bar-large-title, .mb-large-title-text, .mb-navigation-bar-title")?.textContent
    if (name) announce(name)
  }, [end, focusScreen, screens])

  /** Finishes a pop this stack started: hand the shorter path to the app. */
  const commitPop = React.useCallback(() => {
    const next = shownRef.current.slice(0, -1)
    committed.current = keyOf(next)
    const change = onPathChangeRef.current
    if (change) change(next)
    // An app that keeps its path gets its screen back.
    setTimeout(() => {
      if (committed.current !== keyOf(next)) return
      committed.current = null
      begin("pop")
      settle(0, 0, end)
    }, 60)
  }, [begin, end, settle])

  const pop = React.useCallback(
    (velocity = 0) => {
      if (shownRef.current.length === 0 || !onPathChangeRef.current) return
      if (phase.current !== "idle" && phase.current !== "drag") return
      if (phase.current === "idle") begin("pop")
      phase.current = "pop"
      settle(1, velocity, commitPop)
    },
    [begin, commitPop, settle]
  )

  // The app changed the path: animate a push or pop of one level, jump for anything else.
  const pathKey = keyOf(path)
  React.useLayoutEffect(() => {
    const from = shownRef.current
    if (keyOf(from) === pathKey) return
    if (committed.current === pathKey) {
      committed.current = null
      afterShown.current = revealed
      setShown(path)
      return
    }
    cancelAnimationFrame(frame.current)
    if (path.length === from.length + 1 && isPrefix(from, path)) {
      const active = ref.current?.ownerDocument.activeElement
      if (active instanceof HTMLElement && screens().top?.contains(active)) focusMemory.current.set(from.length, active)
      begin("push")
      setProgress(1)
      afterShown.current = () =>
        settle(0, 0, () => {
          end()
          focusScreen(screens().top)
        })
      setShown(path)
    } else if (path.length === from.length - 1 && isPrefix(path, from)) {
      begin("pop")
      settle(1, 0, () => {
        afterShown.current = revealed
        setShown(path)
      })
    } else {
      end()
      afterShown.current = () => focusScreen(screens().top)
      setShown(path)
    }
    // `path` is read through its key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathKey])

  React.useLayoutEffect(() => {
    const run = afterShown.current
    afterShown.current = null
    run?.()
  }, [shown])

  React.useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // The interactive pop: a touch that starts at the leading edge and moves mostly sideways.
  React.useEffect(() => {
    const stack = ref.current
    if (!stack) return
    const tracker = createVelocityTracker()
    /** Set once a drag is a swipe back, so the browser doesn't also scroll a shelf under the finger. */
    let claiming = false

    const onPointerDown = (down: PointerEvent) => {
      if (down.pointerType === "mouse" || !down.isPrimary || phase.current !== "idle") return
      if (shownRef.current.length === 0 || !onPathChangeRef.current) return
      const { top } = screens()
      const mode = top?.dataset.swipeBack
      if (!top || !mode || mode === "off") return
      if (mode === "auto" && stack.closest("[data-platform]")?.getAttribute("data-platform") === "macos") return
      const rect = stack.getBoundingClientRect()
      const rtl = getComputedStyle(stack).direction === "rtl"
      const sign = rtl ? -1 : 1
      const fromEdge = rtl ? rect.right - down.clientX : down.clientX - rect.left
      if (fromEdge < 0 || fromEdge > EDGE) return
      if (claimsHorizontalDrag(down.target as Element | null, stack)) return

      let claimed = false
      const id = down.pointerId
      const travel = (event: PointerEvent) => Math.max(0, (event.clientX - down.clientX) * sign)

      const move = (event: PointerEvent) => {
        if (event.pointerId !== id) return
        const dx = (event.clientX - down.clientX) * sign
        const dy = event.clientY - down.clientY
        if (!claimed) {
          if (Math.hypot(dx, dy) < SLOP) return
          // Only a mostly horizontal move toward the trailing edge is a swipe back; anything else is the content's.
          if (dx <= 0 || Math.abs(dx) < Math.abs(dy) * 1.2) return stop()
          claimed = true
          claiming = true
          try {
            stack.setPointerCapture(id)
          } catch {}
          const active = stack.ownerDocument.activeElement
          if (active instanceof HTMLElement && top.contains(active)) active.blur()
          tracker.reset()
          begin("drag")
        }
        tracker.add(event.timeStamp, travel(event))
        setProgress(Math.min(1, travel(event) / rect.width))
      }

      const up = (event: PointerEvent) => {
        if (event.pointerId !== id) return
        stop()
        if (!claimed) return
        swallowClick()
        const velocity = event.type === "pointercancel" ? 0 : tracker.velocity(event.timeStamp)
        const position = progress.current * rect.width
        // Where a flick would carry the screen: past halfway, it goes.
        const projected = position + projectDistance(velocity, 0.997)
        if (event.type !== "pointercancel" && velocity > -0.05 && (projected > rect.width / 2 || velocity > 0.5)) {
          pop(velocity)
        } else {
          phase.current = "pop"
          settle(0, velocity, end)
        }
      }

      const stop = () => {
        claiming = false
        window.removeEventListener("pointermove", move)
        window.removeEventListener("pointerup", up)
        window.removeEventListener("pointercancel", up)
      }

      window.addEventListener("pointermove", move, { passive: true })
      window.addEventListener("pointerup", up)
      window.addEventListener("pointercancel", up)
    }

    // The finger lifts over whatever it ended on; that isn't a tap.
    const swallowClick = () => {
      const swallow = (event: MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
      }
      window.addEventListener("click", swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 400)
    }

    // Pointer events can't stop a scroll that touch-action allows; cancelling the first touchmove can.
    // It runs after the pointermove that claimed the drag, and only ever cancels a claimed one.
    const onTouchMove = (event: TouchEvent) => {
      if (claiming && event.cancelable) event.preventDefault()
    }

    stack.addEventListener("pointerdown", onPointerDown)
    stack.addEventListener("touchmove", onTouchMove, { passive: false })
    return () => {
      stack.removeEventListener("pointerdown", onPointerDown)
      stack.removeEventListener("touchmove", onTouchMove)
    }
  }, [begin, end, pop, screens, setProgress, settle])

  const context = React.useMemo<StackContextValue>(
    () => ({ shown, swipeBack, titles, setTitle, pop: () => pop() }),
    [shown, swipeBack, titles, setTitle, pop]
  )

  return (
    <StackContext.Provider value={context}>
      <div
        {...props}
        ref={ref}
        data-path=""
        className={join("mb-navigation-stack", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          // ⌘[ is Back in iPadOS and Mac apps.
          if (event.defaultPrevented || event.key !== "[" || !event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
          if (shownRef.current.length === 0) return
          event.preventDefault()
          pop()
        }}
      >
        {children}
      </div>
    </StackContext.Provider>
  )
}

type NavigationScreenProps = Omit<React.ComponentProps<"section">, "title"> & {
  /** The path value that shows this screen. Leave it out on the root screen. */
  value?: string
  /** Names the screen. The back button on the screen pushed from it shows it, and it's announced on the way back. */
  title?: React.ReactNode
  /** Swipe from the leading edge to leave this screen. Defaults to the stack's setting. */
  swipeBack?: boolean
  /**
   * `false` for content that scrolls itself, like a chat with a composer pinned under it: the screen
   * becomes a flex column that fills the stack, and the bar follows the element inside marked
   * `data-navigation-scroller`.
   */
  scroll?: boolean
  /** Drawn behind the screen's content, filling the screen and staying put while the content scrolls. */
  background?: React.ReactNode
}

/** One screen of a `NavigationStack` with a `path`: its own scroll view, with its own bar. */
function NavigationScreen({
  value,
  title,
  swipeBack,
  scroll = true,
  background,
  className,
  children,
  ref: forwardedRef,
  ...props
}: NavigationScreenProps) {
  const stack = React.useContext(StackContext)
  const ref = React.useRef<HTMLElement>(null)
  React.useImperativeHandle(forwardedRef, () => ref.current as HTMLElement)

  const shown = stack?.shown ?? []
  const index = value === undefined ? 0 : shown.indexOf(value) + 1
  const mounted = !stack || value === undefined || index > 0
  const key = value ?? ROOT
  const setTitle = stack?.setTitle

  React.useLayoutEffect(() => {
    if (!setTitle) return
    setTitle(key, title)
  }, [setTitle, key, title])
  React.useEffect(() => (setTitle ? () => setTitle(key, undefined) : undefined), [setTitle, key])
  useScrollFallback(ref, mounted, scroll)

  const top = shown.length
  const position = !stack || index === top ? "top" : index === top - 1 ? "below" : "hidden"
  const previousKey = index > 1 ? shown[index - 2] : ROOT
  const enabled = swipeBack ?? stack?.swipeBack
  const screen = React.useMemo<ScreenContextValue>(
    () => ({
      title,
      previousTitle: index > 0 ? stack?.titles.get(previousKey) : undefined,
      pop: index > 0 && position === "top" ? stack?.pop : undefined,
    }),
    [title, index, stack, previousKey, position]
  )

  if (!mounted) return null
  return (
    <ScreenContext.Provider value={screen}>
      <section
        aria-label={typeof title === "string" ? title : undefined}
        tabIndex={-1}
        {...props}
        ref={ref}
        data-position={position}
        data-swipe-back={index > 0 ? (enabled === undefined ? "auto" : enabled ? "on" : "off") : undefined}
        data-scroll={scroll ? undefined : "false"}
        data-background={background != null && background !== false ? "" : undefined}
        inert={position !== "top" || undefined}
        className={join("mb-navigation-screen", className)}
      >
        {background != null && background !== false ? (
          <div aria-hidden="true" className="mb-navigation-screen-background">
            <div className="mb-navigation-screen-background-fill">{background}</div>
          </div>
        ) : null}
        {children}
      </section>
    </ScreenContext.Provider>
  )
}

/* ---------------------------------------------------------------------------------------------- */
/* Bar                                                                                            */
/* ---------------------------------------------------------------------------------------------- */

type NavigationBarProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The screen's title. Inside a `NavigationScreen`, defaults to the screen's `title`. */
  title?: React.ReactNode
  /** A line under the title. With `largeTitle` it sits under the large title in the content, where it wraps. */
  subtitle?: React.ReactNode
  /** Shows the title large below the bar, collapsing into the bar as content scrolls. */
  largeTitle?: boolean
  /** The level of the screen's title heading. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
}

function NavigationBar({
  title: titleProp,
  subtitle,
  largeTitle,
  headingLevel = 1,
  className,
  children,
  ...props
}: NavigationBarProps) {
  const screen = React.useContext(ScreenContext)
  const title = titleProp === undefined ? screen?.title : titleProp
  const Heading = `h${headingLevel}` as const
  // A bar that takes over from a LargeTitle repeats its title; the large one is the heading.
  const repeats = largeTitle || (props as Record<string, unknown>)["data-large-title-target"] !== undefined
  return (
    <>
      <div
        data-large-title={largeTitle ? "" : undefined}
        className={join("mb-navigation-bar", className)}
        {...props}
      >
        {title && repeats ? (
          <div aria-hidden="true" data-large-title={largeTitle ? "" : undefined} className="mb-navigation-bar-title">
            {title}
          </div>
        ) : title && subtitle ? (
          <div className="mb-navigation-bar-title" data-subtitle="">
            <Heading className="mb-navigation-bar-title-text">{title}</Heading>
            <p className="mb-navigation-bar-subtitle">{subtitle}</p>
          </div>
        ) : title ? (
          <Heading className="mb-navigation-bar-title">{title}</Heading>
        ) : null}
        {children}
      </div>
      {largeTitle && title ? <Heading className="mb-navigation-bar-large-title">{title}</Heading> : null}
      {largeTitle && title && subtitle ? <p className="mb-navigation-bar-large-subtitle">{subtitle}</p> : null}
    </>
  )
}

function NavigationBarLeading({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-navigation-bar-leading", className)} {...props} />
}

function NavigationBarTrailing({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={join("mb-navigation-bar-trailing", className)} {...props} />
}

type NavigationBarBackButtonProps = Omit<React.ComponentProps<typeof ButtonPrimitive>, "children"> & {
  children?: React.ReactNode
}

/**
 * The back button: a chevron and the previous screen's title. Inside a
 * `NavigationScreen` it pops the stack and labels itself with the previous
 * screen's title; call `event.preventDefault()` in `onClick` to stop the pop.
 */
function NavigationBarBackButton({ className, children, onClick, ...props }: NavigationBarBackButtonProps) {
  const screen = React.useContext(ScreenContext)
  const label = children ?? (props["aria-label"] ? undefined : screen?.previousTitle)
  const pop = screen?.pop
  return (
    <ButtonPrimitive
      className={cx("mb-navigation-bar-back", className)}
      onClick={
        pop
          ? (event, details) => {
              const result = onClick?.(event, details)
              if (!event.defaultPrevented) pop()
              return result
            }
          : onClick
      }
      {...props}
    >
      <svg viewBox="0 0 12 21" aria-hidden="true" className="mb-navigation-bar-back-chevron">
        <path d="M10 1.5 2 10.5l8 9" />
      </svg>
      <span className="mb-navigation-bar-back-label">{label}</span>
    </ButtonPrimitive>
  )
}

/* ---------------------------------------------------------------------------------------------- */
/* Large title in any scroll view                                                                 */
/* ---------------------------------------------------------------------------------------------- */

function scrollerOf(el: HTMLElement): HTMLElement {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node
  }
  return el.ownerDocument.documentElement
}

type LargeTitleProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** A line under the title. It wraps instead of truncating. */
  subtitle?: React.ReactNode
  /** The level of the title's heading. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
}

/**
 * A page's large title, for any scroll view. As it scrolls away it sets
 * `data-title-collapsed` and `--mb-large-title-progress` on its scroll
 * container, and `data-title-collapsed` on the nearest `[data-large-title-scope]`,
 * where an element marked `data-large-title-target` (a toolbar title) fades in.
 */
function LargeTitle({ subtitle, headingLevel = 1, className, children, ref: forwardedRef, ...props }: LargeTitleProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(forwardedRef, () => ref.current as HTMLDivElement)

  React.useEffect(() => {
    const title = ref.current
    if (!title) return
    const scroller = scrollerOf(title)
    const scope = title.closest<HTMLElement>("[data-large-title-scope]")
    const source: HTMLElement | Window = scroller === title.ownerDocument.documentElement ? window : scroller
    let frame = 0
    const update = () => {
      frame = 0
      const heading = title.firstElementChild as HTMLElement | null
      if (!heading) return
      // Inside a navigation stack the title passes under the pinned bar, not the scroll view's edge.
      const bar = scroller.querySelector<HTMLElement>(":scope > .mb-navigation-bar")
      // Rectangles, not offsets: a zoomed parent (a device frame) scales one and not the other.
      const edge = bar ? bar.getBoundingClientRect().bottom : source === window ? 0 : scroller.getBoundingClientRect().top
      title.style.setProperty("--mb-large-title-inset", `${bar?.offsetHeight ?? 0}px`)
      const box = heading.getBoundingClientRect()
      const progress = box.height ? Math.min(1, Math.max(0, (edge - box.top) / box.height)) : 0
      scroller.style.setProperty("--mb-large-title-progress", progress.toFixed(3))
      const collapsed = progress > 0.9
      scroller.toggleAttribute("data-title-collapsed", collapsed)
      scope?.toggleAttribute("data-title-collapsed", collapsed)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    source.addEventListener("scroll", schedule, { passive: true })
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule)
    resize?.observe(scroller)
    return () => {
      cancelAnimationFrame(frame)
      source.removeEventListener("scroll", schedule)
      resize?.disconnect()
      scroller.style.removeProperty("--mb-large-title-progress")
      title.style.removeProperty("--mb-large-title-inset")
      scroller.removeAttribute("data-title-collapsed")
      scope?.removeAttribute("data-title-collapsed")
    }
  }, [])

  const Heading = `h${headingLevel}` as const
  return (
    <div {...props} ref={ref} className={join("mb-large-title", className)}>
      <Heading className="mb-large-title-text">{children}</Heading>
      {subtitle ? <p className="mb-large-title-subtitle">{subtitle}</p> : null}
    </div>
  )
}

export {
  LargeTitle,
  NavigationBar,
  NavigationBarBackButton,
  NavigationBarLeading,
  NavigationBarTrailing,
  NavigationScreen,
  NavigationStack,
}
export type {
  LargeTitleProps,
  NavigationBarBackButtonProps,
  NavigationBarProps,
  NavigationScreenProps,
  NavigationStackProps,
}
