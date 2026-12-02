import * as React from "react"

/**
 * Wraps bare text children in a span so the text can truncate with an ellipsis
 * inside a flex row (text directly in a flex container can't). Elements, and a
 * render function, pass through unchanged.
 */
function wrapText<S>(
  children: React.ReactNode | ((state: S) => React.ReactNode),
  className: string
): React.ReactNode | ((state: S) => React.ReactNode) {
  if (typeof children === "function") return (state: S) => wrapText<S>(children(state), className) as React.ReactNode
  return React.Children.map(children, (child) =>
    typeof child === "string" || typeof child === "number" ? <span className={className}>{child}</span> : child
  )
}

export { wrapText }
