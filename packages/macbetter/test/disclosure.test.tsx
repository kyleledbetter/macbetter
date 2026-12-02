import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test } from "vitest"
import {
  Disclosure,
  DisclosureButton,
  DisclosureContent,
  DisclosureGroup,
  DisclosureHeader,
  DisclosureItem,
  DisclosurePanel,
  DisclosureTrigger,
} from "../src/components/disclosure"

function Group() {
  return (
    <DisclosureGroup variant="plain" defaultValue={["backup"]}>
      <DisclosureItem value="backup">
        <DisclosureHeader>
          <DisclosureTrigger>iCloud Backup</DisclosureTrigger>
        </DisclosureHeader>
        <DisclosurePanel>Backs up every night.</DisclosurePanel>
      </DisclosureItem>
      <DisclosureItem value="relay">
        <DisclosureHeader>
          <DisclosureTrigger>Private Relay</DisclosureTrigger>
        </DisclosureHeader>
        <DisclosurePanel>Hides your IP address.</DisclosurePanel>
      </DisclosureItem>
    </DisclosureGroup>
  )
}

test("a group's triggers carry a chevron and open one panel at a time from the keyboard", async () => {
  const user = userEvent.setup()
  const { container } = render(<Group />)

  const group = container.firstElementChild as HTMLElement
  expect(group.className).toBe("mb-disclosure-group")
  expect(group.dataset.variant).toBe("plain")

  const backup = screen.getByRole("button", { name: "iCloud Backup" })
  const relay = screen.getByRole("button", { name: "Private Relay" })
  expect(backup.className).toBe("mb-disclosure-trigger")
  expect(backup.querySelector("svg.mb-disclosure-chevron")?.getAttribute("aria-hidden")).toBe("true")
  expect(backup.closest("h3")?.className).toBe("mb-disclosure-header")
  expect(backup.getAttribute("aria-expanded")).toBe("true")
  expect(screen.getByText("Backs up every night.").className).toBe("mb-disclosure-content")

  relay.focus()
  await user.keyboard("{Enter}")
  expect(relay.getAttribute("aria-expanded")).toBe("true")
  expect(relay.hasAttribute("data-open")).toBe(true)
  expect(backup.getAttribute("aria-expanded")).toBe("false")
})

test("a single disclosure opens with Space", async () => {
  const user = userEvent.setup()
  const { container } = render(
    <Disclosure variant="grouped">
      <DisclosureButton>Advanced</DisclosureButton>
      <DisclosureContent>Use hardware acceleration</DisclosureContent>
    </Disclosure>
  )

  expect((container.firstElementChild as HTMLElement).dataset.variant).toBe("grouped")
  const button = screen.getByRole("button", { name: "Advanced" })
  expect(button.getAttribute("aria-expanded")).toBe("false")
  button.focus()
  await user.keyboard(" ")
  expect(button.getAttribute("aria-expanded")).toBe("true")
  expect(screen.getByText("Use hardware acceleration").className).toBe("mb-disclosure-content")
})

test('defaultOpen="regular" opens in regular width, closes in compact, and then follows the user', async () => {
  const { act } = await import("@testing-library/react")
  const original = window.matchMedia
  let wide = false
  const listeners = new Set<() => void>()
  window.matchMedia = ((query: string) => ({
    get matches() {
      return query.includes("min-width") ? wide : true
    },
    media: query,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  })) as unknown as typeof window.matchMedia

  try {
    const user = userEvent.setup()
    const { container } = render(
      <Disclosure defaultOpen="regular">
        <DisclosureButton>Legend</DisclosureButton>
        <DisclosureContent>Solar, grid and battery.</DisclosureContent>
      </Disclosure>
    )
    const root = container.firstElementChild as HTMLElement
    const button = screen.getByRole("button", { name: "Legend" })
    expect(root.dataset.defaultOpen).toBe("regular")
    expect(root.hasAttribute("data-resolved")).toBe(true)
    expect(root.hasAttribute("data-following")).toBe(true)
    expect(button.getAttribute("aria-expanded")).toBe("false")

    wide = true
    act(() => {
      for (const fn of listeners) fn()
    })
    expect(button.getAttribute("aria-expanded")).toBe("true")

    button.focus()
    await user.keyboard("{Enter}")
    expect(button.getAttribute("aria-expanded")).toBe("false")
    expect(root.hasAttribute("data-following")).toBe(false)

    wide = false
    act(() => {
      for (const fn of listeners) fn()
    })
    expect(button.getAttribute("aria-expanded")).toBe("false")
  } finally {
    window.matchMedia = original
  }
})

test('defaultOpen="regular" renders open on the server so the content is in the page', async () => {
  const { renderToString } = await import("react-dom/server")
  const html = renderToString(
    <Disclosure defaultOpen="regular">
      <DisclosureButton>Legend</DisclosureButton>
      <DisclosureContent>Solar, grid and battery.</DisclosureContent>
    </Disclosure>
  )
  expect(html).toContain('data-default-open="regular"')
  expect(html).not.toContain("data-resolved")
  expect(html).toContain("Solar, grid and battery.")
})
