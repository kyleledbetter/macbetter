import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import {
  Inspector,
  InspectorBody,
  InspectorClose,
  InspectorHeader,
  InspectorSection,
  InspectorSectionTitle,
  InspectorTitle,
  InspectorToggle,
} from "../src/components/inspector"
import { Window, WindowBody, WindowTitlebar } from "../src/components/window"

test("is a complementary landmark named by its title, with sections and a trailing action", () => {
  render(
    <Window aria-label="Launch plan">
      <WindowBody>Plan</WindowBody>
      <Inspector variant="floating" className="mine">
        <InspectorHeader>
          <InspectorTitle>Details</InspectorTitle>
        </InspectorHeader>
        <InspectorBody>
          <InspectorSection>
            <InspectorSectionTitle action={<button type="button">Add Output</button>}>Outputs</InspectorSectionTitle>
          </InspectorSection>
        </InspectorBody>
      </Inspector>
    </Window>
  )

  const panel = screen.getByRole("complementary", { name: "Details" })
  expect(panel.tagName).toBe("ASIDE")
  expect(panel.className).toBe("mb-inspector mine")
  expect(panel.dataset.variant).toBe("floating")
  expect(panel.previousElementSibling?.className).toBe("mb-window-body")
  expect(screen.getByRole("heading", { level: 2, name: "Details" }).className).toBe("mb-inspector-title")
  const section = screen.getByRole("heading", { level: 3, name: "Outputs" })
  expect(section.parentElement?.className).toBe("mb-inspector-section-header")
  expect(section.nextElementSibling?.className).toBe("mb-inspector-section-action")
  expect(screen.getByRole("button", { name: "Add Output" })).toBeTruthy()
})

test("defaults to the edge variant, and an explicit label wins over the title", () => {
  render(
    <Inspector aria-label="File info">
      <InspectorTitle>Details</InspectorTitle>
    </Inspector>
  )
  const panel = screen.getByRole("complementary", { name: "File info" })
  expect(panel.dataset.variant).toBe("edge")
})

test("the close button is named and runs from the keyboard", async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(
    <Inspector>
      <InspectorHeader>
        <InspectorTitle>Details</InspectorTitle>
        <InspectorClose onClick={onClose} />
      </InspectorHeader>
    </Inspector>
  )
  const close = screen.getByRole("button", { name: "Close Inspector" })
  expect(close.className).toContain("mb-inspector-close")
  await user.tab()
  expect(document.activeElement).toBe(close)
  await user.keyboard(" ")
  expect(onClose).toHaveBeenCalledTimes(1)
})

test("in a window, a resizable inspector gets a divider and a toggle that hides it from the keyboard", async () => {
  const user = userEvent.setup()
  const onCollapsedChange = vi.fn()
  const { container } = render(
    <Window aria-label="Harbor festival">
      <WindowTitlebar>
        <InspectorToggle shortcut="Alt+Meta+I" />
      </WindowTitlebar>
      <WindowBody>
        <button type="button">Poster</button>
      </WindowBody>
      <Inspector resizable defaultWidth={280} onCollapsedChange={onCollapsedChange}>
        <InspectorTitle>Details</InspectorTitle>
      </Inspector>
    </Window>
  )
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
  const panel = screen.getByRole("complementary", { name: "Details" })
  expect(panel.style.getPropertyValue("--mb-inspector-width")).toBe("280px")
  const divider = screen.getByRole("separator", { name: "Resize inspector" })
  expect(divider.getAttribute("aria-controls")).toBe(panel.id)
  expect(container.querySelector('.mb-window-resizer[data-pane="inspector"]')).not.toBeNull()

  const toggle = screen.getByRole("button", { name: "Hide Inspector" })
  expect(toggle.getAttribute("aria-controls")).toBe(panel.id)
  expect(toggle.getAttribute("aria-keyshortcuts")).toBe("Alt+Meta+I")
  screen.getByRole("button", { name: "Poster" }).focus()
  await user.keyboard("{Alt>}{Meta>}i{/Meta}{/Alt}")
  expect(onCollapsedChange).toHaveBeenLastCalledWith(true)
  expect(screen.getByRole("button", { name: "Show Inspector" }).getAttribute("aria-expanded")).toBe("false")
})

test("outside a window, or floating, an inspector has no divider", () => {
  render(
    <Window aria-label="Canvas">
      <WindowBody />
      <Inspector variant="floating" resizable aria-label="Fill" />
    </Window>
  )
  expect(screen.queryByRole("separator")).toBeNull()
})
