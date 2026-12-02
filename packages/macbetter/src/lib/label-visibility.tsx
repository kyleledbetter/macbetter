import * as React from "react"

type LabelVisibility = "always" | "auto" | "never"

declare const process: { env: { NODE_ENV?: string } } | undefined

const dev = typeof process !== "undefined" && process.env.NODE_ENV !== "production"

/** Marks a node as a button's label when it isn't plain text, like a label with a <kbd> in it. */
function ButtonLabel({ children }: { children?: React.ReactNode }) {
  return <>{children}</>
}

type SplitLabel = {
  /** The children with the label gathered into one span, where its first piece stood. */
  children: React.ReactNode
  label: React.ReactNode
  hasIcon: boolean
  hasLabel: boolean
}

/**
 * Splits a button's children into its label (text, or a ButtonLabel) and everything else, which
 * is taken to be the icon. The label lands in a span the stylesheet can hide.
 */
function splitLabel(children: unknown, className: string): SplitLabel | null {
  // A function of the part's state can't be split; it renders as given.
  if (typeof children === "function") return null
  const nodes = React.Children.toArray(children as React.ReactNode)
  const label: React.ReactNode[] = []
  let at = -1
  let hasIcon = false
  nodes.forEach((node, index) => {
    const isText = typeof node === "string" || typeof node === "number"
    const isLabel = React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === ButtonLabel
    if (isText || isLabel) {
      if (at < 0) at = index
      label.push(isLabel ? node.props.children : node)
    } else if (React.isValidElement(node)) {
      hasIcon = true
    }
  })
  if (at < 0) return { children: nodes, label: null, hasIcon, hasLabel: false }
  const span = (
    <span key="mb-label" className={className} data-label="">
      {label}
    </span>
  )
  const out: React.ReactNode[] = []
  nodes.forEach((node, index) => {
    if (index === at) out.push(span)
    else if (!(typeof node === "string" || typeof node === "number" || (React.isValidElement(node) && node.type === ButtonLabel))) {
      out.push(node)
    }
  })
  return { children: out, label, hasIcon, hasLabel: true }
}

/** The plain text of a node, for a menu item's typeahead or a tooltip. */
function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ""
}

function warnTextOnly(component: string) {
  if (dev) {
    console.warn(
      `macbetter: ${component} has labelVisibility set but no icon, so its label always shows. Add an icon, or leave labelVisibility out.`
    )
  }
}

export { ButtonLabel, dev, splitLabel, textOf, warnTextOnly }
export type { LabelVisibility }
