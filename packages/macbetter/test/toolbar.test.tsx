import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { MenuItem } from "../src/components/menu"
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarMenu,
  ToolbarSearchField,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarTitle,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "../src/components/toolbar"

function Finder() {
  return (
    <Toolbar aria-label="Finder" variant="floating">
      <ToolbarGroup aria-label="History">
        <ToolbarButton aria-label="Back">‹</ToolbarButton>
        <ToolbarButton aria-label="Forward">›</ToolbarButton>
      </ToolbarGroup>
      <ToolbarTitle subtitle="8 items">Documents</ToolbarTitle>
      <ToolbarSpacer />
      <ToolbarToggleGroup aria-label="View" defaultValue={["icons"]}>
        <ToolbarToggle value="icons" aria-label="Icons" />
        <ToolbarToggle value="list" aria-label="List" />
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarSearchField aria-label="Search" />
    </Toolbar>
  )
}

test("carries macbetter's classes and variant", () => {
  render(<Finder />)
  const toolbar = screen.getByRole("toolbar", { name: "Finder" })
  expect(toolbar.className).toBe("mb-toolbar")
  expect(toolbar.dataset.variant).toBe("floating")
  expect(screen.getByRole("button", { name: "Back" }).className).toBe("mb-toolbar-button")
  expect(screen.getByRole("group", { name: "History" }).className).toBe("mb-toolbar-group")
  expect(screen.getByRole("separator").className).toBe("mb-toolbar-separator")
  expect(toolbar.querySelector(".mb-toolbar-spacer")?.getAttribute("aria-hidden")).toBe("true")
  expect(screen.getByText("8 items").className).toBe("mb-toolbar-subtitle")
  const search = screen.getByRole("searchbox", { name: "Search" })
  expect(search.getAttribute("placeholder")).toBe("Search")
})

test("is one tab stop with arrow keys between its items", async () => {
  const user = userEvent.setup()
  render(
    <>
      <Finder />
      <button type="button">After</button>
    </>
  )

  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Back" }))
  await user.keyboard("{ArrowRight}")
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Forward" }))
  await user.keyboard("{ArrowRight}")
  const icons = screen.getByRole("button", { name: "Icons" })
  expect(document.activeElement).toBe(icons)
  expect(icons.getAttribute("aria-pressed")).toBe("true")
  await user.keyboard("{ArrowRight}{Enter}")
  expect(screen.getByRole("button", { name: "List" }).getAttribute("aria-pressed")).toBe("true")
  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }))
})

test("the search field is a named search input inside the toolbar's arrow-key order", async () => {
  const user = userEvent.setup()
  render(<Finder />)
  const search = screen.getByRole("searchbox", { name: "Search" })
  expect(search.getAttribute("placeholder")).toBe("Search")
  expect(search.className).toBe("mb-toolbar-search-input")
  expect(search.parentElement?.className).toBe("mb-toolbar-search")
  expect(search.parentElement?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
  screen.getByRole("button", { name: "Back" }).focus()
  await user.keyboard("{End}")
  expect(document.activeElement).toBe(search)
})

/*
 * jsdom has no layout, so these tests give each element a width through data-w (and data-w-compact
 * once its label is hidden). The toolbar measures them as a browser would report them.
 */
function stubLayout() {
  const width = (el: Element) => {
    const html = el as HTMLElement
    const compact = html.hasAttribute("data-label-hidden") ? html.dataset.wCompact : undefined
    return Number(compact ?? html.dataset.w ?? 0)
  }
  const rect = HTMLElement.prototype.getBoundingClientRect
  const offset = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth")
  HTMLElement.prototype.getBoundingClientRect = function () {
    return { width: width(this), height: 28, x: 0, y: 0, top: 0, left: 0, right: width(this), bottom: 28, toJSON() {} } as DOMRect
  }
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get() { return width(this) } })
  return () => {
    HTMLElement.prototype.getBoundingClientRect = rect
    if (offset) Object.defineProperty(HTMLElement.prototype, "offsetWidth", offset)
  }
}

function Editor({ width, onAction }: { width: number; onAction: (name: string) => void }) {
  return (
    <Toolbar aria-label="Editor" data-w={width}>
      <ToolbarButton aria-label="Back" data-w={40} onClick={() => onAction("Back")}>
        ‹
      </ToolbarButton>
      <ToolbarButton aria-label="Bold" overflow="auto" data-w={40} onClick={() => onAction("Bold")}>
        <svg aria-hidden="true" />
      </ToolbarButton>
      <ToolbarToggle aria-label="Ruler" overflow="auto" priority={1} data-w={40}>
        <svg aria-hidden="true" />
      </ToolbarToggle>
      <ToolbarButton overflow="auto" labelVisibility="auto" data-w={80} data-w-compact={40} onClick={() => onAction("Share")}>
        <svg aria-hidden="true" />
        Share
      </ToolbarButton>
      <ToolbarButton overflow="always" data-w={40} onClick={() => onAction("Print")}>
        <svg aria-hidden="true" />
        Print
      </ToolbarButton>
    </Toolbar>
  )
}

test("labels collapse first, then items move to More, lowest priority and trailing first", () => {
  const restore = stubLayout()
  const { rerender, container } = render(<Editor width={300} onAction={() => {}} />)
  const shown = () =>
    [...container.querySelectorAll<HTMLElement>(".mb-toolbar > *")]
      .filter((el) => !el.hasAttribute("data-overflowed") && el.getAttribute("role") !== "tooltip")
      .map((el) => (el.getAttribute("aria-label") ?? el.textContent?.trim()) + (el.hasAttribute("data-label-hidden") ? "*" : ""))

  // 40 + 40 + 40 + 80, and More (32) for Print, which always lives there.
  expect(shown()).toEqual(["Back", "Bold", "Ruler", "Share", "More"])
  rerender(<Editor width={200} onAction={() => {}} />)
  expect(shown()).toEqual(["Back", "Bold", "Ruler", "Share*", "More"])
  rerender(<Editor width={160} onAction={() => {}} />)
  // Share and Bold tie at priority 0; Share is nearer the trailing end, so it goes first.
  expect(shown()).toEqual(["Back", "Bold", "Ruler", "More"])
  rerender(<Editor width={120} onAction={() => {}} />)
  expect(shown()).toEqual(["Back", "Ruler", "More"])
  const bold = container.querySelector<HTMLElement>("[data-overflowed][aria-label=Bold]")
  expect(bold?.getAttribute("aria-hidden")).toBe("true")
  expect(bold?.hasAttribute("inert")).toBe(true)
  rerender(<Editor width={300} onAction={() => {}} />)
  expect(shown()).toEqual(["Back", "Bold", "Ruler", "Share", "More"])
  restore()
})

test("More is one more arrow-key stop, and its rows run the items they stand for", async () => {
  const restore = stubLayout()
  const user = userEvent.setup()
  const onAction = vi.fn()
  render(<Editor width={120} onAction={onAction} />)

  screen.getByRole("button", { name: "Back" }).focus()
  await user.keyboard("{ArrowRight}")
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ruler" }))
  await user.keyboard("{ArrowRight}")
  const more = screen.getByRole("button", { name: "More" })
  expect(document.activeElement).toBe(more)
  expect(more.className).toBe("mb-toolbar-button mb-toolbar-more")

  await user.keyboard("{Enter}")
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Bold", "Share", "Print"])
  await user.keyboard("{ArrowDown}{Enter}")
  expect(onAction).toHaveBeenCalledWith("Share")
  expect(screen.queryByRole("menu")).toBeNull()
  expect(document.activeElement).toBe(more)
  restore()
})

test("a toggle in More is a checkbox, and a toggle group a radio group, both kept in step with the bar", async () => {
  const restore = stubLayout()
  const user = userEvent.setup()
  const onValueChange = vi.fn()
  function Viewer({ width }: { width: number }) {
    return (
      <Toolbar aria-label="Viewer" data-w={width}>
        <ToolbarToggle aria-label="Sidebar" overflow="auto" data-w={40}>
          <svg aria-hidden="true" />
        </ToolbarToggle>
        <ToolbarToggleGroup aria-label="View" overflow="auto" defaultValue={["list"]} onValueChange={onValueChange} data-w={80}>
          <ToolbarToggle value="list" aria-label="List">
            <svg aria-hidden="true" />
          </ToolbarToggle>
          <ToolbarToggle value="grid" aria-label="Grid">
            <svg aria-hidden="true" />
          </ToolbarToggle>
        </ToolbarToggleGroup>
      </Toolbar>
    )
  }
  const { rerender } = render(<Viewer width={40} />)
  await user.click(screen.getByRole("button", { name: "More" }))
  expect(screen.getByRole("menuitemcheckbox", { name: "Sidebar" }).getAttribute("aria-checked")).toBe("false")
  expect(screen.getByRole("menuitemradio", { name: "List" }).getAttribute("aria-checked")).toBe("true")
  await user.click(screen.getByRole("menuitemradio", { name: "Grid" }))
  expect(onValueChange).toHaveBeenCalledWith(["grid"], expect.objectContaining({ reason: "imperative" }))
  await user.click(screen.getByRole("menuitemcheckbox", { name: "Sidebar" }))
  expect(screen.getByRole("menuitemcheckbox", { name: "Sidebar" }).getAttribute("aria-checked")).toBe("true")
  await user.keyboard("{Escape}")

  rerender(<Viewer width={200} />)
  expect(screen.queryByRole("button", { name: "More" })).toBeNull()
  expect(screen.getByRole("button", { name: "Sidebar" }).getAttribute("aria-pressed")).toBe("true")
  expect(screen.getByRole("button", { name: "Grid" }).getAttribute("aria-pressed")).toBe("true")
  restore()
})

test("a toolbar menu becomes a submenu in More, and its actions still reach it", async () => {
  const restore = stubLayout()
  const user = userEvent.setup()
  const onAction = vi.fn()
  render(
    <Toolbar aria-label="Photo" data-w={10}>
      <ToolbarMenu label="Share" overflow="always" onAction={onAction}>
        <MenuItem value="copy">Copy Link</MenuItem>
      </ToolbarMenu>
    </Toolbar>
  )
  await user.click(screen.getByRole("button", { name: "More" }))
  await user.click(screen.getByRole("menuitem", { name: "Share" }))
  await user.click(await screen.findByRole("menuitem", { name: "Copy Link" }))
  expect(onAction).toHaveBeenCalledWith("copy", expect.anything())
  restore()
})
