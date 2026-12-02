import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"
import { SearchField } from "../src/components/search-field"

test("draws the magnifier and a named clear button around a search input", async () => {
  const user = userEvent.setup()
  render(<SearchField aria-label="Search boards" size="sm" groupClassName="toolbar-search" />)

  const input = screen.getByRole("searchbox", { name: "Search boards" }) as HTMLInputElement
  expect(input.placeholder).toBe("Search")
  expect(input.className).toBe("mb-search-field-input")
  const group = input.parentElement as HTMLElement
  expect(group.className).toBe("mb-search-field toolbar-search")
  expect(group.dataset.size).toBe("sm")
  expect(group.querySelector(".mb-search-field-glyph")).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull()

  await user.click(input)
  await user.keyboard("revenue")
  await user.click(screen.getByRole("button", { name: "Clear search" }))
  expect(input.value).toBe("")
  expect(document.activeElement).toBe(input)
})

test("className and other props go to the input; a plain field renders no search bar", () => {
  const { container } = render(<SearchField aria-label="Search" className="query" data-testid="q" style={{ width: 10 }} />)
  const input = screen.getByTestId("q")
  expect(input.tagName).toBe("INPUT")
  expect(input.className).toBe("mb-search-field-input query")
  expect(input.style.width).toBe("10px")
  expect(container.querySelector(".mb-search-bar")).toBeNull()
})

test("Cancel clears the query and ends the search; the scope bar is part of the bar", async () => {
  const user = userEvent.setup()
  const onCancel = vi.fn()
  const onValueChange = vi.fn()
  const { container } = render(
    <SearchField
      aria-label="Search mail"
      cancelButton
      cancelLabel="Annuler"
      onCancel={onCancel}
      onValueChange={onValueChange}
      scopeBar={<button type="button">Inbox</button>}
    />
  )
  const bar = container.querySelector(".mb-search-bar") as HTMLElement
  expect(bar.querySelector(".mb-search-bar-field > .mb-search-field")).toBeTruthy()
  expect(bar.querySelector(".mb-search-bar-scopes")?.textContent).toBe("Inbox")
  const input = screen.getByRole("searchbox", { name: "Search mail" }) as HTMLInputElement
  expect(bar.hasAttribute("data-active")).toBe(false)
  await user.click(input)
  expect(bar.hasAttribute("data-active")).toBe(true)
  await user.keyboard("lease")
  // Moving to a scope keeps the search going.
  fireEvent.blur(input, { relatedTarget: screen.getByRole("button", { name: "Inbox" }) })
  expect(bar.hasAttribute("data-active")).toBe(true)
  await user.click(screen.getByRole("button", { name: "Annuler" }))
  expect(input.value).toBe("")
  expect(onValueChange).toHaveBeenLastCalledWith("", expect.anything())
  expect(onCancel).toHaveBeenCalledTimes(1)
  expect(bar.hasAttribute("data-active")).toBe(false)
  expect(document.activeElement).not.toBe(input)
})
