"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { Toolbar, ToolbarButton, ToolbarSpacer, ToolbarToggle } from "macbetter/toolbar"
import { ArchiveIcon, FlagIcon, FolderInputIcon, MailIcon, ReplyIcon, SquarePenIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"

export default function Example() {
  const [last, setLast] = useState("Nothing yet")

  return (
    <DeviceFrame scale={0.78} role="group" aria-label="Mail on iPhone">
      <div style={{ position: "relative", overflow: "hidden" }}>
        <div style={{ height: "100%", overflowY: "auto", padding: "64px 20px 110px" }}>
          <div className="mb-text-subheadline mb-label-secondary">Inès Moreau · 9:12</div>
          <div className="mb-text-title-2" style={{ margin: "6px 0 14px" }}>
            Brand review moved to Thursday
          </div>
          <p className="mb-text-body" style={{ margin: 0 }}>
            The room was double-booked, so the review is now Thursday at 10. Bring the updated color studies and the two
            packaging options.
          </p>
          <p className="mb-text-footnote mb-label-secondary" style={{ marginTop: 16 }}>
            Last action: <span data-testid="last-action">{last}</span>
          </p>
        </div>
        <Toolbar aria-label="Message" variant="floating" style={{ position: "absolute", insetInline: 16, bottom: 24 }}>
          <ToolbarButton aria-label="Delete" onClick={() => setLast("Delete")}>
            <Trash2Icon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarSpacer />
          <ToolbarButton aria-label="Archive" overflow="auto" priority={1} onClick={() => setLast("Archive")}>
            <ArchiveIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton aria-label="Move to Folder" overflow="auto" onClick={() => setLast("Move to Folder")}>
            <FolderInputIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarToggle aria-label="Flag" overflow="auto">
            <FlagIcon aria-hidden="true" />
          </ToolbarToggle>
          <ToolbarButton aria-label="Mark as Unread" overflow="always" onClick={() => setLast("Mark as Unread")}>
            <MailIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarSpacer />
          <ToolbarButton aria-label="Reply" onClick={() => setLast("Reply")}>
            <ReplyIcon aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton aria-label="New Message" onClick={() => setLast("New Message")}>
            <SquarePenIcon aria-hidden="true" />
          </ToolbarButton>
        </Toolbar>
      </div>
    </DeviceFrame>
  )
}
