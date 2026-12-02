"use client"

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible"
import * as React from "react"
import { cx } from "../lib/cx"
import { useSizeClassState } from "../lib/size-class-hooks"

type DisclosureVariant = "grouped" | "plain"

function Chevron() {
  return (
    <svg className="mb-disclosure-chevron" viewBox="0 0 8 14" aria-hidden="true">
      <path d="M1.5 1.5 6.5 7l-5 5.5" />
    </svg>
  )
}

type DisclosureGroupProps = React.ComponentProps<typeof Accordion> & {
  /** `grouped` draws the rows in an inset grouped box, like a Settings list; `plain` draws bare rows. */
  variant?: DisclosureVariant
}

/** Several disclosures in a group: by default one opens at a time; `multiple` lets several open. */
function DisclosureGroup({ variant = "grouped", className, ...props }: DisclosureGroupProps) {
  return <Accordion data-variant={variant} className={cx("mb-disclosure-group", className)} {...props} />
}

function DisclosureItem({ className, ...props }: React.ComponentProps<typeof AccordionItem>) {
  return <AccordionItem className={cx("mb-disclosure-item", className)} {...props} />
}

/** The heading around a trigger. It renders an `h3`; pick the level that fits with `render`. */
function DisclosureHeader({ className, ...props }: React.ComponentProps<typeof AccordionHeader>) {
  return <AccordionHeader className={cx("mb-disclosure-header", className)} {...props} />
}

function DisclosureTrigger({ className, children, ...props }: Omit<React.ComponentProps<typeof AccordionTrigger>, "children"> & { children?: React.ReactNode }) {
  return (
    <AccordionTrigger className={cx("mb-disclosure-trigger", className)} {...props}>
      <Chevron />
      <span className="mb-disclosure-label">{children}</span>
    </AccordionTrigger>
  )
}

function DisclosurePanel({ className, children, ...props }: Omit<React.ComponentProps<typeof AccordionPanel>, "children"> & { children?: React.ReactNode }) {
  return (
    <AccordionPanel className={cx("mb-disclosure-panel", className)} {...props}>
      <div className="mb-disclosure-content">{children}</div>
    </AccordionPanel>
  )
}

type DisclosureProps = Omit<React.ComponentProps<typeof Collapsible>, "defaultOpen"> & {
  variant?: DisclosureVariant
  /**
   * Whether it starts open. `"regular"` opens it in regular width and closes it in compact width,
   * following the size class until someone opens or closes it.
   */
  defaultOpen?: boolean | "regular"
}

/** One disclosure on its own, like "Advanced" under a form. */
function Disclosure({ variant = "plain", className, defaultOpen, ...props }: DisclosureProps) {
  if (defaultOpen === "regular" && props.open === undefined) {
    return <AdaptiveDisclosure variant={variant} className={className} {...props} />
  }
  return (
    <Collapsible
      data-variant={variant}
      className={cx("mb-disclosure", className)}
      defaultOpen={defaultOpen === "regular" ? undefined : defaultOpen}
      {...props}
    />
  )
}

/**
 * Open in regular width, closed in compact. The server renders it open so the content is in the
 * page; CSS hides it in compact width until the size class is measured, and nothing animates
 * while it follows the size class.
 */
function AdaptiveDisclosure({ variant, className, onOpenChange, ...props }: Omit<DisclosureProps, "defaultOpen">) {
  const { sizeClass, resolved } = useSizeClassState()
  const [chosen, setChosen] = React.useState<boolean | null>(null)
  const open = chosen ?? (resolved ? sizeClass.horizontal === "regular" : true)
  return (
    <Collapsible
      {...props}
      data-variant={variant}
      data-default-open="regular"
      data-resolved={resolved ? "" : undefined}
      data-following={chosen === null ? "" : undefined}
      className={cx("mb-disclosure", className)}
      open={open}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details)
        if (!details.canceled) setChosen(next)
      }}
    />
  )
}

function DisclosureButton({ className, children, ...props }: Omit<React.ComponentProps<typeof CollapsibleTrigger>, "children"> & { children?: React.ReactNode }) {
  return (
    <CollapsibleTrigger className={cx("mb-disclosure-trigger", className)} {...props}>
      <Chevron />
      <span className="mb-disclosure-label">{children}</span>
    </CollapsibleTrigger>
  )
}

function DisclosureContent({ className, children, ...props }: Omit<React.ComponentProps<typeof CollapsiblePanel>, "children"> & { children?: React.ReactNode }) {
  return (
    <CollapsiblePanel className={cx("mb-disclosure-panel", className)} {...props}>
      <div className="mb-disclosure-content">{children}</div>
    </CollapsiblePanel>
  )
}

export {
  Disclosure,
  DisclosureButton,
  DisclosureContent,
  DisclosureGroup,
  DisclosureHeader,
  DisclosureItem,
  DisclosurePanel,
  DisclosureTrigger,
}
export type { DisclosureGroupProps, DisclosureProps, DisclosureVariant }
