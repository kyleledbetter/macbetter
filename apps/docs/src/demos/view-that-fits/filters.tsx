import { Button } from "macbetter/button"
import { Toggle } from "macbetter/toggle"
import { ViewThatFits } from "macbetter/view-that-fits"
import { ListFilterIcon } from "lucide-react"

const filters = ["Unread", "Flagged", "Attachments", "From VIPs"]

export default function Example() {
  return (
    <div
      role="group"
      aria-label="Inbox filters, drag the corner to resize"
      style={{
        display: "flex",
        width: "100%",
        maxWidth: 640,
        minWidth: 160,
        padding: "8px 12px",
        resize: "horizontal",
        overflow: "auto",
        border: "1px solid var(--mb-separator)",
        borderRadius: "var(--mb-radius-lg)",
      }}
    >
      <ViewThatFits>
        <div role="group" aria-label="Filters" style={{ display: "flex", gap: 6 }}>
          {filters.map((filter) => (
            <Toggle key={filter} variant="bezeled" size="sm">
              {filter}
            </Toggle>
          ))}
        </div>
        <Button size="sm" aria-label="Filters">
          <ListFilterIcon aria-hidden="true" />
        </Button>
      </ViewThatFits>
    </div>
  )
}
