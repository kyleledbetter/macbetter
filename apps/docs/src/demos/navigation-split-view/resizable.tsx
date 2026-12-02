"use client"

import { Slider } from "macbetter/slider"
import { useEffect, useRef, useState } from "react"
import { MailApp } from "./mail"

export default function Example() {
  const frame = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(1200)
  const [width, setWidth] = useState(1200)

  // The slider goes up to the space the page gives the preview.
  useEffect(() => {
    const element = frame.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setRoom(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const shown = Math.min(width, room)

  return (
    <div ref={frame} style={{ display: "grid", gap: 16, width: "100%", justifyItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, width: "min(100%, 360px)" }}>
        <span className="mb-text-callout" aria-hidden="true" style={{ flex: "none" }}>
          Width
        </span>
        <Slider
          thumbLabel="Preview width"
          min={320}
          max={Math.max(room, 320)}
          step={10}
          value={shown}
          onValueChange={(value) => setWidth(value as number)}
          style={{ flex: 1 }}
        />
        <span className="mb-text-callout mb-label-secondary" style={{ width: 56, textAlign: "end", fontVariantNumeric: "tabular-nums" }}>
          {shown}px
        </span>
      </div>
      <div style={{ width: shown, height: 460, overflow: "hidden", borderRadius: 12, boxShadow: "0 0 0 0.5px var(--mb-separator)" }}>
        <MailApp />
      </div>
    </div>
  )
}
