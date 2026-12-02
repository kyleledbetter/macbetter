"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { MailApp } from "./mail"

export default function Example() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <DeviceFrame device="ipad" orientation="landscape" scale={0.4} role="group" aria-label="Mail on iPad">
        <MailApp />
      </DeviceFrame>
      <DeviceFrame scale={0.5} role="group" aria-label="Mail on iPhone">
        <MailApp />
      </DeviceFrame>
    </div>
  )
}
