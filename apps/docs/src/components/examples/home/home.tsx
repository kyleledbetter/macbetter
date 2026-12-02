"use client"

import { ExampleShell, useStage } from "../shell"
import { MacHome } from "./mac"
import { PadApp } from "./pad"
import { PhoneApp } from "./phone"
import "./home.css"

function HomeApp() {
  const { platform } = useStage()
  if (platform === "ios") return <PhoneApp />
  if (platform === "ipados") return <PadApp />
  return <MacHome />
}

function HomeExample() {
  return (
    <ExampleShell title="Home" platforms={["macos", "ipados", "ios"]}>
      <HomeApp />
    </ExampleShell>
  )
}

export { HomeApp, HomeExample }
