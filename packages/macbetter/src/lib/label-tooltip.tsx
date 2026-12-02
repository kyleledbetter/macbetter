"use client"

import * as React from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip"

type LabelTooltipProps = {
  /** The control, rendered through the tooltip's trigger. */
  children: React.ReactElement<Record<string, unknown>>
  label: React.ReactNode
}

/**
 * Shows a control's label as a help tag while the stylesheet hides it, so an icon that lost its
 * words still says what it is. The tooltip names the control with the same text the label did.
 */
function LabelTooltip({ children, label }: LabelTooltipProps) {
  const trigger = React.useRef<HTMLButtonElement>(null)
  return (
    <Tooltip
      type="label"
      onOpenChange={(open, details) => {
        const text = trigger.current?.querySelector<HTMLElement>(":scope > [data-label]")
        if (open && text && text.getBoundingClientRect().width > 1) details.cancel()
      }}
    >
      <TooltipTrigger ref={trigger} render={children} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export { LabelTooltip }
