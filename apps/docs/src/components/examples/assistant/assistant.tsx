"use client"

import { ExampleShell, useStage } from "../shell"
import { MacAssistant } from "./mac"
import { PadApp } from "./pad"
import { PhoneApp } from "./phone"
import "./assistant.css"

function AssistantApp() {
  const { platform } = useStage()
  if (platform === "ios") return <PhoneApp />
  if (platform === "ipados") return <PadApp />
  return <MacAssistant />
}

function AssistantExample() {
  return (
    <ExampleShell title="AI Assistant" platforms={["macos", "ipados", "ios"]}>
      <AssistantApp />
    </ExampleShell>
  )
}

export { AssistantApp, AssistantExample }
