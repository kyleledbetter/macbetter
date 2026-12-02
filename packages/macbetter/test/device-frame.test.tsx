import { render } from "@testing-library/react"
import { expect, test } from "vitest"
import { DeviceFrame } from "../src/components/device-frame"

test("an iPhone nests the iOS platform and hides its hardware from assistive technology", () => {
  const { container } = render(
    <DeviceFrame time="10:24" scale={0.5}>
      <main>Inbox</main>
    </DeviceFrame>
  )

  const frame = container.querySelector(".mb-device-frame") as HTMLElement
  expect(frame.dataset.device).toBe("iphone")
  expect(frame.style.getPropertyValue("--mb-device-scale")).toBe("0.5")
  const screen = frame.querySelector(".mb-device-frame-screen") as HTMLElement
  expect(screen.dataset.platform).toBe("ios")
  expect(screen.querySelector("main")?.textContent).toBe("Inbox")
  expect(frame.querySelector(".mb-device-frame-status-bar")?.getAttribute("aria-hidden")).toBe("true")
  expect(frame.querySelector(".mb-device-frame-time")?.textContent).toBe("10:24")
  expect(frame.querySelector(".mb-device-frame-island")).not.toBeNull()
  expect(frame.querySelector(".mb-device-frame-home-indicator")).not.toBeNull()
})

test("an iPad nests iPadOS, shows the date and has no island", () => {
  const { container } = render(<DeviceFrame device="ipad" date="Tue Mar 3" homeIndicator={false} />)
  const frame = container.querySelector(".mb-device-frame") as HTMLElement
  expect(frame.dataset.orientation).toBe("landscape")
  expect((frame.querySelector(".mb-device-frame-screen") as HTMLElement).dataset.platform).toBe("ipados")
  expect(frame.querySelector(".mb-device-frame-date")?.textContent).toBe("Tue Mar 3")
  expect(frame.querySelector(".mb-device-frame-island")).toBeNull()
  expect(frame.querySelector(".mb-device-frame-home-indicator")).toBeNull()
})

test("merges the caller's class and style with the scale", () => {
  const { container } = render(<DeviceFrame className="preview" scale={0.8} style={{ margin: 4 }} aria-label="Mail on iPhone" role="group" />)
  const frame = container.querySelector(".mb-device-frame") as HTMLElement
  expect(frame.className).toBe("mb-device-frame preview")
  expect(frame.style.margin).toBe("4px")
  expect(frame.style.getPropertyValue("--mb-device-scale")).toBe("0.8")
  expect(frame.getAttribute("aria-label")).toBe("Mail on iPhone")
})

test("tells what's inside the frame its platform and makes the screen a size-class boundary", async () => {
  const { usePlatform } = await import("../src/lib/use-platform")
  const { useSizeClassState } = await import("../src/lib/size-class-hooks")
  function Probe() {
    const platform = usePlatform()
    const { sizeClass, resolved } = useSizeClassState()
    return <output data-platform-read={platform} data-resolved={String(resolved)} data-horizontal={sizeClass.horizontal} />
  }
  const { container } = render(
    <>
      <DeviceFrame>
        <Probe />
      </DeviceFrame>
      <DeviceFrame device="ipad">
        <Probe />
      </DeviceFrame>
    </>
  )
  const [phone, pad] = Array.from(container.querySelectorAll("output"))
  expect(phone.dataset.platformRead).toBe("ios")
  expect(pad.dataset.platformRead).toBe("ipados")
  // jsdom has no layout, so the screen measures 0 × 0: compact, and measured.
  expect(phone.dataset.resolved).toBe("true")
  expect(phone.dataset.horizontal).toBe("compact")
  const screen = container.querySelector(".mb-device-frame-screen") as HTMLElement
  expect(screen.dataset.sizeClass).toBe("compact")
  expect(screen.dataset.verticalSizeClass).toBe("compact")
})
