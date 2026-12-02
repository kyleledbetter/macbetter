"use client"

import { PlatformProvider } from "macbetter/platform"
import { Slider } from "macbetter/slider"
import * as React from "react"
import { ExampleShell, MacFrame, Pad, Phone, useStage } from "../shell"
import { App } from "./app"

/** A Mac window you can narrow, to watch the same app go from sidebar, list and inspector to one pushed column. */
function ResizableMac() {
  const { width: stage, preview } = useStage()
  const room = Math.min(stage, 1320)
  const [chosen, setChosen] = React.useState<number | null>(null)
  const width = Math.min(chosen ?? room, room)
  return (
    <MacFrame>
      <div className="ex-rem-stage">
        {preview ? null : (
          <div className="ex-rem-width mb-glass" data-shape="capsule">
            <span aria-hidden="true">Window width</span>
            <Slider
              thumbLabel="Window width"
              min={360}
              max={room}
              step={10}
              value={width}
              onValueChange={(value) => setChosen(value as number)}
            />
            <output>
              {width} pt · {width < 744 ? "compact" : "regular"}
            </output>
          </div>
        )}
        <div className="ex-rem-window" style={{ width }}>
          <App />
        </div>
      </div>
    </MacFrame>
  )
}

function RemindersApp() {
  const { platform } = useStage()
  if (platform === "ios") {
    return (
      <Phone label="Reminders on iPhone">
        <App />
      </Phone>
    )
  }
  if (platform === "ipados") {
    return (
      <Pad label="Reminders on iPad">
        <App />
      </Pad>
    )
  }
  return (
    <PlatformProvider platform="macos">
      <ResizableMac />
    </PlatformProvider>
  )
}

function RemindersExample() {
  return (
    <ExampleShell title="Reminders" platforms={["macos", "ipados", "ios"]}>
      <RemindersApp />
    </ExampleShell>
  )
}

export { RemindersApp, RemindersExample }
