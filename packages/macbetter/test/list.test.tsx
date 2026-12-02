import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowContent,
  ListRowIcon,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "../src/components/list"
import { Switch } from "../src/components/switch"

test("lays out a Settings section with macbetter's classes", () => {
  const { container } = render(
    <List variant="grouped" className="mine">
      <ListSection header="Connectivity" footer="Wi-Fi joins known networks automatically.">
        <ListRow href="#wi-fi">
          <ListRowIcon color="blue">W</ListRowIcon>
          <ListRowTitle>Wi-Fi</ListRowTitle>
          <ListRowSubtitle>Secure network</ListRowSubtitle>
          <ListRowValue>macbetter HQ</ListRowValue>
          <ListRowAccessory type="disclosure" />
        </ListRow>
      </ListSection>
    </List>
  )

  const list = container.firstElementChild as HTMLElement
  expect(list.className).toBe("mb-list mine")
  expect(list.dataset.variant).toBe("grouped")
  expect(screen.getByText("Connectivity").className).toBe("mb-list-section-header")
  expect(screen.getByText("Wi-Fi joins known networks automatically.").className).toBe("mb-list-section-footer")

  const icon = container.querySelector(".mb-list-row-icon") as HTMLElement
  expect(icon.dataset.color).toBe("blue")
  expect(icon.getAttribute("aria-hidden")).toBe("true")
  const chevron = container.querySelector(".mb-list-row-accessory") as HTMLElement
  expect(chevron.dataset.type).toBe("disclosure")
  expect(chevron.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
})

test("a row is a link with href, a button with onClick and static otherwise", async () => {
  const user = userEvent.setup()
  const onClick = vi.fn()
  render(
    <List>
      <ListSection>
        <ListRow href="#bluetooth">
          <ListRowTitle>Bluetooth</ListRowTitle>
          <ListRowValue>On</ListRowValue>
        </ListRow>
        <ListRow onClick={onClick}>
          <ListRowTitle>Sign Out</ListRowTitle>
        </ListRow>
        <ListRow>
          <ListRowTitle>Airplane Mode</ListRowTitle>
          <ListRowAccessory>
            <Switch aria-label="Airplane Mode" />
          </ListRowAccessory>
        </ListRow>
      </ListSection>
    </List>
  )

  const link = screen.getByRole("link", { name: "Bluetooth On" })
  expect(link.getAttribute("href")).toBe("#bluetooth")
  expect(link.className).toBe("mb-list-row")
  expect(link.hasAttribute("data-interactive")).toBe(true)

  const button = screen.getByRole("button", { name: "Sign Out" })
  button.focus()
  await user.keyboard("{Enter}")
  await user.click(button)
  expect(onClick).toHaveBeenCalledTimes(2)

  const toggle = screen.getByRole("switch", { name: "Airplane Mode" })
  const staticRow = toggle.closest(".mb-list-row") as HTMLElement
  expect(staticRow.tagName).toBe("DIV")
  expect(staticRow.hasAttribute("data-interactive")).toBe(false)
  await user.click(toggle)
  expect(toggle.getAttribute("aria-checked")).toBe("true")
})

test("a disabled button row ignores presses", async () => {
  const user = userEvent.setup()
  const onClick = vi.fn()
  render(
    <List>
      <ListSection>
        <ListRow disabled onClick={onClick}>
          <ListRowTitle>Erase iPhone</ListRowTitle>
        </ListRow>
      </ListSection>
    </List>
  )
  await user.click(screen.getByRole("button", { name: "Erase iPhone" }))
  expect(onClick).not.toHaveBeenCalled()
})

test("gives a row a slot that spans every column", () => {
  render(
    <List aria-label="Account">
      <ListSection>
        <ListRow>
          <ListRowContent>
            <input aria-label="Display name" />
          </ListRowContent>
        </ListRow>
      </ListSection>
    </List>
  )
  const field = screen.getByRole("textbox", { name: "Display name" })
  expect(field.parentElement?.className).toBe("mb-list-row-content")
  expect(field.parentElement?.parentElement?.className).toBe("mb-list-row")
})

function Inbox({ onTodo = () => {}, onDelete = () => {} }: { onTodo?: () => void; onDelete?: () => void }) {
  return (
    <List variant="plain">
      <ListSection>
        <ListRow href="#invoice">
          <ListRowTitle>Invoice 1042 is overdue</ListRowTitle>
          <ListRowSubtitle>Billing</ListRowSubtitle>
          <ListRowSwipeActions side="leading" allowsFullSwipe>
            <ListRowSwipeAction tint="blue" icon={<svg />} onAction={onTodo}>
              Todo
            </ListRowSwipeAction>
          </ListRowSwipeActions>
          <ListRowSwipeActions side="trailing">
            <ListRowSwipeAction tint="gray" onAction={() => {}}>
              Ignore
            </ListRowSwipeAction>
            <ListRowSwipeAction role="destructive" onAction={onDelete}>
              Delete
            </ListRowSwipeAction>
          </ListRowSwipeActions>
        </ListRow>
      </ListSection>
    </List>
  )
}

test("puts swipe actions behind the row, hidden until it opens", () => {
  const { container } = render(<Inbox />)
  const item = container.querySelector(".mb-list-item") as HTMLElement
  expect(item.hasAttribute("data-swipeable")).toBe(true)
  const row = screen.getByRole("link", { name: /Invoice 1042/ })
  expect(row.parentElement).toBe(item)
  expect(row.getAttribute("aria-description")).toBe("Actions available")
  expect(row.hasAttribute("data-actions")).toBe(true)

  const [leading, trailing] = [...item.querySelectorAll<HTMLElement>(".mb-list-swipe-actions")]
  expect(leading?.dataset.side).toBe("start")
  expect(leading?.hasAttribute("data-full-swipe")).toBe(true)
  expect(trailing?.dataset.side).toBe("end")
  // Hidden actions are inert, so Tab skips them.
  expect(trailing?.hasAttribute("inert")).toBe(true)
  // Trailing actions run outward from the row: the first one sits at the outer edge, last in the line.
  const labels = [...trailing!.querySelectorAll(".mb-list-swipe-action")].map((el) => el.textContent)
  expect(labels).toEqual(["Delete", "Ignore"])
  const remove = trailing!.querySelector<HTMLElement>("[data-role='destructive']")!
  expect(remove.dataset.tint).toBe("red")
  expect(remove.style.getPropertyValue("--mb-swipe-i")).toBe("1")
  expect(trailing!.style.getPropertyValue("--mb-swipe-n")).toBe("2")
  const todo = leading!.querySelector<HTMLElement>(".mb-list-swipe-action")!
  expect(todo.hasAttribute("data-first")).toBe(true)
  expect(todo.querySelector(".mb-list-swipe-action-icon")?.getAttribute("aria-hidden")).toBe("true")
})

// Browsers turn Shift+F10 and the context-menu key into a contextmenu event on the focused element.
test("offers the same actions in a context menu, from the keyboard", async () => {
  const user = userEvent.setup()
  const onTodo = vi.fn()
  render(<Inbox onTodo={onTodo} />)
  const row = screen.getByRole("link", { name: /Invoice 1042/ })
  row.focus()
  fireEvent.contextMenu(row)
  const menu = screen.getByRole("menu")
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Todo", "Ignore", "Delete"])
  expect(menu.querySelector("[role='separator']")).toBeTruthy()
  expect(screen.getByRole("menuitem", { name: "Delete" }).hasAttribute("data-destructive")).toBe(true)
  await user.keyboard("{Enter}")
  expect(onTodo).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole("menu")).toBeNull()
})

test("a destructive action collapses the row, then runs, and the row comes back if it wasn't removed", async () => {
  const animations: { finished: Promise<void>; cancel: () => void }[] = []
  const animate = vi.fn(() => {
    const animation = { finished: Promise.resolve(), cancel: vi.fn() }
    animations.push(animation)
    return animation
  })
  Element.prototype.animate = animate as unknown as Element["animate"]
  const onDelete = vi.fn()
  const { container } = render(<Inbox onDelete={onDelete} />)
  const item = container.querySelector(".mb-list-item") as HTMLElement
  fireEvent.contextMenu(screen.getByRole("link", { name: /Invoice 1042/ }))
  await act(async () => {
    screen.getByRole("menuitem", { name: "Delete" }).click()
  })
  expect(item.dataset.removingTint).toBe("red")
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 80))
  })
  expect(onDelete).toHaveBeenCalledTimes(1)
  // Still in the page, so the delete didn't happen: the row expands again.
  expect(animate).toHaveBeenCalledTimes(2)
  expect(item.hasAttribute("data-removing")).toBe(false)
})

/** Actions from a component of the app's own, which ListRow can't see by type. */
function RowActions({ onTodo }: { onTodo: () => void }) {
  return (
    <>
      <ListRowSwipeActions side="leading" allowsFullSwipe>
        <ListRowSwipeAction tint="blue" onAction={onTodo}>
          Todo
        </ListRowSwipeAction>
      </ListRowSwipeActions>
      <ListRowSwipeActions>
        <ListRowSwipeAction role="destructive" onAction={() => {}}>
          Delete
        </ListRowSwipeAction>
      </ListRowSwipeActions>
    </>
  )
}

test("swipe actions rendered by a component of your own register with their row", async () => {
  const user = userEvent.setup()
  const onTodo = vi.fn()
  const { container } = render(
    <List variant="plain">
      <ListSection>
        <ListRow href="#invoice">
          <ListRowTitle>Invoice 1042 is overdue</ListRowTitle>
          <RowActions onTodo={onTodo} />
        </ListRow>
      </ListSection>
    </List>
  )
  const item = container.querySelector(".mb-list-item") as HTMLElement
  expect(item.hasAttribute("data-swipeable")).toBe(true)
  const row = screen.getByRole("link", { name: /Invoice 1042/ })
  expect(row.getAttribute("aria-description")).toBe("Actions available")
  // The actions sit beside the row, not inside it.
  expect(row.querySelector(".mb-list-swipe-actions")).toBeNull()
  const sides = [...item.querySelectorAll<HTMLElement>(":scope > .mb-list-swipe-actions")].map((el) => el.dataset.side)
  expect(sides).toEqual(["start", "end"])

  row.focus()
  fireEvent.contextMenu(row)
  expect(screen.getAllByRole("menuitem").map((entry) => entry.textContent)).toEqual(["Todo", "Delete"])
  await user.keyboard("{Enter}")
  expect(onTodo).toHaveBeenCalledTimes(1)
})
