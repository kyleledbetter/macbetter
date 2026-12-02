"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { HomeBackdrop } from "macbetter/home-backdrop"
import { List, ListRow, ListRowAccessory, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { NavigationBar, NavigationBarBackButton, NavigationScreen, NavigationStack } from "macbetter/navigation-bar"
import { Switch } from "macbetter/switch"
import type * as React from "react"
import { useState } from "react"

const rooms = ["Living Room", "Kitchen", "Bedroom"]
const devices = [
  "Ceiling Light", "Floor Lamp", "Fan", "Blinds", "Speaker", "Thermostat", "Plug", "Air Purifier",
  "Window Light", "Shelf Light", "Desk Lamp", "Heater", "Humidifier", "Door Lock", "Camera", "Doorbell",
]
/** The list sits on the wallpaper instead of painting over it. */
const onWallpaper = { "--mb-list-bg": "transparent" } as React.CSSProperties

export default function Example() {
  const [path, setPath] = useState<string[]>([])

  return (
    <DeviceFrame scale={0.78}>
      <NavigationStack path={path} onPathChange={setPath}>
        <NavigationScreen title="Home" background={<HomeBackdrop seed="Home" aspect={393 / 852} />}>
          <NavigationBar largeTitle />
          <List aria-label="Rooms" style={onWallpaper}>
            <ListSection>
              {rooms.map((room) => (
                <ListRow key={room} onClick={() => setPath([room])}>
                  <ListRowTitle>{room}</ListRowTitle>
                  <ListRowAccessory type="disclosure" />
                </ListRow>
              ))}
            </ListSection>
          </List>
        </NavigationScreen>

        {rooms.map((room) => (
          // Each room's wallpaper stays put while its devices scroll over it.
          <NavigationScreen key={room} value={room} title={room} background={<HomeBackdrop seed={room} aspect={393 / 852} />}>
            <NavigationBar largeTitle>
              <NavigationBarBackButton />
            </NavigationBar>
            <List aria-label={`${room} accessories`} style={onWallpaper}>
              <ListSection>
                {devices.map((device, i) => (
                  <ListRow key={device}>
                    <ListRowTitle>{device}</ListRowTitle>
                    {i % 3 === 2 ? (
                      <ListRowValue>{20 + i}°</ListRowValue>
                    ) : (
                      <ListRowAccessory>
                        <Switch aria-label={device} defaultChecked={i % 2 === 0} />
                      </ListRowAccessory>
                    )}
                  </ListRow>
                ))}
              </ListSection>
            </List>
          </NavigationScreen>
        ))}
      </NavigationStack>
    </DeviceFrame>
  )
}
