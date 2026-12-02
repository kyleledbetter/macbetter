"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { SafeArea } from "macbetter/safe-area"
import { SizeClassBoundary, useSizeClass } from "macbetter/size-class-boundary"

const messages = [
  { from: "Amara Okafor", subject: "Venue shortlist for the offsite" },
  { from: "Lucas Moreau", subject: "Q3 metrics, first draft" },
  { from: "Priya Natarajan", subject: "Onboarding flow review notes" },
  { from: "Tomás Herrera", subject: "Invoice for March" },
]

function Inbox() {
  const { horizontal, vertical } = useSizeClass()
  const compact = horizontal === "compact"
  return (
    <SafeArea edges="all" min={16} style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
      <h2 className="mb-text-large-title" style={{ margin: 0 }}>
        Inbox
      </h2>
      <p className="mb-text-footnote mb-label-secondary" style={{ margin: 0 }}>
        Horizontal: {horizontal}. Vertical: {vertical}.
      </p>
      <div style={{ display: "flex", gap: 24, minHeight: 0 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, flex: compact ? 1 : "0 0 320px" }}>
          {messages.map((message) => (
            <li key={message.subject} style={{ padding: "10px 0", borderBottom: "0.5px solid var(--mb-separator)" }}>
              <div className="mb-text-headline">{message.from}</div>
              <div className="mb-text-subheadline mb-label-secondary">{message.subject}</div>
            </li>
          ))}
        </ul>
        {compact ? null : (
          <article style={{ flex: 1 }}>
            <h3 className="mb-text-title-2" style={{ margin: "8px 0" }}>
              Venue shortlist for the offsite
            </h3>
            <p className="mb-text-body mb-label-secondary">
              Three venues are free in the second week of March. The one by the river has room for everyone.
            </p>
          </article>
        )}
      </div>
    </SafeArea>
  )
}

export default function Example() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <DeviceFrame device="ipad" scale={0.42} role="group" aria-label="Inbox on iPad">
        <SizeClassBoundary axis="both" style={{ flex: 1 }}>
          <Inbox />
        </SizeClassBoundary>
      </DeviceFrame>
      <DeviceFrame scale={0.42} role="group" aria-label="Inbox on iPhone">
        <SizeClassBoundary axis="both" style={{ flex: 1 }}>
          <Inbox />
        </SizeClassBoundary>
      </DeviceFrame>
    </div>
  )
}
