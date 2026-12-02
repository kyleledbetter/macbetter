"use client"

import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { createInputController, Input, InputClear, InputGroup } from "@ui-sdk/react/input"
import * as React from "react"
import { cx, join } from "../lib/cx"
import { ClearGlyph, MagnifierGlyph } from "../lib/field-glyphs"

type SearchFieldProps = Omit<React.ComponentProps<typeof Input>, "size"> & {
  size?: "sm" | "md" | "lg"
  /** The clear button's name. */
  clearLabel?: string
  /**
   * Class for the field's box, which holds the glyph, the input and the clear button.
   * `className`, `style` and every other prop go to the input itself.
   */
  groupClassName?: string
  /** On iOS, a Cancel button beside the field while it's focused or has a query: it clears the query and ends the search. */
  cancelButton?: boolean
  /** The Cancel button's text. */
  cancelLabel?: string
  /** Runs when Cancel is pressed, after the query clears. */
  onCancel?: () => void
  /** A scope bar under the field, shown while searching: put a `SegmentedControl` of scopes here. */
  scopeBar?: React.ReactNode
}

/**
 * The Apple search field: a magnifier, a "Search" prompt and a clear button.
 * A rounded rectangle on macOS, a gray capsule on touch. Props go to the input.
 */
function SearchField({
  size = "md",
  clearLabel = "Clear search",
  placeholder = "Search",
  groupClassName,
  className,
  cancelButton = false,
  cancelLabel = "Cancel",
  onCancel,
  scopeBar,
  controller,
  ...props
}: SearchFieldProps) {
  const [own] = React.useState(createInputController)
  const input = controller ?? own
  const field = (
    <InputGroup data-size={size} className={join("mb-search-field", groupClassName)}>
      <MagnifierGlyph className="mb-search-field-glyph" />
      <Input
        type="search"
        placeholder={placeholder}
        enterKeyHint="search"
        className={cx("mb-search-field-input", className)}
        controller={input}
        {...props}
      />
      <InputClear aria-label={clearLabel} className="mb-search-field-clear">
        <ClearGlyph />
      </InputClear>
    </InputGroup>
  )
  if (!cancelButton && scopeBar == null) return field
  return (
    <SearchBar
      field={field}
      controller={input}
      cancelButton={cancelButton}
      cancelLabel={cancelLabel}
      onCancel={onCancel}
      scopeBar={scopeBar}
    />
  )
}

type InputController = ReturnType<typeof createInputController>

/** The field with UIKit's search-bar furniture: Cancel beside it, scopes under it, while a search is under way. */
function SearchBar({
  field,
  controller,
  cancelButton,
  cancelLabel,
  onCancel,
  scopeBar,
}: {
  field: React.ReactNode
  controller: InputController
  cancelButton: boolean
  cancelLabel: string
  onCancel?: () => void
  scopeBar?: React.ReactNode
}) {
  const [active, setActive] = React.useState(false)
  const pressing = React.useRef(false)
  const bar = React.useRef<HTMLDivElement>(null)

  // A search stays under way while focus moves within the bar, or a press there takes focus away
  // (iOS Safari doesn't focus a tapped button), and ends when focus leaves with no query.
  const onBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (pressing.current || bar.current?.contains(event.relatedTarget as Node | null)) return
    if (!controller.getValue()) setActive(false)
  }
  const onPointerDown = () => {
    pressing.current = true
    const release = () => {
      pressing.current = false
      window.removeEventListener("pointerup", release, true)
      window.removeEventListener("pointercancel", release, true)
    }
    window.addEventListener("pointerup", release, true)
    window.addEventListener("pointercancel", release, true)
  }
  const cancel = () => {
    controller.clear()
    ;(bar.current?.ownerDocument.activeElement as HTMLElement | null)?.blur()
    setActive(false)
    onCancel?.()
  }

  return (
    <div
      ref={bar}
      className="mb-search-bar"
      data-active={active ? "" : undefined}
      onFocus={() => setActive(true)}
      onBlur={onBlur}
      onPointerDownCapture={onPointerDown}
    >
      <div className="mb-search-bar-field">
        {field}
        {cancelButton ? (
          <ButtonPrimitive
            className="mb-search-bar-cancel"
            // Keeps focus in the field, so the button doesn't vanish under the press that hides the keyboard.
            onMouseDown={(event) => event.preventDefault()}
            onClick={cancel}
          >
            {cancelLabel}
          </ButtonPrimitive>
        ) : null}
      </div>
      {scopeBar == null ? null : <div className="mb-search-bar-scopes">{scopeBar}</div>}
    </div>
  )
}

export { SearchField }
export type { SearchFieldProps }
