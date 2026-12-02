import { Button } from "macbetter/button"
import { ViewThatFits } from "macbetter/view-that-fits"
import { PencilIcon, ShareIcon } from "lucide-react"

export default function Example() {
  return (
    <div
      role="group"
      aria-label="Album toolbar, drag the corner to resize"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
        maxWidth: 640,
        minWidth: 200,
        padding: "8px 12px",
        resize: "horizontal",
        overflow: "auto",
        border: "1px solid var(--mb-separator)",
        borderRadius: "var(--mb-radius-lg)",
      }}
    >
      <h3 className="mb-text-headline" style={{ margin: 0, whiteSpace: "nowrap" }}>
        Summer in Lisbon
      </h3>
      <ViewThatFits align="end">
        <div style={{ display: "flex", gap: 8 }}>
          <Button>
            <PencilIcon aria-hidden="true" />
            Edit Album
          </Button>
          <Button variant="filled">
            <ShareIcon aria-hidden="true" />
            Share Album
          </Button>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button aria-label="Edit Album">
            <PencilIcon aria-hidden="true" />
          </Button>
          <Button variant="filled" aria-label="Share Album">
            <ShareIcon aria-hidden="true" />
          </Button>
        </div>
      </ViewThatFits>
    </div>
  )
}
