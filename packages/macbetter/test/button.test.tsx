import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { Button, ButtonSpinner } from "../src/components/button"

test("runs its action from a click and from the keyboard", async () => {
  const user = userEvent.setup()
  const onClick = vi.fn()
  render(<Button onClick={onClick}>Save</Button>)

  const button = screen.getByRole("button", { name: "Save" })
  await user.click(button)
  button.focus()
  await user.keyboard("{Enter}")
  await user.keyboard(" ")

  expect(onClick).toHaveBeenCalledTimes(3)
  expect(button.getAttribute("aria-disabled")).toBeNull()
})

test("carries its variant, tone, size and shape for the stylesheet", () => {
  render(
    <Button variant="filled" tone="destructive" size="lg" shape="capsule" block>
      Delete
    </Button>
  )

  const button = screen.getByRole("button", { name: "Delete" })
  expect(button.className).toContain("mb-button")
  expect(button.dataset.variant).toBe("filled")
  expect(button.dataset.tone).toBe("destructive")
  expect(button.dataset.size).toBe("lg")
  expect(button.dataset.shape).toBe("capsule")
  expect(button.hasAttribute("data-block")).toBe(true)
})

test("keeps a caller's class, as a string or a function of state", () => {
  render(
    <>
      <Button className="mine">One</Button>
      <Button className={() => "computed"}>Two</Button>
    </>
  )

  expect(screen.getByRole("button", { name: "One" }).className).toBe("mb-button mine")
  expect(screen.getByRole("button", { name: "Two" }).className).toBe("mb-button computed")
})

test("a disabled button ignores presses", async () => {
  const user = userEvent.setup()
  const onClick = vi.fn()
  render(
    <Button disabled onClick={onClick}>
      Save
    </Button>
  )

  await user.click(screen.getByRole("button", { name: "Save" }))
  expect(onClick).not.toHaveBeenCalled()
})

test("the spinner is hidden from assistive tech and keeps turning under Reduce Motion", () => {
  const { container } = render(
    <Button>
      <ButtonSpinner className="mine" />
      Sync Now
    </Button>
  )

  const spinner = container.querySelector(".mb-button-spinner") as HTMLElement
  expect(spinner.className).toBe("mb-button-spinner mine")
  expect(spinner.getAttribute("aria-hidden")).toBe("true")
  expect(spinner.dataset.show).toBe("pending")
  expect(spinner.dataset.motion).toBe("essential")
})

test("labelVisibility puts the label in a span that still names the button, and shows it as a tooltip", async () => {
  const user = userEvent.setup()
  render(
    <>
      <Button labelVisibility="never">
        <svg aria-hidden="true" />
        Share
      </Button>
      <Button labelVisibility="auto">
        <svg aria-hidden="true" />
        Download
      </Button>
      <Button>
        <svg aria-hidden="true" />
        Print
      </Button>
    </>
  )

  const share = screen.getByRole("button", { name: "Share" })
  expect(share.dataset.labelVisibility).toBe("never")
  expect(share.querySelector(":scope > .mb-button-label")?.textContent).toBe("Share")
  expect(screen.getByRole("button", { name: "Download" }).dataset.labelVisibility).toBe("auto")
  // Without the prop, nothing changes: no span, no attribute.
  const print = screen.getByRole("button", { name: "Print" })
  expect(print.querySelector(".mb-button-label")).toBeNull()
  expect(print.hasAttribute("data-label-visibility")).toBe(false)

  await user.tab()
  expect(document.activeElement).toBe(share)
  expect(await screen.findByRole("tooltip")).toHaveProperty("textContent", "Share")
})

test("a label with no icon never collapses, and says so in development", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  render(<Button labelVisibility="never">Save</Button>)
  const save = screen.getByRole("button", { name: "Save" })
  expect(save.hasAttribute("data-label-visibility")).toBe(false)
  expect(save.querySelector(".mb-button-label")).toBeNull()
  expect(warn).toHaveBeenCalled()
  warn.mockRestore()
})
