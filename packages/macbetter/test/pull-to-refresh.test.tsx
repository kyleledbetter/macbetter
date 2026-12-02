import { act, fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { List, ListRow, ListRowTitle, ListSection } from "../src/components/list"
import { PullToRefresh } from "../src/components/pull-to-refresh"
import { ScrollView } from "../src/components/scroll-view"

test("wraps the content with a hidden spinner and refreshes from its shortcut", async () => {
  let finish = () => {}
  const onRefresh = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
  render(
    <PullToRefresh onRefresh={onRefresh} refreshShortcut="F5" data-testid="area">
      <button type="button">Inbox</button>
    </PullToRefresh>
  )
  const area = screen.getByTestId("area")
  expect(area.className).toBe("mb-pull-to-refresh")
  const indicator = area.querySelector(".mb-pull-to-refresh-indicator") as HTMLElement
  expect(indicator.getAttribute("aria-hidden")).toBe("true")
  expect(indicator.querySelector(".mb-activity-indicator")).toBeTruthy()
  expect(area.querySelector(".mb-pull-to-refresh-content")?.textContent).toBe("Inbox")

  fireEvent.keyDown(screen.getByRole("button", { name: "Inbox" }), { key: "F5" })
  expect(onRefresh).toHaveBeenCalledTimes(1)
  expect(area.getAttribute("aria-busy")).toBe("true")
  expect(area.style.getPropertyValue("--mb-pull")).toBe("56px")
  // A second press while one runs doesn't start another.
  fireEvent.keyDown(area, { key: "F5" })
  expect(onRefresh).toHaveBeenCalledTimes(1)
  await act(async () => finish())
  expect(area.hasAttribute("aria-busy")).toBe(false)
  expect(area.style.getPropertyValue("--mb-pull")).toBe("0px")
})

test("List and ScrollView take onRefresh, and leave their content alone without it", () => {
  const { container, rerender } = render(
    <List onRefresh={() => {}}>
      <ListSection>
        <ListRow>
          <ListRowTitle>Inbox</ListRowTitle>
        </ListRow>
      </ListSection>
    </List>
  )
  const list = container.firstElementChild as HTMLElement
  expect(list.hasAttribute("data-refreshable")).toBe(true)
  expect(list.firstElementChild?.className).toBe("mb-pull-to-refresh")
  rerender(
    <List>
      <ListSection />
    </List>
  )
  expect((container.firstElementChild as HTMLElement).firstElementChild?.className).toBe("mb-list-section")

  render(
    <ScrollView aria-label="Messages" onRefresh={() => {}}>
      <p>Hello</p>
    </ScrollView>
  )
  const viewport = screen.getByRole("region", { name: "Messages" })
  expect(viewport.querySelector(".mb-pull-to-refresh .mb-pull-to-refresh-content p")?.textContent).toBe("Hello")
})
