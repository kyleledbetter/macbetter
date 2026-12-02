import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { AutomationRow } from "../src/components/automation-row"
import {
  List,
  ListRowContextMenu,
  ListRowContextMenuActions,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListSection,
} from "../src/components/list"
import { MenuItem } from "../src/components/menu"

test("Space turns the automation off, and the row opens its editor", async () => {
  const user = userEvent.setup()
  const onEnabledChange = vi.fn()
  const onOpen = vi.fn()
  render(
    <List>
      <ListSection>
        <AutomationRow
          title="When I arrive home"
          detail="Unlock Front door and turn on 3 lights"
          defaultEnabled
          onEnabledChange={onEnabledChange}
          onOpen={onOpen}
        />
      </ListSection>
    </List>
  )
  const toggle = screen.getByRole("switch", { name: "When I arrive home" })
  expect(toggle.getAttribute("aria-checked")).toBe("true")
  toggle.focus()
  await user.keyboard(" ")
  expect(onEnabledChange).toHaveBeenCalledWith(false)
  expect(toggle.getAttribute("aria-checked")).toBe("false")

  await user.click(screen.getByRole("button", { name: "When I arrive home" }))
  expect(onOpen).toHaveBeenCalledTimes(1)
  expect(document.querySelector(".mb-automation-row")?.className).toContain("mb-list-row")
})

test("passes swipe actions and a context menu through to its row", async () => {
  const user = userEvent.setup()
  const onDelete = vi.fn()
  const { container } = render(
    <List>
      <ListSection>
        <AutomationRow title="At sunset" detail="Turn on Sconces" defaultEnabled={false}>
          <ListRowSwipeActions>
            <ListRowSwipeAction role="destructive" removesRow={false} onAction={onDelete}>
              Delete
            </ListRowSwipeAction>
          </ListRowSwipeActions>
          <ListRowContextMenu>
            <MenuItem>Test This Automation</MenuItem>
            <ListRowContextMenuActions />
          </ListRowContextMenu>
        </AutomationRow>
      </ListSection>
    </List>
  )
  const item = container.querySelector(".mb-list-item") as HTMLElement
  expect(item.hasAttribute("data-swipeable")).toBe(true)
  const row = item.querySelector(":scope > .mb-list-row") as HTMLElement
  expect(row.classList.contains("mb-automation-row")).toBe(true)
  expect(item.querySelector(":scope > .mb-list-swipe-actions[data-side='end']")?.textContent).toBe("Delete")
  row.focus()
  fireEvent.contextMenu(row)
  expect(screen.getAllByRole("menuitem").map((entry) => entry.textContent)).toEqual(["Test This Automation", "Delete"])
  await user.click(screen.getByRole("menuitem", { name: "Delete" }))
  expect(onDelete).toHaveBeenCalledTimes(1)
})
