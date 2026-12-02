"use client"

import { Slider } from "macbetter/slider"
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSearchField,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarTitle,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "macbetter/toolbar"
import { Window, WindowBody, WindowTitlebar, WindowTrafficLights } from "macbetter/window"
import {
  ImageIcon,
  LayoutGridIcon,
  ListChecksIcon,
  ListIcon,
  LockIcon,
  PanelLeftIcon,
  PrinterIcon,
  ShareIcon,
  SquarePenIcon,
  TableIcon,
} from "lucide-react"
import { useState } from "react"

export default function Example() {
  const [width, setWidth] = useState(900)
  const [last, setLast] = useState("Nothing yet")

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", maxWidth: 360 }}>
        <span className="mb-text-subheadline mb-label-secondary" style={{ flex: "none" }}>
          Window width
        </span>
        <Slider value={width} onValueChange={(value) => setWidth(value as number)} min={300} max={900} thumbLabel="Window width" />
      </div>
      <Window aria-label="Notes" style={{ width, maxWidth: "100%" }}>
        <WindowTitlebar>
          <WindowTrafficLights />
          <Toolbar aria-label="Note">
            <ToolbarToggle aria-label="Show Sidebar" defaultPressed>
              <PanelLeftIcon aria-hidden="true" />
            </ToolbarToggle>
            <ToolbarTitle subtitle="Edited 2 minutes ago">Launch checklist</ToolbarTitle>
            <ToolbarSpacer />
            <ToolbarToggleGroup aria-label="View" defaultValue={["list"]} deselectable={false} overflow="auto">
              <ToolbarToggle value="list" aria-label="List">
                <ListIcon aria-hidden="true" />
              </ToolbarToggle>
              <ToolbarToggle value="gallery" aria-label="Gallery">
                <LayoutGridIcon aria-hidden="true" />
              </ToolbarToggle>
            </ToolbarToggleGroup>
            <ToolbarGroup aria-label="Insert" overflow="auto" priority={1}>
              <ToolbarButton aria-label="Checklist" onClick={() => setLast("Checklist")}>
                <ListChecksIcon aria-hidden="true" />
              </ToolbarButton>
              <ToolbarButton aria-label="Table" onClick={() => setLast("Table")}>
                <TableIcon aria-hidden="true" />
              </ToolbarButton>
              <ToolbarButton aria-label="Attach Photo" onClick={() => setLast("Attach Photo")}>
                <ImageIcon aria-hidden="true" />
              </ToolbarButton>
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarButton overflow="auto" priority={2} labelVisibility="auto" onClick={() => setLast("Share")}>
              <ShareIcon aria-hidden="true" />
              Share
            </ToolbarButton>
            <ToolbarButton overflow="auto" priority={2} labelVisibility="auto" onClick={() => setLast("Lock Note")}>
              <LockIcon aria-hidden="true" />
              Lock
            </ToolbarButton>
            <ToolbarButton overflow="always" onClick={() => setLast("Print")}>
              <PrinterIcon aria-hidden="true" />
              Print…
            </ToolbarButton>
            <ToolbarButton aria-label="New Note" onClick={() => setLast("New Note")}>
              <SquarePenIcon aria-hidden="true" />
            </ToolbarButton>
            <ToolbarSearchField aria-label="Search notes" />
          </Toolbar>
        </WindowTitlebar>
        <WindowBody style={{ padding: "20px 28px", height: 150 }}>
          <div className="mb-text-title-2">Launch checklist</div>
          <p className="mb-text-body mb-label-secondary" style={{ margin: "8px 0 0" }}>
            Narrow the window. Labels go first, then View, Insert, Lock and Share move into the menu at
            the trailing end. Last action: <span data-testid="last-action">{last}</span>
          </p>
        </WindowBody>
      </Window>
    </div>
  )
}
