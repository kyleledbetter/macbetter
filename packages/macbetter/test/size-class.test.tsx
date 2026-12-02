import { act, render, screen } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test, vi } from "vitest"
import { SizeClassBoundary } from "../src/components/size-class-boundary"
import { breakpoints, sizeClassFor, useSizeClass, useSizeClassState } from "../src/lib/size-class"

const original = window.matchMedia
afterEach(() => {
  window.matchMedia = original
  vi.restoreAllMocks()
})

/** A fake viewport whose media queries answer by size and can be resized. */
function viewport(width: number, height: number) {
  const lists: Array<{ query: string; listeners: Set<() => void>; matches: boolean }> = []
  const evaluate = (query: string) => {
    const w = /min-width: (\d+)px/.exec(query)
    const h = /min-height: (\d+)px/.exec(query)
    return w ? width >= Number(w[1]) : h ? height >= Number(h[1]) : false
  }
  window.matchMedia = ((query: string) => {
    const list = { query, listeners: new Set<() => void>(), matches: evaluate(query) }
    lists.push(list)
    return {
      get matches() {
        return list.matches
      },
      media: query,
      addEventListener: (_: string, fn: () => void) => list.listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => list.listeners.delete(fn),
    } as unknown as MediaQueryList
  }) as typeof window.matchMedia
  return (nextWidth: number, nextHeight: number) => {
    width = nextWidth
    height = nextHeight
    for (const list of lists) {
      list.matches = evaluate(list.query)
      for (const fn of list.listeners) fn()
    }
  }
}

function Probe({ label = "probe" }: { label?: string }) {
  const { horizontal, vertical } = useSizeClass()
  return <output aria-label={label}>{`${horizontal} ${vertical}`}</output>
}

test("the breakpoints follow Apple's devices", () => {
  expect(breakpoints).toEqual({ regular: 744, wide: 1080, regularHeight: 480 })
  expect(sizeClassFor(393, 852)).toEqual({ horizontal: "compact", vertical: "regular" })
  expect(sizeClassFor(852, 393)).toEqual({ horizontal: "regular", vertical: "compact" })
  expect(sizeClassFor(744, 1133)).toEqual({ horizontal: "regular", vertical: "regular" })
  expect(sizeClassFor(743, 480)).toEqual({ horizontal: "compact", vertical: "regular" })
})

test("reads the viewport and follows it when it changes", () => {
  const resize = viewport(390, 844)
  render(<Probe />)
  expect(screen.getByLabelText("probe").textContent).toBe("compact regular")
  act(() => resize(1280, 800))
  expect(screen.getByLabelText("probe").textContent).toBe("regular regular")
  act(() => resize(844, 390))
  expect(screen.getByLabelText("probe").textContent).toBe("regular compact")
})

test("renders regular and unresolved on the server", () => {
  viewport(390, 844)
  function State() {
    const { sizeClass, resolved } = useSizeClassState()
    return <span>{`${sizeClass.horizontal} ${sizeClass.vertical} ${resolved}`}</span>
  }
  expect(renderToString(<State />)).toContain("regular regular false")
})

test("a boundary measures itself, marks itself for CSS and overrides the viewport for its contents", () => {
  viewport(1440, 900)
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("mb-size-class-boundary") ? 360 : 0
  })
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.dataset.axis === "both" ? 300 : 0
  })

  const { container } = render(
    <>
      <Probe label="window" />
      <SizeClassBoundary className="pane" data-testid="pane">
        <Probe label="pane" />
      </SizeClassBoundary>
      <SizeClassBoundary axis="both">
        <Probe label="screen" />
      </SizeClassBoundary>
    </>
  )

  expect(screen.getByLabelText("window").textContent).toBe("regular regular")
  expect(screen.getByLabelText("pane").textContent).toBe("compact regular")
  expect(screen.getByLabelText("screen").textContent).toBe("compact compact")

  const pane = screen.getByTestId("pane")
  expect(pane.className).toBe("mb-size-class-boundary pane")
  expect(pane.dataset.axis).toBe("horizontal")
  expect(pane.dataset.sizeClass).toBe("compact")
  expect(pane.dataset.verticalSizeClass).toBe("regular")
  expect(container.querySelector('[data-axis="both"]')?.getAttribute("data-vertical-size-class")).toBe("compact")
})

test("a boundary renders the element it's given", () => {
  render(
    <SizeClassBoundary render={<main />}>
      <Probe />
    </SizeClassBoundary>
  )
  expect(screen.getByRole("main").className).toBe("mb-size-class-boundary")
})
