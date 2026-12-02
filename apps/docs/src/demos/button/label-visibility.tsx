"use client"

import { Button } from "macbetter/button"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { DownloadIcon, ShareIcon, TrashIcon } from "lucide-react"
import { useState } from "react"

export default function Example() {
  const [width, setWidth] = useState("regular")

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
      <SegmentedControl
        size="sm"
        aria-label="Width"
        value={width}
        onValueChange={(value) => value && setWidth(value)}
      >
        <SegmentedControlItem value="regular">Regular</SegmentedControlItem>
        <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
      </SegmentedControl>
      <div data-size-class={width} style={{ display: "flex", gap: 10 }}>
        <Button labelVisibility="always">
          <DownloadIcon aria-hidden="true" />
          Download
        </Button>
        <Button labelVisibility="auto">
          <ShareIcon aria-hidden="true" />
          Share
        </Button>
        <Button labelVisibility="never" variant="plain" tone="destructive">
          <TrashIcon aria-hidden="true" />
          Delete
        </Button>
      </div>
    </div>
  )
}
