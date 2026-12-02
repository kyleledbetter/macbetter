import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"
import { TabBar, TabBarItem, TabBarList, TabBarPanel } from "../src/components/tab-bar"

function Music({ variant }: { variant?: "floating" | "classic" }) {
  return (
    <TabBar defaultValue="home">
      <TabBarPanel value="home">Recently played</TabBarPanel>
      <TabBarPanel value="library">Your albums</TabBarPanel>
      <TabBarPanel value="search">Search Music</TabBarPanel>
      <TabBarList aria-label="Music" variant={variant}>
        <TabBarItem value="home" icon={<svg data-testid="icon" />}>Home</TabBarItem>
        <TabBarItem value="library" icon={<svg />}>Library</TabBarItem>
        <TabBarItem value="search" icon={<svg />}>Search</TabBarItem>
      </TabBarList>
    </TabBar>
  )
}

test("pre-composes the glass capsule, its pill and each item's icon and label", () => {
  render(<Music />)

  const list = screen.getByRole("tablist", { name: "Music" })
  expect(list.className).toBe("mb-tab-bar-list mb-glass")
  expect(list.dataset.variant).toBe("floating")
  expect(list.querySelector(".mb-tab-bar-indicator")).not.toBeNull()
  const home = screen.getByRole("tab", { name: "Home" })
  expect(home.className).toBe("mb-tab-bar-item")
  expect(screen.getByTestId("icon").parentElement?.className).toBe("mb-tab-bar-item-icon")
  expect(home.querySelector(".mb-tab-bar-item-label")?.textContent).toBe("Home")
  expect(screen.getByRole("tabpanel").className).toBe("mb-tab-bar-panel")
})

test("the classic bar has no glass and no pill", () => {
  render(<Music variant="classic" />)

  const list = screen.getByRole("tablist", { name: "Music" })
  expect(list.className).toBe("mb-tab-bar-list")
  expect(list.dataset.variant).toBe("classic")
  expect(list.querySelector(".mb-tab-bar-indicator")).toBeNull()
})

test("arrow keys move between tabs and show their panels", async () => {
  const user = userEvent.setup()
  render(<Music />)

  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("tabpanel", { name: "Home" }))
  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Home" }))
  await user.keyboard("{ArrowRight}")
  const library = screen.getByRole("tab", { name: "Library" })
  expect(document.activeElement).toBe(library)
  expect(library.getAttribute("aria-selected")).toBe("true")
  expect(screen.getByRole("tabpanel", { name: "Library" }).textContent).toBe("Your albums")
})

function Standalone({ onValueChange }: { onValueChange?: (value: string) => void }) {
  return (
    <div data-testid="screen">
      <TabBarList aria-label="Mail" defaultValue="inbox" onValueChange={onValueChange}>
        <TabBarItem value="inbox" icon={<svg />} badge={3}>
          Inbox
        </TabBarItem>
        <TabBarItem value="drafts" icon={<svg />} badge={140} badgeLabel="140 drafts">
          Drafts
        </TabBarItem>
        <TabBarItem value="sent" icon={<svg />} badge>
          Sent
        </TabBarItem>
        <TabBarItem value="search" href="#search" icon={<svg />}>
          Search
        </TabBarItem>
      </TabBarList>
    </div>
  )
}

test("on its own, the bar is a navigation landmark with the current item marked", async () => {
  const user = userEvent.setup()
  const changes: string[] = []
  render(<Standalone onValueChange={(value) => changes.push(value)} />)

  const nav = screen.getByRole("navigation", { name: "Mail" })
  expect(nav.className).toBe("mb-tab-bar-list mb-glass")
  expect(nav.dataset.standalone).toBe("")
  expect(nav.dataset.insetTarget).toBe("parent")
  expect(nav.dataset.position).toBe("absolute")
  expect(screen.queryByRole("tablist")).toBeNull()
  expect(screen.getAllByRole("listitem")).toHaveLength(4)

  const inbox = screen.getByRole("button", { name: "Inbox, 3 new items" })
  expect(inbox.getAttribute("aria-current")).toBe("page")
  expect(screen.getByRole("link", { name: "Search" }).getAttribute("href")).toBe("#search")

  await user.tab()
  expect(document.activeElement).toBe(inbox)
  await user.tab()
  await user.keyboard("{Enter}")
  const drafts = screen.getByRole("button", { name: "Drafts, 140 drafts" })
  expect(drafts.getAttribute("aria-current")).toBe("page")
  expect(inbox.getAttribute("aria-current")).toBeNull()
  expect(changes).toEqual(["drafts"])
})

test("badges cap at 99+, a dot has no digits, and names include them", () => {
  render(<Standalone />)

  const drafts = screen.getByRole("button", { name: /^Drafts/ })
  const badge = drafts.querySelector(".mb-tab-bar-item-badge")
  expect(badge?.getAttribute("aria-hidden")).toBe("true")
  expect(badge?.textContent).toContain("99+")
  const sent = screen.getByRole("button", { name: "Sent, new" })
  expect(sent.querySelector(".mb-tab-bar-item-badge")?.hasAttribute("data-dot")).toBe(true)
})

test("badges inside a TabBar join the tab's name", () => {
  render(
    <TabBar defaultValue="home">
      <TabBarPanel value="home">Home</TabBarPanel>
      <TabBarList aria-label="Music">
        <TabBarItem value="home" icon={<svg />} badge={2}>
          Home
        </TabBarItem>
      </TabBarList>
    </TabBar>
  )
  expect(screen.getByRole("tab", { name: "Home, 2 new items" })).toBeTruthy()
})

test("an inset target other than the parent gets the inset from script", () => {
  const target = document.createElement("main")
  document.body.append(target)
  const { unmount } = render(
    <TabBarList aria-label="Mail" insetTarget={target} variant="classic">
      <TabBarItem value="inbox">Inbox</TabBarItem>
    </TabBarList>
  )
  expect(screen.getByRole("navigation").dataset.insetTarget).toBe("element")
  unmount()
  expect(target.style.getPropertyValue("--mb-content-inset-bottom")).toBe("")
  target.remove()
})

test("a standalone bar's bottom accessory sits above it in a glass capsule and grows the inset", () => {
  const { container } = render(
    <div>
      <TabBarList aria-label="Listen" defaultValue="home" variant="classic" bottomAccessory={<button type="button">Pause</button>}>
        <TabBarItem value="home">Home</TabBarItem>
        <TabBarItem value="library">Library</TabBarItem>
      </TabBarList>
    </div>
  )
  const accessory = container.querySelector(".mb-tab-bar-accessory") as HTMLElement
  expect(accessory.classList.contains("mb-glass")).toBe(true)
  expect(accessory.dataset.barVariant).toBe("classic")
  expect(accessory.nextElementSibling).toBe(screen.getByRole("navigation", { name: "Listen" }))
  expect(screen.getByRole("navigation", { name: "Listen" }).dataset.accessory).toBe("")
  expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy()
})
