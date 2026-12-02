import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"
import { SafeArea, safeAreaEdges } from "../src/components/safe-area"

test("names the sides it pads for the stylesheet", () => {
  expect(safeAreaEdges()).toEqual(["top", "right", "bottom", "left"])
  expect(safeAreaEdges("vertical")).toEqual(["top", "bottom"])
  expect(safeAreaEdges(["bottom", "horizontal"])).toEqual(["right", "bottom", "left"])

  render(
    <SafeArea edges={["top", "bottom"]} min={16} className="screen" style={{ color: "red" }} data-testid="area">
      Content
    </SafeArea>
  )
  const area = screen.getByTestId("area")
  expect(area.className).toBe("mb-safe-area screen")
  expect(area.dataset.edges).toBe("top bottom")
  expect(area.style.getPropertyValue("--mb-safe-area-min")).toBe("16px")
  expect(area.style.color).toBe("red")
})

test("takes a CSS length, renders another element and keeps its content reachable by keyboard", async () => {
  const user = userEvent.setup()
  render(
    <SafeArea edges="bottom" min="var(--mb-space-4)" render={<footer />}>
      <button type="button">Done</button>
    </SafeArea>
  )
  const footer = screen.getByRole("contentinfo")
  expect(footer.dataset.edges).toBe("bottom")
  expect(footer.style.getPropertyValue("--mb-safe-area-min")).toBe("var(--mb-space-4)")
  await user.tab()
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Done" }))
})
