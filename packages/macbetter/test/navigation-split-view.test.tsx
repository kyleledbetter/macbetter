import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import * as React from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { List, ListRow, ListRowTitle, ListSection } from "../src/components/list"
import {
  NavigationSplitView,
  NavigationSplitViewContent,
  NavigationSplitViewDetail,
  NavigationSplitViewSidebar,
  type NavigationSplitViewColumn,
  type NavigationSplitViewVisibility,
  useNavigationSplitView,
} from "../src/components/navigation-split-view"
import { Inspector, InspectorToggle } from "../src/components/inspector"
import { Sidebar, SidebarItem, SidebarSection } from "../src/components/sidebar"

/* jsdom has no layout: give the view a width, and a ResizeObserver the test can drive. */
let width = 1200
const observers = new Set<{ callback: ResizeObserverCallback; targets: Element[] }>()

class TestResizeObserver {
  entry: { callback: ResizeObserverCallback; targets: Element[] }
  constructor(callback: ResizeObserverCallback) {
    this.entry = { callback, targets: [] }
    observers.add(this.entry)
  }
  observe(target: Element) {
    this.entry.targets.push(target)
  }
  unobserve() {}
  disconnect() {
    observers.delete(this.entry)
  }
}

function resize(next: number) {
  width = next
  act(() => {
    for (const { callback, targets } of [...observers]) {
      const entries = targets
        .filter((target) => target.classList.contains("mb-navigation-split-view"))
        .map((target) => ({ target, contentRect: { width: next, height: 600 } }) as unknown as ResizeObserverEntry)
      if (entries.length) callback(entries, {} as ResizeObserver)
    }
  })
}

const originalObserver = globalThis.ResizeObserver
beforeEach(() => {
  width = 1200
  globalThis.ResizeObserver = TestResizeObserver as unknown as typeof ResizeObserver
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return (this as HTMLElement).classList.contains("mb-navigation-split-view") ? width : 0
    },
  })
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      return (this as HTMLElement).classList.contains("mb-navigation-split-view") ? 600 : 0
    },
  })
})
afterEach(() => {
  delete document.documentElement.dataset.platform
  globalThis.ResizeObserver = originalObserver
  observers.clear()
  // @ts-expect-error restore jsdom's own getters
  delete HTMLElement.prototype.clientWidth
  // @ts-expect-error restore jsdom's own getters
  delete HTMLElement.prototype.clientHeight
})

const mailboxes = ["Inbox", "Drafts", "Sent"]
const messages = [
  { id: "m1", subject: "Launch checklist" },
  { id: "m2", subject: "Q3 dashboard" },
]

type MailProps = {
  initialMailbox?: string | null
  initialMessage?: string | null
  onVisibility?: (visibility: NavigationSplitViewVisibility) => void
  defaultColumnVisibility?: NavigationSplitViewVisibility
  preferred?: NavigationSplitViewColumn
}

function Mail({ initialMailbox = "Inbox", initialMessage = null, onVisibility, defaultColumnVisibility, preferred }: MailProps) {
  const [mailbox, setMailbox] = React.useState<string | null>(initialMailbox)
  const [message, setMessage] = React.useState<string | null>(initialMessage)
  const selected = messages.find((m) => m.id === message)
  return (
    <NavigationSplitView
      aria-label="Mail"
      data-testid="view"
      sidebarSelection={mailbox}
      onSidebarSelectionChange={setMailbox}
      contentSelection={message}
      onContentSelectionChange={setMessage}
      defaultColumnVisibility={defaultColumnVisibility}
      onColumnVisibilityChange={onVisibility}
      defaultPreferredCompactColumn={preferred}
    >
      <NavigationSplitViewSidebar title="Mailboxes">
        <Sidebar aria-label="Mailboxes">
          <SidebarSection>
            {mailboxes.map((name) => (
              <SidebarItem key={name} current={name === mailbox} onClick={() => setMailbox(name)}>
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
        </Sidebar>
      </NavigationSplitViewSidebar>
      <NavigationSplitViewContent title={mailbox ?? "Messages"} subtitle="2 unread">
        <List variant="plain" aria-label="Messages">
          <ListSection>
            {messages.map((m) => (
              <ListRow key={m.id} aria-current={m.id === message || undefined} onClick={() => setMessage(m.id)}>
                <ListRowTitle>{m.subject}</ListRowTitle>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </NavigationSplitViewContent>
      <NavigationSplitViewDetail title={selected?.subject}>
        {selected ? <p>Body of {selected.subject}</p> : <p>No message selected</p>}
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

test("in wide width the three columns sit side by side as labeled regions", () => {
  render(<Mail initialMessage="m1" />)
  const view = screen.getByTestId("view")
  expect(view.className).toBe("mb-navigation-split-view")
  expect(view.dataset.layout).toBe("regular")
  expect(view.dataset.width).toBe("wide")
  expect(view.dataset.columns).toBe("3")

  const sidebar = screen.getByRole("region", { name: "Mailboxes" })
  const content = screen.getByRole("region", { name: "Inbox" })
  const detail = screen.getByRole("region", { name: "Launch checklist" })
  expect([sidebar, content, detail].map((column) => column.dataset.column)).toEqual(["sidebar", "content", "detail"])
  expect(sidebar.className).toBe("mb-navigation-split-view-column")
  expect(sidebar.hasAttribute("data-hidden")).toBe(false)
  expect(content.querySelector(".mb-navigation-split-view-bar-subtitle")?.textContent).toBe("2 unread")
  // The selected row carries aria-current, which the stylesheet fills in regular width.
  expect(screen.getByRole("button", { name: "Launch checklist" }).getAttribute("aria-current")).toBe("true")
  // The sidebar button sits in the sidebar's bar while it shows.
  const toggle = screen.getByRole("button", { name: "Hide Sidebar" })
  expect(sidebar.contains(toggle)).toBe(true)
  expect(toggle.getAttribute("aria-controls")).toBe(sidebar.id)
  expect(toggle.getAttribute("aria-expanded")).toBe("true")
})

test("the sidebar button and Control-Command-S hide and show the sidebar", async () => {
  const user = userEvent.setup()
  const onVisibility = vi.fn()
  render(<Mail onVisibility={onVisibility} />)
  const sidebar = screen.getByRole("region", { name: "Mailboxes" })

  await user.click(screen.getByRole("button", { name: "Hide Sidebar" }))
  expect(onVisibility).toHaveBeenLastCalledWith("doubleColumn")
  expect(sidebar.hasAttribute("data-hidden")).toBe(true)
  expect(sidebar.hasAttribute("inert")).toBe(true)
  const show = screen.getByRole("button", { name: "Show Sidebar" })
  expect(screen.getByRole("region", { name: "Inbox" }).contains(show)).toBe(true)
  expect(document.activeElement).toBe(show)

  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(onVisibility).toHaveBeenLastCalledWith("all")
  expect(sidebar.hasAttribute("data-hidden")).toBe(false)
})

test("on iPad, between regular and wide, the sidebar of three columns opens over the content and closes on Escape", async () => {
  const user = userEvent.setup()
  document.documentElement.dataset.platform = "ipados"
  width = 900
  render(<Mail />)
  const view = screen.getByTestId("view")
  expect(view.dataset.width).toBe("regular")
  const sidebar = screen.getByRole("region", { name: "Mailboxes", hidden: true })
  expect(sidebar.dataset.placement).toBe("overlay")
  expect(sidebar.hasAttribute("data-hidden")).toBe(true)

  await user.click(screen.getByRole("button", { name: "Show Sidebar" }))
  expect(sidebar.hasAttribute("data-hidden")).toBe(false)

  // Choosing a mailbox in the overlay puts it away.
  await user.click(screen.getByRole("button", { name: "Drafts" }))
  expect(sidebar.hasAttribute("data-hidden")).toBe(true)
  expect(screen.getByRole("region", { name: "Drafts" }).dataset.column).toBe("content")
  // Focus follows the choice into the content column instead of staying in the closed overlay.
  await waitFor(() => expect(screen.getByRole("region", { name: "Drafts" }).contains(document.activeElement)).toBe(true))

  await user.click(screen.getByRole("button", { name: "Show Sidebar" }))
  expect(sidebar.hasAttribute("data-hidden")).toBe(false)
  await user.keyboard("{Escape}")
  expect(sidebar.hasAttribute("data-hidden")).toBe(true)
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show Sidebar" }))
})

test("compact width is a push stack showing the deepest selected column, with a back button named for where it goes", async () => {
  width = 390
  render(<Mail initialMessage="m2" preferred="detail" />)
  const view = screen.getByTestId("view")
  expect(view.dataset.layout).toBe("compact")
  expect(view.querySelector(".mb-navigation-stack")).toBeTruthy()

  const detail = screen.getByRole("region", { name: "Q3 dashboard" })
  expect(detail.dataset.position).toBe("top")
  expect(detail.dataset.column).toBe("detail")
  const back = screen.getByRole("button", { name: "Back to Inbox" })
  expect(back.textContent).toBe("Inbox")
  // No sidebar button in a stack.
  expect(screen.queryByRole("button", { name: /Sidebar/ })).toBeNull()
})

test("going back in compact width clears the selection of the column it leaves", async () => {
  const user = userEvent.setup()
  width = 390
  render(<Mail initialMessage="m1" preferred="detail" />)

  await user.click(screen.getByRole("button", { name: "Back to Inbox" }))
  await waitFor(() => expect(screen.getByRole("region", { name: "Inbox" }).dataset.position).toBe("top"), { timeout: 3000 })
  expect(document.querySelector('[data-column="detail"]')).toBeNull()

  // Escape goes back too, here to the mailboxes.
  screen.getByRole("button", { name: "Back to Mailboxes" }).focus()
  await user.keyboard("{Escape}")
  await waitFor(() => expect(screen.getByRole("region", { name: "Mailboxes" }).dataset.position).toBe("top"), { timeout: 3000 })
  expect(document.querySelectorAll(".mb-navigation-screen")).toHaveLength(1)

  // Choosing a mailbox and a message pushes the columns again.
  await user.click(screen.getByRole("button", { name: "Sent" }))
  expect(screen.getByRole("region", { name: "Sent" }).dataset.position).toBe("top")
  await user.click(screen.getByRole("button", { name: "Q3 dashboard" }))
  expect(screen.getByRole("region", { name: "Q3 dashboard" }).dataset.position).toBe("top")
})

test("a Mac window keeps three columns side by side down to regular width", () => {
  width = 900
  render(<Mail />)
  const sidebar = screen.getByRole("region", { name: "Mailboxes" })
  expect(sidebar.dataset.placement).toBe("inline")
  expect(sidebar.hasAttribute("data-hidden")).toBe(false)
})

test("resizing through the breakpoints keeps the selection", () => {
  document.documentElement.dataset.platform = "ipados"
  render(<Mail initialMessage="m1" />)
  const view = screen.getByTestId("view")
  expect(view.dataset.width).toBe("wide")

  resize(900)
  expect(view.dataset.width).toBe("regular")
  expect(screen.getByRole("region", { name: "Launch checklist" }).dataset.column).toBe("detail")

  resize(500)
  expect(view.dataset.layout).toBe("compact")
  expect(view.dataset.sizeClass).toBe("compact")
  expect(screen.getByRole("region", { name: "Launch checklist" }).dataset.position).toBe("top")

  resize(1200)
  expect(view.dataset.layout).toBe("regular")
  expect(screen.getByRole("button", { name: "Launch checklist" }).getAttribute("aria-current")).toBe("true")
  expect(screen.getByRole("region", { name: "Mailboxes" }).hasAttribute("data-hidden")).toBe(false)
})

test("two columns push the detail from the sidebar, and the hook drives an uncontrolled selection", async () => {
  const user = userEvent.setup()
  width = 390
  function Rows() {
    const { sidebarSelection, setSidebarSelection, layout } = useNavigationSplitView()
    return (
      <List aria-label="Settings" data-layout={layout}>
        <ListSection>
          {["General", "Wi-Fi"].map((name) => (
            <ListRow key={name} aria-current={sidebarSelection === name || undefined} onClick={() => setSidebarSelection(name)}>
              <ListRowTitle>{name}</ListRowTitle>
            </ListRow>
          ))}
        </ListSection>
      </List>
    )
  }
  function Detail() {
    const { sidebarSelection } = useNavigationSplitView()
    return <p>{sidebarSelection} options</p>
  }
  const onChange = vi.fn()
  render(
    <NavigationSplitView onSidebarSelectionChange={onChange}>
      <NavigationSplitViewSidebar title="Settings">
        <Rows />
      </NavigationSplitViewSidebar>
      <NavigationSplitViewDetail title="Details">
        <Detail />
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
  expect(document.querySelector(".mb-navigation-split-view")?.getAttribute("data-columns")).toBe("2")

  await user.click(screen.getByRole("button", { name: "Wi-Fi" }))
  expect(onChange).toHaveBeenLastCalledWith("Wi-Fi")
  expect(screen.getByRole("region", { name: "Details" }).dataset.position).toBe("top")
  expect(screen.getByText("Wi-Fi options")).toBeTruthy()

  // Let the push land before going back.
  await waitFor(() => expect(document.querySelector(".mb-navigation-stack")?.hasAttribute("data-transition")).toBe(false), { timeout: 3000 })
  await user.click(screen.getByRole("button", { name: "Back to Settings" }))
  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(null), { timeout: 3000 })
})

test("a column's width props set its starting width", () => {
  render(
    <NavigationSplitView data-testid="view">
      <NavigationSplitViewSidebar title="Library" idealWidth={260} minWidth={200} maxWidth={300}>
        <p>Sidebar</p>
      </NavigationSplitViewSidebar>
      <NavigationSplitViewDetail title="Album">
        <p>Detail</p>
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
  expect(screen.getByTestId("view").style.getPropertyValue("--mb-navigation-split-view-sidebar-width")).toBe("260px")
})

test("a view that starts compact opens on its root list, even with something selected", () => {
  width = 390
  render(<Mail initialMessage="m2" />)
  expect(screen.getByRole("region", { name: "Mailboxes" }).dataset.position).toBe("top")
  expect(document.querySelector('[data-column="detail"]')).toBeNull()
})

test("preferredCompactColumn picks where a compact start opens and reports where people go", async () => {
  const user = userEvent.setup()
  width = 390
  const onChange = vi.fn()
  function Controlled() {
    const [column, setColumn] = React.useState<NavigationSplitViewColumn>("content")
    const [message, setMessage] = React.useState<string | null>("m1")
    return (
      <NavigationSplitView
        aria-label="Mail"
        defaultSidebarSelection="Inbox"
        contentSelection={message}
        onContentSelectionChange={setMessage}
        preferredCompactColumn={column}
        onPreferredCompactColumnChange={(next) => {
          onChange(next)
          setColumn(next)
        }}
      >
        <NavigationSplitViewSidebar title="Mailboxes">
          <p>Mailboxes</p>
        </NavigationSplitViewSidebar>
        <NavigationSplitViewContent title="Inbox">
          <button type="button" onClick={() => setMessage("m1")}>
            Launch checklist
          </button>
        </NavigationSplitViewContent>
        <NavigationSplitViewDetail title="Launch checklist">
          <button type="button" onClick={() => setColumn("sidebar")}>
            All Mailboxes
          </button>
        </NavigationSplitViewDetail>
      </NavigationSplitView>
    )
  }
  render(<Controlled />)
  expect(screen.getByRole("region", { name: "Inbox" }).dataset.position).toBe("top")
  await user.click(screen.getByRole("button", { name: "Launch checklist" }))
  expect(screen.getByRole("region", { name: "Launch checklist" }).dataset.position).toBe("top")
  expect(onChange).toHaveBeenLastCalledWith("detail")
  // Setting it back pops to that column.
  await user.click(screen.getByRole("button", { name: "All Mailboxes" }))
  await waitFor(() => expect(screen.getByRole("region", { name: "Mailboxes" }).dataset.position).toBe("top"), { timeout: 3000 })
})

function Triage({ sidebarShortcut }: { sidebarShortcut?: string | false }) {
  const [selected, setSelected] = React.useState<string | null>("m1")
  const message = messages.find((m) => m.id === selected)
  return (
    <NavigationSplitView data-testid="view" sidebarSelection={selected} onSidebarSelectionChange={setSelected} sidebarShortcut={sidebarShortcut}>
      <NavigationSplitViewContent title="Inbox" subtitle="2 open" idealWidth={320}>
        <List variant="plain" aria-label="Messages">
          <ListSection>
            {messages.map((m) => (
              <ListRow key={m.id} aria-current={m.id === selected || undefined} onClick={() => setSelected(m.id)}>
                <ListRowTitle>{m.subject}</ListRowTitle>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </NavigationSplitViewContent>
      <NavigationSplitViewDetail title={message?.subject ?? "Inbox"}>
        <p>{message ? `Body of ${message.subject}` : "Nothing selected"}</p>
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

test("content and detail with no sidebar: the list is a content column, with no sidebar button or shortcut", async () => {
  const user = userEvent.setup()
  const outer = vi.fn((event: KeyboardEvent) => event.defaultPrevented)
  document.addEventListener("keydown", outer)
  render(<Triage />)
  const view = screen.getByTestId("view")
  expect(view.dataset.columns).toBe("2")
  expect(view.dataset.leadingColumn).toBe("content")
  expect(view.style.getPropertyValue("--mb-navigation-split-view-content-width")).toBe("320px")
  const list = screen.getByRole("region", { name: "Inbox" })
  expect(list.dataset.column).toBe("content")
  expect(list.hasAttribute("data-leading")).toBe(true)
  expect(list.querySelector(".mb-navigation-split-view-bar-subtitle")?.textContent).toBe("2 open")
  expect(screen.queryByRole("button", { name: /Sidebar/ })).toBeNull()

  // Control-Command-S is left to the window or tab view around it.
  screen.getByRole("button", { name: "Launch checklist" }).focus()
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(outer).toHaveLastReturnedWith(false)
  expect(list.hasAttribute("data-hidden")).toBe(false)
  document.removeEventListener("keydown", outer)
})

test("content and detail in compact width: the list is the root and the detail goes back to it", async () => {
  const user = userEvent.setup()
  width = 390
  render(<Triage />)
  const list = screen.getByRole("region", { name: "Inbox" })
  expect(list.dataset.column).toBe("content")
  expect(list.dataset.position).toBe("top")
  await user.click(screen.getByRole("button", { name: "Q3 dashboard" }))
  expect(screen.getByRole("region", { name: "Q3 dashboard" }).dataset.position).toBe("top")
  expect(screen.getByRole("button", { name: "Back to Inbox" })).toBeTruthy()
})

test("sidebarShortcut turns Control-Command-S off or changes it", async () => {
  const user = userEvent.setup()
  const onVisibility = vi.fn()
  function Off() {
    return (
      <NavigationSplitView sidebarShortcut={false} onColumnVisibilityChange={onVisibility}>
        <NavigationSplitViewSidebar title="Mailboxes">
          <button type="button">Inbox</button>
        </NavigationSplitViewSidebar>
        <NavigationSplitViewDetail title="Detail">
          <p>Detail</p>
        </NavigationSplitViewDetail>
      </NavigationSplitView>
    )
  }
  render(<Off />)
  screen.getByRole("button", { name: "Inbox" }).focus()
  await user.keyboard("{Control>}{Meta>}s{/Meta}{/Control}")
  expect(onVisibility).not.toHaveBeenCalled()
  // The button still works.
  await user.click(screen.getByRole("button", { name: "Hide Sidebar" }))
  expect(onVisibility).toHaveBeenLastCalledWith("detailOnly")
})

function Item({ preferred }: { preferred?: NavigationSplitViewColumn }) {
  return (
    <NavigationSplitView defaultSidebarSelection="m1" defaultPreferredCompactColumn={preferred}>
      <NavigationSplitViewContent title="Inbox">
        <p>Messages</p>
      </NavigationSplitViewContent>
      <NavigationSplitViewDetail
        title="Launch checklist"
        toolbar={<InspectorToggle />}
        inspector={
          <Inspector resizable aria-label="Details">
            <p>Requester</p>
          </Inspector>
        }
      >
        <p>Body</p>
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

test("a detail's inspector is a pane beside it in regular width, toggled from the detail's toolbar", async () => {
  const user = userEvent.setup()
  render(<Item />)
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
  const panel = screen.getByRole("complementary", { name: "Details" })
  expect(panel.parentElement?.className).toBe("mb-navigation-split-view-column-inner")
  expect(screen.getByRole("separator", { name: "Resize inspector" })).toBeTruthy()
  const toggle = screen.getByRole("button", { name: "Hide Inspector" })
  expect(toggle.getAttribute("aria-controls")).toBe(panel.id)
  await user.click(toggle)
  expect(panel.hasAttribute("data-collapsed")).toBe(true)
  expect(screen.getByRole("button", { name: "Show Inspector" }).getAttribute("aria-expanded")).toBe("false")
})

test("in compact width the detail's inspector opens in a sheet", async () => {
  const user = userEvent.setup()
  width = 390
  render(<Item preferred="detail" />)
  expect(screen.queryByRole("complementary", { name: "Details" })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Show Inspector" }))
  const sheet = await screen.findByRole("dialog", { name: "Details" })
  expect(sheet.querySelector(".mb-inspector")).not.toBeNull()
  // The inspector in the sheet isn't a pane: no divider.
  expect(screen.queryByRole("separator", { name: "Resize inspector" })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Done" }))
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Details" })).toBeNull())
})
