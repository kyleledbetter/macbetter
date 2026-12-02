import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import * as React from "react"
import { expect, test } from "vitest"
import { Tab, TabSection, TabView, TabViewToolbar, type TabViewProps } from "../src/components/tab-view"
import { Window } from "../src/components/window"

function Mail({ layout, ...props }: Partial<TabViewProps>) {
  const [value, setValue] = React.useState("inbox")
  return (
    <TabView aria-label="Mail" layout={layout} value={value} onValueChange={setValue} {...props}>
      <Tab value="inbox" label="Inbox" icon={<svg />} badge={3}>
        <p>Inbox messages</p>
      </Tab>
      <Tab value="vip" label="VIP" icon={<svg />}>
        <p>VIP messages</p>
      </Tab>
      <Tab value="drafts" label="Drafts" icon={<svg />} badge={2}>
        <p>Drafts list</p>
      </Tab>
      <Tab value="sent" label="Sent" icon={<svg />}>
        <p>Sent mail</p>
      </Tab>
      <Tab value="archive" label="Archive" icon={<svg />} placement="sidebarOnly">
        <p>Archived mail</p>
      </Tab>
      <Tab value="search" label="Search" icon={<svg />} placement="pinned">
        <p>Search mail</p>
      </Tab>
      <TabSection title="Folders">
        <Tab value="receipts" label="Receipts" icon={<svg />}>
          <p>Receipts folder</p>
        </Tab>
      </TabSection>
    </TabView>
  )
}

test("in regular width, the sections are a sidebar with badges in each row's name", async () => {
  const user = userEvent.setup()
  const { container } = render(<Mail layout="sidebar" />)

  const root = container.firstElementChild as HTMLElement
  expect(root.className).toBe("mb-tab-view")
  expect(root.dataset.layout).toBe("sidebar")
  const nav = screen.getByRole("navigation", { name: "Mail" })
  expect(nav.classList.contains("mb-sidebar")).toBe(true)
  expect(within(nav).getByRole("list", { name: "Folders" })).toBeTruthy()
  const inbox = within(nav).getByRole("button", { name: "Inbox, 3 new items" })
  expect(inbox.getAttribute("aria-current")).toBe("page")
  expect(within(nav).getAllByRole("button")).toHaveLength(7)
  expect(screen.getByText("Inbox messages")).toBeTruthy()

  await user.click(within(nav).getByRole("button", { name: "Receipts" }))
  expect(within(nav).getByRole("button", { name: "Receipts" }).getAttribute("aria-current")).toBe("page")
  expect(screen.getByText("Receipts folder").closest(".mb-tab-view-panel")?.hasAttribute("data-selected")).toBe(true)
  // The first tab stays mounted, hidden and inert, so its state survives.
  const inboxPanel = screen.getByText("Inbox messages").closest(".mb-tab-view-panel") as HTMLElement
  expect(inboxPanel.hasAttribute("data-selected")).toBe(false)
  expect(inboxPanel.hasAttribute("inert")).toBe(true)
})

test("in compact width, five items fit: pinned and loose tabs, then More for the rest", () => {
  render(<Mail layout="tab-bar" />)

  const nav = screen.getByRole("navigation", { name: "Mail" })
  expect(nav.classList.contains("mb-tab-bar-list")).toBe(true)
  expect(nav.dataset.edge).toBe("bottom")
  const names = within(nav)
    .getAllByRole("button")
    .map((item) => item.getAttribute("aria-label") ?? item.textContent)
  expect(names).toEqual(["Inbox, 3 new items", "VIP", "Drafts, 2 new items", "Search", "More"])
})

test("More opens a list of the rest, and a tab under More keeps More current", async () => {
  const user = userEvent.setup()
  render(<Mail layout="tab-bar" />)

  const bar = screen.getByRole("navigation", { name: "Mail" })
  await user.click(within(bar).getByRole("button", { name: "More" }))
  expect(within(bar).getByRole("button", { name: "More" }).getAttribute("aria-current")).toBe("page")
  expect(screen.getByRole("heading", { name: "More" })).toBeTruthy()
  const receipts = screen.getByRole("button", { name: "Receipts" })
  expect(screen.getByRole("button", { name: "Sent" })).toBeTruthy()
  expect(screen.getByRole("button", { name: "Archive" })).toBeTruthy()

  await user.click(receipts)
  expect(screen.getByText("Receipts folder").closest(".mb-tab-view-panel")?.hasAttribute("data-selected")).toBe(true)
  expect(screen.getByRole("heading", { name: "More" }).closest(".mb-tab-view-panel")?.hasAttribute("data-selected")).toBe(
    false
  )
  expect(within(bar).getByRole("button", { name: "More" }).getAttribute("aria-current")).toBe("page")
})

test("the selection survives a change of layout, and focus follows it", async () => {
  const user = userEvent.setup()
  let resize: (layout: "sidebar" | "tab-bar") => void = () => {}
  function Resizing() {
    const [layout, setLayout] = React.useState<"sidebar" | "tab-bar">("tab-bar")
    resize = setLayout
    return <Mail layout={layout} />
  }
  render(<Resizing />)

  const bar = screen.getByRole("navigation", { name: "Mail" })
  await user.click(within(bar).getByRole("button", { name: "More" }))
  await user.click(screen.getByRole("button", { name: "Archive" }))
  within(bar).getByRole("button", { name: "More" }).focus()

  act(() => resize("sidebar"))
  const sidebar = screen.getByRole("navigation", { name: "Mail" })
  expect(sidebar.classList.contains("mb-sidebar")).toBe(true)
  const archive = within(sidebar).getByRole("button", { name: "Archive" })
  expect(archive.getAttribute("aria-current")).toBe("page")
  expect(document.activeElement).toBe(archive)

  act(() => resize("tab-bar"))
  const more = within(screen.getByRole("navigation", { name: "Mail" })).getByRole("button", { name: "More" })
  expect(more.getAttribute("aria-current")).toBe("page")
  expect(document.activeElement).toBe(more)
})

test("keyboard: Tab walks the bar's items and Enter chooses one", async () => {
  const user = userEvent.setup()
  render(<Mail layout="tab-bar" />)

  const bar = screen.getByRole("navigation", { name: "Mail" })
  within(bar).getByRole("button", { name: "Inbox, 3 new items" }).focus()
  await user.tab()
  expect(document.activeElement).toBe(within(bar).getByRole("button", { name: "VIP" }))
  await user.keyboard("{Enter}")
  expect(within(bar).getByRole("button", { name: "VIP" }).getAttribute("aria-current")).toBe("page")
  expect(screen.getByText("VIP messages").closest(".mb-tab-view-panel")?.hasAttribute("data-selected")).toBe(true)
})

test("router mode: tabs render as links and other children are the content", () => {
  render(
    <TabView aria-label="Mail" layout="tab-bar" value="inbox">
      <Tab value="inbox" label="Inbox" render={<a href="/inbox" />} />
      <Tab value="sent" label="Sent" href="/sent" />
      <main>Route content</main>
    </TabView>
  )
  const inbox = screen.getByRole("link", { name: "Inbox" })
  expect(inbox.getAttribute("href")).toBe("/inbox")
  expect(inbox.getAttribute("aria-current")).toBe("page")
  expect(screen.getByRole("link", { name: "Sent" }).getAttribute("href")).toBe("/sent")
  expect(screen.getByRole("main").closest(".mb-tab-view-outlet")).not.toBeNull()
})

test("in a Window, the sidebar takes the window sidebar's props and a WindowSidebarToggle hides it", async () => {
  const { Window, WindowSidebarHeader, WindowSidebarToggle, WindowTrafficLights } = await import("../src/components/window")
  const user = userEvent.setup()
  const onCollapsedChange = (collapsed: boolean) => calls.push(collapsed)
  const calls: boolean[] = []
  const { container } = render(
    <Mail
      layout="sidebar"
      render={<Window aria-label="Mail" />}
      sidebarHeader={
        <WindowSidebarHeader>
          <WindowTrafficLights />
          <WindowSidebarToggle />
        </WindowSidebarHeader>
      }
      sidebarProps={{ defaultWidth: 240, onCollapsedChange }}
    />
  )
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
  const sidebar = container.querySelector(".mb-window-sidebar.mb-tab-view-sidebar") as HTMLElement
  expect(sidebar.style.getPropertyValue("--mb-window-sidebar-width")).toBe("240px")

  await user.click(screen.getByRole("button", { name: "Hide Sidebar" }))
  expect(sidebar.hasAttribute("data-collapsed")).toBe(true)
  expect(calls).toEqual([true])
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(sidebar.hasAttribute("data-collapsed")).toBe(false)
  expect(calls).toEqual([true, false])
})

test("in a Window with a tab bar, the sidebar's header moves to the top of the window", async () => {
  const { Window, WindowTrafficLights } = await import("../src/components/window")
  const { container } = render(<Mail layout="tab-bar" render={<Window aria-label="Mail" />} sidebarHeader={<WindowTrafficLights />} />)
  const strip = container.querySelector(".mb-tab-view-titlebar")
  expect(strip?.querySelector(".mb-window-traffic-lights")).not.toBeNull()
  expect(container.querySelector(".mb-window-sidebar")).toBeNull()
  // Outside a Window there's no title bar to move to.
  const plain = render(<Mail layout="tab-bar" sidebarHeader={<WindowTrafficLights />} />)
  expect(plain.container.querySelector(".mb-tab-view-titlebar")).toBeNull()
})

test("a bottom accessory sits in the content area in both layouts, and marks the tab view", () => {
  const { container, rerender } = render(<Mail layout="tab-bar" bottomAccessory={<button type="button">Pause</button>} />)
  const root = container.firstElementChild as HTMLElement
  expect(root.dataset.accessory).toBe("")
  const accessory = container.querySelector(".mb-tab-view-content > .mb-tab-view-accessory") as HTMLElement
  expect(accessory.classList.contains("mb-glass")).toBe(true)
  expect(accessory.dataset.shape).toBe("capsule")
  expect(within(accessory).getByRole("button", { name: "Pause" })).toBeTruthy()

  rerender(<Mail layout="sidebar" bottomAccessory={<button type="button">Pause</button>} />)
  expect(container.querySelector(".mb-tab-view-content > .mb-tab-view-accessory")).toBe(accessory)

  rerender(<Mail layout="sidebar" />)
  expect(root.hasAttribute("data-accessory")).toBe(false)
  expect(container.querySelector(".mb-tab-view-accessory")).toBeNull()
})

test("each tab's toolbar is a title bar in a window, switches with the tab, and renders nothing elsewhere", async () => {
  const user = userEvent.setup()
  function Screen({ name }: { name: string }) {
    const [count, setCount] = React.useState(0)
    return (
      <>
        <TabViewToolbar>
          <button type="button" onClick={() => setCount(count + 1)}>
            {`${name} action`}
          </button>
        </TabViewToolbar>
        <p>{`${name} ran ${count} times`}</p>
      </>
    )
  }
  const app = (inWindow: boolean) => (
    <TabView aria-label="Dashboard" layout="sidebar" render={inWindow ? <Window aria-label="Site analytics" /> : undefined}>
      <Tab value="overview" label="Overview">
        <Screen name="Overview" />
      </Tab>
      <Tab value="reports" label="Reports">
        <Screen name="Reports" />
      </Tab>
    </TabView>
  )
  const { container, unmount } = render(app(true))
  const toolbar = screen.getByRole("button", { name: "Overview action" }).closest(".mb-tab-view-toolbar") as HTMLElement
  expect(toolbar.classList.contains("mb-window-titlebar")).toBe(true)
  expect(toolbar.closest(".mb-tab-view-panel")?.hasAttribute("data-selected")).toBe(true)

  // The toolbar's control uses the tab's own state.
  await user.click(screen.getByRole("button", { name: "Overview action" }))
  expect(screen.getByText("Overview ran 1 times")).toBeTruthy()

  await user.click(within(screen.getByRole("navigation", { name: "Dashboard" })).getByRole("button", { name: "Reports" }))
  const reports = screen.getByRole("button", { name: "Reports action" })
  expect(reports.closest(".mb-tab-view-panel")?.hasAttribute("data-selected")).toBe(true)
  expect(toolbar.closest(".mb-tab-view-panel")?.hasAttribute("inert")).toBe(true)
  expect(container.querySelectorAll(".mb-tab-view-toolbar")).toHaveLength(2)
  unmount()

  render(app(false))
  expect(screen.queryByRole("button", { name: "Overview action" })).toBeNull()
  expect(screen.getByText("Overview ran 0 times")).toBeTruthy()
})
