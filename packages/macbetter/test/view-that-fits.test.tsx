import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test, vi } from "vitest"
import { ViewThatFits, firstThatFits } from "../src/components/view-that-fits"

afterEach(() => vi.restoreAllMocks())

function Share() {
  return (
    <ViewThatFits align="end" className="actions" data-testid="fits">
      <button type="button">Share Album</button>
      <button type="button" aria-label="Share Album">
        ⇪
      </button>
    </ViewThatFits>
  )
}

/** Gives the container a width and each option the width of its text. */
function layout(available: number) {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("mb-view-that-fits") ? available : 0
  })
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("mb-view-that-fits-option") ? (this.textContent?.length ?? 0) * 10 : 0
  })
}

test("picks the first option no wider than the space, or the last", () => {
  expect(firstThatFits([120, 40], 200)).toBe(0)
  expect(firstThatFits([120, 40], 100)).toBe(1)
  expect(firstThatFits([120, 80], 20)).toBe(1)
  expect(firstThatFits([], 20)).toBe(0)
})

test("shows the option that fits and hides the rest from assistive tech and the keyboard", async () => {
  const user = userEvent.setup()
  layout(60)
  render(<Share />)

  const root = screen.getByTestId("fits")
  expect(root.className).toBe("mb-view-that-fits actions")
  expect(root.dataset.align).toBe("end")

  const [labeled, icon] = Array.from(root.children) as HTMLElement[]
  expect(labeled.className).toBe("mb-view-that-fits-option")
  expect(labeled.hasAttribute("data-active")).toBe(false)
  expect(labeled.getAttribute("aria-hidden")).toBe("true")
  expect(labeled.hasAttribute("inert")).toBe(true)
  expect(icon.hasAttribute("data-active")).toBe(true)

  expect(screen.getAllByRole("button", { name: "Share Album" })).toHaveLength(1)
  // jsdom doesn't skip inert subtrees when tabbing; browsers do. The shown option works from the keyboard.
  const shown = icon.querySelector("button") as HTMLButtonElement
  let shared = 0
  shown.addEventListener("click", () => shared++)
  shown.focus()
  await user.keyboard("{Enter}")
  expect(shared).toBe(1)
})

test("shows the widest option when it fits, and the first one on the server", () => {
  expect(renderToString(<Share />)).toMatch(/class="mb-view-that-fits-option" data-active="">.*Share Album<\/button>/)
  layout(400)
  render(<Share />)
  expect(screen.getByRole("button", { name: "Share Album" }).textContent).toBe("Share Album")
})
