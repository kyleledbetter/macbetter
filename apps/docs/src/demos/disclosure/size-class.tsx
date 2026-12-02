import { DeviceFrame } from "macbetter/device-frame"
import { Disclosure, DisclosureButton, DisclosureContent } from "macbetter/disclosure"
import { SafeArea } from "macbetter/safe-area"
import { SizeClassBoundary } from "macbetter/size-class-boundary"

const sources = [
  { name: "Solar", color: "var(--mb-yellow)", share: "62%" },
  { name: "Grid", color: "var(--mb-blue)", share: "23%" },
  { name: "Battery", color: "var(--mb-green)", share: "15%" },
]

function Energy() {
  return (
    <SafeArea edges="all" min={16} style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
      <h2 className="mb-text-large-title" style={{ margin: 0 }}>
        Energy
      </h2>
      <div role="img" aria-label="Today: 62% solar, 23% grid, 15% battery" style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden" }}>
        {sources.map((source) => (
          <span key={source.name} style={{ width: source.share, background: source.color }} />
        ))}
      </div>
      <Disclosure defaultOpen="regular">
        <DisclosureButton>Legend</DisclosureButton>
        <DisclosureContent>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
            {sources.map((source) => (
              <li key={source.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  aria-hidden="true"
                  style={{ width: 10, height: 10, borderRadius: "50%", background: source.color, flex: "none" }}
                />
                <span style={{ flex: 1 }}>{source.name}</span>
                <span className="mb-label-secondary">{source.share}</span>
              </li>
            ))}
          </ul>
        </DisclosureContent>
      </Disclosure>
    </SafeArea>
  )
}

export default function Example() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <DeviceFrame device="ipad" scale={0.42} role="group" aria-label="Energy on iPad">
        <SizeClassBoundary axis="both" style={{ flex: 1 }}>
          <Energy />
        </SizeClassBoundary>
      </DeviceFrame>
      <DeviceFrame scale={0.42} role="group" aria-label="Energy on iPhone">
        <SizeClassBoundary axis="both" style={{ flex: 1 }}>
          <Energy />
        </SizeClassBoundary>
      </DeviceFrame>
    </div>
  )
}
