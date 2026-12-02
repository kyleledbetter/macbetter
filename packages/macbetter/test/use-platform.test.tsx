import { act, render, screen } from "@testing-library/react"
import * as React from "react"
import { renderToString } from "react-dom/server"
import { afterEach, expect, test } from "vitest"
import { PlatformProvider, usePlatform } from "../src/lib/platform"

afterEach(() => document.documentElement.removeAttribute("data-platform"))

function Probe({ label = "platform" }: { label?: string }) {
  return <output aria-label={label}>{usePlatform()}</output>
}

function RefProbe() {
  const ref = React.useRef<HTMLOutputElement>(null)
  const platform = usePlatform(ref)
  return (
    <output ref={ref} aria-label="nested">
      {platform}
    </output>
  )
}

test("follows the platform on <html> as it changes", async () => {
  document.documentElement.setAttribute("data-platform", "ipados")
  render(<Probe />)
  expect(screen.getByLabelText("platform").textContent).toBe("ipados")
  await act(async () => document.documentElement.setAttribute("data-platform", "ios"))
  expect(screen.getByLabelText("platform").textContent).toBe("ios")
})

test("finds a nested platform from a ref or a provider", async () => {
  document.documentElement.setAttribute("data-platform", "macos")
  const { container } = render(
    <>
      <Probe label="page" />
      <div data-platform="ios">
        <RefProbe />
      </div>
      <PlatformProvider platform="ipados">
        <Probe label="provided" />
      </PlatformProvider>
    </>
  )
  expect(screen.getByLabelText("page").textContent).toBe("macos")
  expect(screen.getByLabelText("nested").textContent).toBe("ios")
  expect(screen.getByLabelText("provided").textContent).toBe("ipados")

  await act(async () => container.querySelector("[data-platform]")?.setAttribute("data-platform", "ipados"))
  expect(screen.getByLabelText("nested").textContent).toBe("ipados")
})

test("is macOS on the server unless a provider says otherwise", () => {
  expect(renderToString(<Probe />)).toContain("macos")
  expect(
    renderToString(
      <PlatformProvider platform="ios">
        <Probe />
      </PlatformProvider>
    )
  ).toContain("ios")
})
