import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { Dock, DockItem, DockSeparator } from "../src/components/dock"

function Example({ onClick }: { onClick?: () => void }) {
  return (
    <Dock aria-label="Dock">
      <DockItem label="Finder" running>
        <span />
      </DockItem>
      <DockItem label="Mail" onClick={onClick}>
        <span />
      </DockItem>
      <DockSeparator />
      <DockItem label="Downloads" href="/downloads">
        <span />
      </DockItem>
    </Dock>
  )
}

test("is a named toolbar of named items, with the running dot and label", () => {
  render(<Example />)
  const dock = screen.getByRole("toolbar", { name: "Dock" })
  expect(dock.className).toContain("mb-dock")
  const finder = screen.getByRole("button", { name: "Finder" })
  expect(finder.className).toContain("mb-dock-item")
  expect(finder.hasAttribute("data-running")).toBe(true)
  expect(finder.querySelector(".mb-dock-item-label")?.getAttribute("aria-hidden")).toBe("true")
  expect(screen.getByRole("link", { name: "Downloads" }).getAttribute("href")).toBe("/downloads")
  expect(screen.getByRole("separator").className).toContain("mb-dock-separator")
})

test("one tab stop, arrows between items, and a bounce when an app launches", async () => {
  const user = userEvent.setup()
  const onClick = vi.fn()
  render(<Example onClick={onClick} />)
  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Finder" }))
  await user.keyboard("{ArrowRight}")
  const mail = screen.getByRole("button", { name: "Mail" })
  expect(document.activeElement).toBe(mail)
  await user.keyboard("{Enter}")
  expect(onClick).toHaveBeenCalledTimes(1)
  expect(mail.hasAttribute("data-bouncing")).toBe(true)
  act(() => {
    const end = new Event("animationend", { bubbles: true })
    Object.defineProperty(end, "animationName", { value: "mb-dock-bounce" })
    mail.querySelector(".mb-dock-item-icon")?.dispatchEvent(end)
  })
  expect(mail.hasAttribute("data-bouncing")).toBe(false)
})

test("draws the app icon from a tint and passes the appearance to the shelf", () => {
  render(
    <Dock aria-label="Dock" appearance="tinted">
      <DockItem label="Safari" tint="var(--mb-cyan)">
        <svg data-testid="glyph" />
      </DockItem>
      <DockItem label="Notes">
        <svg />
      </DockItem>
    </Dock>
  )
  expect(screen.getByRole("toolbar", { name: "Dock" }).getAttribute("data-appearance")).toBe("tinted")
  const icon = screen.getByRole("button", { name: "Safari" }).querySelector<HTMLElement>(".mb-dock-item-icon")
  expect(icon?.style.getPropertyValue("--mb-dock-item-tint")).toBe("var(--mb-cyan)")
  expect(icon?.firstElementChild).toBe(screen.getByTestId("glyph"))
  const plain = screen.getByRole("button", { name: "Notes" }).querySelector<HTMLElement>(".mb-dock-item-icon")
  expect(plain?.getAttribute("style")).toBeNull()
})

test("uses the default appearance unless told otherwise", () => {
  render(<Example />)
  expect(screen.getByRole("toolbar", { name: "Dock" }).getAttribute("data-appearance")).toBe("default")
})

test("magnifies the items near a mouse pointer and lets go when it leaves", async () => {
  render(<Example />)
  const dock = screen.getByRole("toolbar", { name: "Dock" })
  const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    callback(0)
    return 0
  })
  const pointer = (type: string) =>
    Object.assign(new MouseEvent(type, { bubbles: true, clientX: 0 }), { pointerType: "mouse" })
  fireEvent(dock, pointer("pointermove"))
  expect(dock.hasAttribute("data-magnifying")).toBe(true)
  const finder = screen.getByRole("button", { name: "Finder" })
  expect(Number(finder.style.getPropertyValue("--mb-dock-scale"))).toBeGreaterThan(1)
  fireEvent(dock, pointer("pointerout"))
  fireEvent.pointerLeave(dock)
  expect(dock.hasAttribute("data-magnifying")).toBe(false)
  expect(finder.style.getPropertyValue("--mb-dock-scale")).toBe("")
  raf.mockRestore()
})

test("doesn't magnify under Reduce Motion", () => {
  const media = vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) => ({ matches: query.includes("reduce"), media: query }) as MediaQueryList
  )
  const raf = vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    callback(0)
    return 0
  })
  render(<Example />)
  const dock = screen.getByRole("toolbar", { name: "Dock" })
  fireEvent(dock, Object.assign(new MouseEvent("pointermove", { bubbles: true, clientX: 0 }), { pointerType: "mouse" }))
  expect(dock.hasAttribute("data-magnifying")).toBe(false)
  media.mockRestore()
  raf.mockRestore()
})

test("shrinks its icons to fit a container narrower than itself, and stops when it fits", () => {
  const callbacks: Array<() => void> = []
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        callbacks.push(callback)
      }
      observe() {}
      disconnect() {}
    }
  )
  let room = 200
  const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
    return "room" in this.dataset ? room : 0
  })
  const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const fit = Number.parseFloat(this.closest<HTMLElement>(".mb-dock")?.style.getPropertyValue("--mb-dock-fit-size") ?? "")
    const icon = fit || 48
    const w = this.classList.contains("mb-dock") ? 3 * icon + 40 : this.classList.contains("mb-dock-item") ? icon : 0
    return { width: w, height: 0, top: 0, left: 0, right: w, bottom: 0, x: 0, y: 0, toJSON() {} }
  })
  try {
    render(
      <div data-room="">
        <Example />
      </div>
    )
    const dock = screen.getByRole("toolbar", { name: "Dock" })
    act(() => callbacks.forEach((callback) => callback()))
    // 200px of room, 40px of padding and gaps: three icons of 53px would fit, but never larger than 48.
    expect(dock.style.getPropertyValue("--mb-dock-fit-size")).toBe("")
    room = 130
    act(() => callbacks.forEach((callback) => callback()))
    expect(dock.style.getPropertyValue("--mb-dock-fit-size")).toBe("30px")
    room = 40
    act(() => callbacks.forEach((callback) => callback()))
    expect(dock.style.getPropertyValue("--mb-dock-fit-size")).toBe("24px")
    room = 400
    act(() => callbacks.forEach((callback) => callback()))
    expect(dock.style.getPropertyValue("--mb-dock-fit-size")).toBe("")
  } finally {
    width.mockRestore()
    rect.mockRestore()
    vi.unstubAllGlobals()
  }
})
