"use client"

import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { Button } from "macbetter/button"
import { Toggle } from "macbetter/toggle"
import {
  type Platform,
  PlatformProvider,
  SizeClassProvider,
  useSizeClassBoundary,
  useSizeClassState,
} from "macbetter"
import { CodeIcon, ContrastIcon } from "lucide-react"
import { usePreference } from "@ui-sdk/react/preferences"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { theme } from "@/lib/preferences"
import { useStageScreen } from "@/components/use-stage-screen"
import { StageImageMenu } from "@/components/preview-image"

type StageProps = {
  children: React.ReactNode
  /** The platforms this demo makes sense on. The first is shown. */
  platforms?: Platform[]
  /** Floats the demo over a wallpaper, for materials and glass. */
  wallpaper?: boolean
  /** Lays the demo out edge to edge instead of centered. */
  fill?: boolean
  /** No longer sizes anything: every preview is the same height, and taller content scrolls inside it. */
  height?: number
  /** Hides the platform picker, for demos that look the same everywhere. */
  bare?: boolean
  /** The demo's source, shown under the preview when the reader turns it on. */
  code?: React.ReactNode
}

const labels: Record<Platform, string> = { macos: "macOS", ipados: "iPadOS", ios: "iOS" }
/** The widest the preview gets: an iPhone and an iPad in portrait. */
const widths: Record<Platform, number | undefined> = { macos: undefined, ipados: 820, ios: 390 }

function Stage({
  children,
  platforms = ["macos", "ipados", "ios"],
  wallpaper,
  fill,
  bare,
  code,
}: StageProps) {
  const [platform, setPlatform] = useState<Platform>(platforms[0] ?? "macos")
  useEffect(() => {
    const page = document.documentElement.dataset.platform as Platform | undefined
    // On a touch device, start on its own platform; a Mac keeps the demo's first choice.
    if (page && page !== "macos" && platforms.includes(page)) setPlatform(page)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [scheme, setScheme] = useState<"light" | "dark" | null>(null)
  const { value: themeName } = usePreference(theme)
  const [showCode, setShowCode] = useState(false)

  const width = widths[platform]
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  useStageScreen(stageRef, canvasRef)

  // The iPhone column is a size-class boundary, so components that follow the size class turn
  // compact in it. The iPad column (a full-screen iPad is regular) and the Mac preview keep the
  // page's: their padding would otherwise put a desktop's iPad column just under the line.
  // It sets data-size-class and the context but isn't a CSS container, so a demo can still
  // show a regular region inside the column with its own data-size-class.
  const bounded = platform === "ios"
  const screenRef = useRef<HTMLDivElement>(null)
  const noScreenRef = useRef<HTMLDivElement>(null)
  const device = useSizeClassBoundary(bounded ? screenRef : noScreenRef)
  const page = useSizeClassState()
  useLayoutEffect(() => {
    if (bounded) return
    screenRef.current?.removeAttribute("data-size-class")
    screenRef.current?.removeAttribute("data-vertical-size-class")
  }, [bounded])

  return (
    <>
    <div ref={stageRef} className="docs-stage not-prose" data-wallpaper={wallpaper ? "" : undefined}>
      <div data-platform="macos" className="docs-stage-bar">
        {bare ? (
          <span />
        ) : platforms.length > 1 ? (
          <SegmentedControl
            size="sm"
            aria-label="Platform"
            value={platform}
            onValueChange={(value) => value && setPlatform(value as Platform)}
          >
            {platforms.map((name) => (
              <SegmentedControlItem key={name} value={name}>
                {labels[name]}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        ) : (
          <span className="docs-stage-only">{labels[platform]} only</span>
        )}
        <div className="flex items-center gap-0.5">
          {width ? (
            <span className="docs-stage-size" aria-hidden="true">
              {width} pt
            </span>
          ) : null}
          <StageImageMenu platform={platform} />
          <Button
            variant="plain"
            tone="neutral"
            size="sm"
            shape="circle"
            aria-label="Flip the preview between light and dark"
            onClick={(event) => {
              const current =
                scheme ??
                (getComputedStyle(event.currentTarget).colorScheme.includes("dark") ? "dark" : "light")
              setScheme(current === "dark" ? "light" : "dark")
            }}
          >
            <ContrastIcon aria-hidden="true" />
          </Button>
          {code ? (
            <Toggle
              variant="plain"
              tone="accent"
              size="sm"
              aria-label="Show the code"
              pressed={showCode}
              onPressedChange={setShowCode}
            >
              <CodeIcon aria-hidden="true" />
            </Toggle>
          ) : null}
        </div>
      </div>
      <div
        data-scheme={scheme ?? undefined}
        // A forced scheme restates the theme, so every token is resolved again in that scheme.
        data-theme={scheme ? themeName : undefined}
        className={`docs-stage-canvas ${wallpaper ? "docs-wallpaper" : ""}`}
        ref={canvasRef}
      >
        <div className="docs-stage-content">
          {wallpaper ? null : <div aria-hidden="true" className="docs-grid absolute inset-0" />}
          <div
            ref={screenRef}
            data-platform={platform}
            data-macbetter=""
            data-device={width ? "" : undefined}
            data-fill={fill ? "" : undefined}
            className="docs-stage-screen"
            style={{ maxWidth: width, color: "var(--mb-label)" }}
          >
            <PlatformProvider platform={platform}>
              <SizeClassProvider value={bounded ? device : page}>{children}</SizeClassProvider>
            </PlatformProvider>
          </div>
        </div>
      </div>
    </div>
    {showCode ? code : null}
    </>
  )
}

export { Stage }
export type { StageProps }
