"use client"

import { usePlatform } from "macbetter"
import { Button } from "macbetter/button"
import { useRef } from "react"

const names = { macos: "macOS", ipados: "iPadOS", ios: "iOS" }

export default function Example() {
  const ref = useRef<HTMLDivElement>(null)
  const platform = usePlatform(ref)
  return (
    <div ref={ref} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <p className="mb-text-body" style={{ margin: 0 }}>
        This preview renders as {names[platform]}.
      </p>
      <Button variant="filled">{platform === "macos" ? "Export…" : "Share"}</Button>
    </div>
  )
}
