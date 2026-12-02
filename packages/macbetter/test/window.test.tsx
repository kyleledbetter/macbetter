import { act, fireEvent, render, screen } from "@testing-library/react"
import * as React from "react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/components/menu"
import {
  Window,
  WindowAppName,
  WindowBody,
  WindowSidebar,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTitle,
  WindowTitlebar,
  WindowTitlebarLeading,
  WindowTitlebarTrailing,
  WindowTrafficLights,
} from "../src/components/window"

test("draws a named window with its parts and variants", () => {
  render(
    <Window aria-label="Finder" inactive>
      <WindowSidebar>Sidebar</WindowSidebar>
      <WindowTitlebar variant="compact" bordered={false}>
        <WindowTrafficLights />
        <WindowTitle align="center" subtitle="12 items">
          Documents
        </WindowTitle>
      </WindowTitlebar>
      <WindowBody>Files</WindowBody>
    </Window>
  )

  const window = screen.getByRole("group", { name: "Finder" })
  expect(window.className).toBe("mb-window")
  expect(window.hasAttribute("data-inactive")).toBe(true)
  const titlebar = window.querySelector(".mb-window-titlebar") as HTMLElement
  expect(titlebar.dataset.variant).toBe("compact")
  expect(titlebar.hasAttribute("data-bordered")).toBe(false)
  expect((window.querySelector(".mb-window-title") as HTMLElement).dataset.align).toBe("center")
  expect(screen.getByText("12 items").className).toBe("mb-window-subtitle")
  expect(window.querySelector(".mb-window-sidebar")).not.toBeNull()
  expect(window.querySelector(".mb-window-body")?.textContent).toBe("Files")
})

test("traffic lights are decorative without handlers", () => {
  const { container } = render(<WindowTrafficLights />)
  const lights = container.querySelector(".mb-window-traffic-lights") as HTMLElement
  expect(lights.getAttribute("aria-hidden")).toBe("true")
  expect(lights.querySelectorAll(".mb-window-traffic-light")).toHaveLength(3)
  expect(screen.queryAllByRole("button")).toHaveLength(0)
})

test("traffic lights become named buttons that work from the keyboard", async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  const onZoom = vi.fn()
  render(<WindowTrafficLights onClose={onClose} onZoom={onZoom} />)

  expect(screen.getByRole("group", { name: "Window controls" })).toBeTruthy()
  await user.click(screen.getByRole("button", { name: "Close" }))
  screen.getByRole("button", { name: "Zoom" }).focus()
  await user.keyboard("{Enter}")

  expect(onClose).toHaveBeenCalledTimes(1)
  expect(onZoom).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole("button", { name: "Minimize" })).toBeNull()
})

test("a title bar without traffic lights takes leading and trailing slots around a centered title", () => {
  const { container } = render(
    <Window aria-label="Pages">
      <WindowTitlebar>
        <WindowTitlebarLeading>Back</WindowTitlebarLeading>
        <WindowTitle align="center" subtitle="Edited">
          Q3 Launch Plan
        </WindowTitle>
        <WindowTitlebarTrailing>Share</WindowTitlebarTrailing>
      </WindowTitlebar>
    </Window>
  )

  const titlebar = container.querySelector(".mb-window-titlebar") as HTMLElement
  expect(titlebar.querySelector(".mb-window-traffic-lights")).toBeNull()
  expect([...titlebar.children].map((child) => child.className)).toEqual([
    "mb-window-titlebar-leading",
    "mb-window-title",
    "mb-window-titlebar-trailing",
  ])
})

test("the sidebar header holds an app name whose icon is decorative", () => {
  render(
    <Window aria-label="Ledger">
      <WindowSidebar>
        <WindowSidebarHeader>
          <WindowAppName icon={<svg data-testid="icon" />}>Ledger</WindowAppName>
        </WindowSidebarHeader>
      </WindowSidebar>
      <WindowBody />
    </Window>
  )

  const name = screen.getByText("Ledger")
  expect(name.className).toBe("mb-window-app-name-text")
  const appName = name.parentElement as HTMLElement
  expect(appName.className).toBe("mb-window-app-name")
  expect(appName.parentElement?.className).toBe("mb-window-sidebar-header")
  expect(screen.getByTestId("icon").parentElement?.getAttribute("aria-hidden")).toBe("true")
})

test("an app name inside a menu trigger becomes a workspace switcher that opens from the keyboard", async () => {
  const user = userEvent.setup()
  const onAction = vi.fn()
  render(
    <WindowSidebarHeader>
      <Menu onAction={onAction}>
        <MenuTrigger variant="plain" tone="neutral" aria-label="Workspace: Northwind">
          <WindowAppName icon={<svg />}>Northwind</WindowAppName>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value="acme">Acme Studio</MenuItem>
        </MenuContent>
      </Menu>
    </WindowSidebarHeader>
  )

  const trigger = screen.getByRole("button", { name: "Workspace: Northwind" })
  trigger.focus()
  await user.keyboard("{Enter}")
  await user.click(await screen.findByRole("menuitem", { name: "Acme Studio" }))
  expect(onAction).toHaveBeenCalledWith("acme", expect.anything())
})

test("a sidebar runs edge to edge unless it's asked to float", () => {
  const { container } = render(
    <>
      <Window aria-label="One">
        <WindowSidebar>Sidebar</WindowSidebar>
      </Window>
      <Window aria-label="Two">
        <WindowSidebar variant="floating">Sidebar</WindowSidebar>
      </Window>
    </>
  )
  const [edge, floating] = Array.from(container.querySelectorAll<HTMLElement>(".mb-window-sidebar"))
  expect(edge?.dataset.variant).toBe("edge")
  expect(floating?.dataset.variant).toBe("floating")
})

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)))

function Resizable(props: React.ComponentProps<typeof WindowSidebar>) {
  return (
    <Window aria-label="Mail">
      <WindowSidebar resizable aria-label="Mailboxes" {...props}>
        Mailboxes
      </WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle />
      </WindowTitlebar>
      <WindowBody>
        <button type="button">Message</button>
      </WindowBody>
    </Window>
  )
}

test("a resizable sidebar gets a named divider that points at it and states its width", async () => {
  const { container } = render(<Resizable defaultWidth={240} />)
  await settle()
  const sidebar = container.querySelector(".mb-window-sidebar") as HTMLElement
  expect(sidebar.style.getPropertyValue("--mb-window-sidebar-width")).toBe("240px")
  const divider = screen.getByRole("separator", { name: "Resize sidebar" })
  expect(divider.className).toContain("mb-window-resizer-handle")
  expect(divider.getAttribute("aria-orientation")).toBe("vertical")
  expect(divider.getAttribute("aria-controls")).toBe(sidebar.id)
  expect(divider.getAttribute("aria-valuetext")).toBe("240 pixels")
  expect(divider.hasAttribute("aria-valuenow")).toBe(true)
})

test("a sidebar that isn't resizable renders as before, with no divider or width of its own", () => {
  const { container } = render(
    <Window aria-label="Notes">
      <WindowSidebar>Folders</WindowSidebar>
      <WindowBody />
    </Window>
  )
  expect(screen.queryByRole("separator")).toBeNull()
  expect((container.querySelector(".mb-window-sidebar") as HTMLElement).getAttribute("style")).toBeNull()
})

function Collapsible(props: React.ComponentProps<typeof WindowSidebar>) {
  return (
    <Window aria-label="Mail">
      <WindowSidebar {...props}>Mailboxes</WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle />
      </WindowTitlebar>
      <WindowBody>
        <button type="button">Message</button>
      </WindowBody>
    </Window>
  )
}

test("the toggle hides and shows the sidebar, names itself for what it will do, and reports the change", async () => {
  const user = userEvent.setup()
  const onCollapsedChange = vi.fn()
  const { container } = render(<Collapsible onCollapsedChange={onCollapsedChange} />)
  await settle()
  const sidebar = container.querySelector(".mb-window-sidebar") as HTMLElement
  const toggle = screen.getByRole("button", { name: "Hide Sidebar" })
  expect(toggle.className).toContain("mb-window-pane-toggle")
  expect(toggle.getAttribute("aria-expanded")).toBe("true")
  expect(toggle.getAttribute("aria-controls")).toBe(sidebar.id)
  expect(toggle.getAttribute("aria-keyshortcuts")).toBe("Control+Meta+S")

  await user.click(toggle)
  expect(onCollapsedChange).toHaveBeenLastCalledWith(true)
  expect(sidebar.hasAttribute("data-collapsed")).toBe(true)
  const show = screen.getByRole("button", { name: "Show Sidebar" })
  expect(show.getAttribute("aria-expanded")).toBe("false")

  show.focus()
  await user.keyboard("{Enter}")
  expect(onCollapsedChange).toHaveBeenLastCalledWith(false)
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
})

test("Control-Command-S toggles the sidebar while focus is in the window, unless turned off", async () => {
  const user = userEvent.setup()
  const { container, unmount } = render(<Collapsible />)
  await settle()
  screen.getByRole("button", { name: "Message" }).focus()
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(container.querySelector(".mb-window-sidebar")?.hasAttribute("data-collapsed")).toBe(true)
  unmount()

  render(
    <Window aria-label="Notes">
      <WindowSidebar>Folders</WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle shortcut={false} />
      </WindowTitlebar>
      <WindowBody>
        <button type="button">Note</button>
      </WindowBody>
    </Window>
  )
  await settle()
  screen.getByRole("button", { name: "Note" }).focus()
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(screen.getByRole("button", { name: "Hide Sidebar" }).hasAttribute("aria-keyshortcuts")).toBe(false)
})

test("a controlled sidebar asks before it collapses and follows its prop", async () => {
  const user = userEvent.setup()
  const onCollapsedChange = vi.fn()
  const { container, rerender } = render(
    <Window aria-label="Mail">
      <WindowSidebar collapsed={false} onCollapsedChange={onCollapsedChange}>
        Mailboxes
      </WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle />
      </WindowTitlebar>
    </Window>
  )
  await settle()
  await user.click(screen.getByRole("button", { name: "Hide Sidebar" }))
  expect(onCollapsedChange).toHaveBeenCalledWith(true)
  const sidebar = container.querySelector(".mb-window-sidebar") as HTMLElement
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)

  rerender(
    <Window aria-label="Mail">
      <WindowSidebar collapsed onCollapsedChange={onCollapsedChange}>
        Mailboxes
      </WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle />
      </WindowTitlebar>
    </Window>
  )
  await settle()
  expect(sidebar.hasAttribute("data-collapsed")).toBe(true)
  expect(screen.getByRole("button", { name: "Show Sidebar" })).toBeTruthy()
})

test("autoSaveId restores the saved width and collapsed state", async () => {
  const saved = new Map<string, string>()
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      clear: () => saved.clear(),
    },
  })
  window.localStorage.setItem("macbetter:window-pane:mail-sidebar", JSON.stringify({ width: 300, collapsed: true }))
  const { container } = render(<Collapsible defaultWidth={220} autoSaveId="mail-sidebar" />)
  await settle()
  const sidebar = container.querySelector(".mb-window-sidebar") as HTMLElement
  expect(sidebar.style.getPropertyValue("--mb-window-sidebar-width")).toBe("300px")
  expect(sidebar.hasAttribute("data-collapsed")).toBe(true)
  fireEvent.click(screen.getByRole("button", { name: "Show Sidebar" }))
  await settle()
  expect(JSON.parse(window.localStorage.getItem("macbetter:window-pane:mail-sidebar") ?? "{}").collapsed).toBe(false)
  window.localStorage.clear()
})

test("hiding the sidebar with focus inside hands focus to the toggle, and showing it from the keyboard puts it back", async () => {
  const user = userEvent.setup()
  const { container } = render(
    <Window aria-label="Mail">
      <WindowSidebar>
        <button type="button">Inbox</button>
        <button type="button">Drafts</button>
      </WindowSidebar>
      <WindowTitlebar>
        <WindowSidebarToggle />
      </WindowTitlebar>
      <WindowBody>
        <button type="button">Message</button>
      </WindowBody>
    </Window>
  )
  await settle()
  const sidebar = container.querySelector(".mb-window-sidebar") as HTMLElement
  const drafts = screen.getByRole("button", { name: "Drafts" })
  drafts.focus()

  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(sidebar.hasAttribute("data-collapsed")).toBe(true)
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show Sidebar" }))

  // The shortcut still works from where focus landed, and focus goes back to the row.
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
  expect(document.activeElement).toBe(drafts)

  // Hidden and shown by the toggle from the keyboard: the same round trip.
  drafts.focus()
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  await user.keyboard("{Enter}")
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
  expect(document.activeElement).toBe(drafts)
})

test("with no toggle, focus in a hidden sidebar moves to the window itself", async () => {
  const user = userEvent.setup()
  function Controlled() {
    const [collapsed, setCollapsed] = React.useState(false)
    return (
      <Window aria-label="Mail">
        <WindowSidebar collapsed={collapsed} onCollapsedChange={setCollapsed}>
          <button type="button" onClick={() => setCollapsed(true)}>
            Hide
          </button>
        </WindowSidebar>
        <WindowBody />
      </Window>
    )
  }
  render(<Controlled />)
  await settle()
  screen.getByRole("button", { name: "Hide" }).focus()
  await user.keyboard("{Enter}")
  const win = screen.getByRole("group", { name: "Mail" })
  expect(document.activeElement).toBe(win)
  expect(win.getAttribute("tabindex")).toBe("-1")
})

test("Control-Command-S works from the page's body when the page has one window", async () => {
  const user = userEvent.setup()
  const { container } = render(<Collapsible />)
  await settle()
  ;(document.activeElement as HTMLElement | null)?.blur()
  expect(document.activeElement).toBe(document.body)
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(container.querySelector(".mb-window-sidebar")?.hasAttribute("data-collapsed")).toBe(true)
})
