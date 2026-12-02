import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { expect, test, vi } from "vitest"
import {
  countActiveFilters,
  FilterMenu,
  FilterMenuClear,
  FilterMenuGroup,
  FilterMenuOption,
  FilterMenuSummary,
  summarizeFilters,
} from "../src/components/filter-menu"
import type { FilterMenuGroupData, FilterMenuValue } from "../src/components/filter-menu"
import { Toolbar } from "../src/components/toolbar"

const groups: FilterMenuGroupData[] = [
  {
    name: "type",
    title: "Show",
    defaultValue: "all",
    options: [
      { value: "all", label: "All Mail" },
      { value: "unread", label: "Unread" },
    ],
  },
  {
    name: "from",
    title: "From",
    selection: "multiple",
    options: [
      { value: "jonah", label: "Jonah Park", summary: "From Jonah" },
      { value: "ines", label: "Inès Moreau" },
    ],
  },
]

function Mail({ onValueChange }: { onValueChange?: (value: FilterMenuValue) => void }) {
  const [value, setValue] = useState<FilterMenuValue>({})
  return (
    <>
      <FilterMenu
        groups={groups}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          onValueChange?.(next)
        }}
      />
      <FilterMenuSummary groups={groups} value={value} />
    </>
  )
}

test("the button is named for the filter and how many are on, and tints while any is", async () => {
  const user = userEvent.setup()
  render(<Mail />)
  const button = screen.getByRole("button", { name: "Filter" })
  expect(button.className).toBe("mb-button mb-menu-trigger mb-filter-menu-button")
  expect(button.hasAttribute("data-active")).toBe(false)
  expect(button.querySelector("svg")).not.toBeNull()

  await user.click(button)
  expect(screen.queryByRole("menuitem", { name: "Clear Filters" })).toBeNull()
  await user.click(screen.getByRole("menuitemradio", { name: "Unread" }))
  await user.click(screen.getByRole("menuitemcheckbox", { name: "Jonah Park" }))
  await user.keyboard("{Escape}")

  const active = screen.getByRole("button", { name: "Filter, 2 active" })
  expect(active.hasAttribute("data-active")).toBe(true)
  expect(active.dataset.variant).toBe("tinted")
  expect(active.querySelector(".mb-filter-menu-count")?.textContent).toBe("2")
  expect(screen.getByText("Filtered by: Unread, From Jonah").className).toBe("mb-filter-menu-summary")
})

test("Clear Filters puts every group back, from the keyboard", async () => {
  const user = userEvent.setup()
  const onValueChange = vi.fn()
  render(<Mail onValueChange={onValueChange} />)
  const button = screen.getByRole("button", { name: "Filter" })
  button.focus()
  await user.keyboard("{Enter}")
  expect(screen.getAllByRole("group").length).toBeGreaterThan(0)
  await user.keyboard("{ArrowDown} ")
  expect(onValueChange).toHaveBeenLastCalledWith({ type: "unread" })
  await user.keyboard("{Escape}")
  await user.keyboard("{Enter}")
  await user.keyboard("{ArrowUp}{Enter}")
  expect(onValueChange).toHaveBeenLastCalledWith({ type: "all", from: [] })
  expect(screen.queryByRole("menu")).toBeNull()
  expect(screen.getByRole("button", { name: "Filter" })).toBe(document.activeElement)
  expect(screen.queryByText(/Filtered by/)).toBeNull()
})

test("reads composed groups and a renamed Clear item", async () => {
  const user = userEvent.setup()
  render(
    <FilterMenu label="Filter files" defaultValue={{ kind: "images" }}>
      <FilterMenuGroup name="kind" title="Kind" defaultValue="any">
        <FilterMenuOption value="any">Any Kind</FilterMenuOption>
        <FilterMenuOption value="images">Images</FilterMenuOption>
      </FilterMenuGroup>
      <FilterMenuClear>Show All Files</FilterMenuClear>
    </FilterMenu>
  )
  await user.click(screen.getByRole("button", { name: "Filter files, 1 active" }))
  expect(screen.getByRole("menuitemradio", { name: "Images" }).getAttribute("aria-checked")).toBe("true")
  await user.click(screen.getByRole("menuitem", { name: "Show All Files" }))
  expect(screen.getByRole("button", { name: "Filter files" })).toBeTruthy()
})

test("chips are a toolbar of capsule menus and toggles", async () => {
  const user = userEvent.setup()
  render(<FilterMenu groups={groups} presentation="chips" defaultValue={{ type: "unread" }} />)
  const row = screen.getByRole("toolbar", { name: "Filter, 1 active" })
  expect(row.className).toBe("mb-filter-menu-chips")
  const show = screen.getByRole("button", { name: "Show: Unread" })
  expect(show.dataset.variant).toBe("tinted")
  await user.click(show)
  expect(screen.getByRole("menuitemradio", { name: "Unread" }).getAttribute("aria-checked")).toBe("true")
  await user.keyboard("{Escape}")
  await user.click(screen.getByRole("button", { name: "Clear Filters" }))
  expect(screen.getByRole("button", { name: "Show" }).dataset.variant).toBe("bezeled")
})

test("auto renders both, for the stylesheet to choose by size class", () => {
  const { container } = render(<FilterMenu groups={groups} presentation="auto" />)
  const root = container.querySelector(".mb-filter-menu") as HTMLElement
  expect(root.dataset.presentation).toBe("auto")
  expect(root.querySelector(".mb-filter-menu-chips")).not.toBeNull()
  expect(root.querySelector(".mb-filter-menu-button")).not.toBeNull()
})

test("in a toolbar, the button joins it", () => {
  render(
    <Toolbar aria-label="Mailbox">
      <FilterMenu groups={groups} defaultValue={{ type: "unread" }} />
    </Toolbar>
  )
  const button = screen.getByRole("button", { name: "Filter, 1 active" })
  expect(button.className).toBe("mb-toolbar-button mb-toolbar-menu mb-filter-menu-button")
  expect(button.hasAttribute("data-active")).toBe(true)
})

test("summarize and count", () => {
  expect(countActiveFilters(groups, { type: "all", from: [] })).toBe(0)
  expect(countActiveFilters(groups, { type: "unread", from: ["jonah", "ines"] })).toBe(3)
  expect(summarizeFilters(groups, { from: ["ines"] })).toBe("Filtered by: Inès Moreau")
  expect(summarizeFilters(groups, { type: "unread" }, { prefix: "" })).toBe("Unread")
  expect(summarizeFilters(groups, {})).toBe("")
})
