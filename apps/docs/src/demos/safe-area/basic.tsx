import { DeviceFrame } from "macbetter/device-frame"
import { SafeArea } from "macbetter/safe-area"

const days = [
  { day: "Today", high: "21°", low: "12°" },
  { day: "Tuesday", high: "19°", low: "11°" },
  { day: "Wednesday", high: "17°", low: "10°" },
  { day: "Thursday", high: "20°", low: "12°" },
]

export default function Example() {
  return (
    <DeviceFrame scale={0.7} role="group" aria-label="Forecast on iPhone">
      <SafeArea
        edges="all"
        min={16}
        style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--mb-bg-grouped)" }}
      >
        <h2 className="mb-text-large-title" style={{ margin: "8px 0 16px" }}>
          Forecast
        </h2>
        <ul
          style={{
            listStyle: "none",
            margin: 0,
            padding: "0 16px",
            borderRadius: "var(--mb-group-radius)",
            background: "var(--mb-bg-grouped-secondary)",
          }}
        >
          {days.map((row, index) => (
            <li
              key={row.day}
              className="mb-text-body"
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "12px 0",
                borderTop: index ? "0.5px solid var(--mb-separator)" : undefined,
              }}
            >
              <span>{row.day}</span>
              <span className="mb-label-secondary">
                {row.high} / {row.low}
              </span>
            </li>
          ))}
        </ul>
        <p className="mb-text-footnote mb-label-secondary" style={{ margin: "auto 0 0", textAlign: "center" }}>
          Updated 2 minutes ago
        </p>
      </SafeArea>
    </DeviceFrame>
  )
}
