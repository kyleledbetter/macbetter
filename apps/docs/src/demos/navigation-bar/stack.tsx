"use client"

import { DeviceFrame } from "macbetter/device-frame"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowIcon,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import {
  NavigationBar,
  NavigationBarBackButton,
  NavigationScreen,
  NavigationStack,
} from "macbetter/navigation-bar"
import { Switch } from "macbetter/switch"
import { BellIcon, InfoIcon, SettingsIcon, WifiIcon } from "lucide-react"
import { useState } from "react"

const grouped = { background: "var(--mb-bg-grouped)" }

export default function Example() {
  const [path, setPath] = useState<string[]>([])

  return (
    <DeviceFrame scale={0.78}>
      <NavigationStack path={path} onPathChange={setPath}>
        <NavigationScreen title="Settings" style={grouped}>
          <NavigationBar largeTitle />
          <List>
            <ListSection>
              <ListRow onClick={() => setPath(["wifi"])}>
                <ListRowIcon color="blue">
                  <WifiIcon aria-hidden="true" />
                </ListRowIcon>
                <ListRowTitle>Wi-Fi</ListRowTitle>
                <ListRowValue>Driftwood Home</ListRowValue>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => setPath(["notifications"])}>
                <ListRowIcon color="red">
                  <BellIcon aria-hidden="true" />
                </ListRowIcon>
                <ListRowTitle>Notifications</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
            <ListSection>
              <ListRow onClick={() => setPath(["general"])}>
                <ListRowIcon color="gray">
                  <SettingsIcon aria-hidden="true" />
                </ListRowIcon>
                <ListRowTitle>General</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>

        <NavigationScreen value="general" title="General" style={grouped}>
          <NavigationBar>
            <NavigationBarBackButton />
          </NavigationBar>
          <List>
            <ListSection>
              <ListRow onClick={() => setPath(["general", "about"])}>
                <ListRowIcon color="gray">
                  <InfoIcon aria-hidden="true" />
                </ListRowIcon>
                <ListRowTitle>About</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Software Update</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
            <ListSection>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Date & Time</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Keyboard</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Language & Region</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Fonts</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Dictionary</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>VPN & Device Management</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
            <ListSection>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Legal & Regulatory</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
              <ListRow onClick={() => {}}>
                <ListRowTitle>Transfer or Reset iPhone</ListRowTitle>
                <ListRowAccessory type="disclosure" />
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>

        <NavigationScreen value="about" title="About" style={grouped}>
          <NavigationBar>
            <NavigationBarBackButton />
          </NavigationBar>
          <List>
            <ListSection>
              <ListRow>
                <ListRowTitle>Name</ListRowTitle>
                <ListRowValue>Ines’s Phone</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Software Version</ListRowTitle>
                <ListRowValue>26.1</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Capacity</ListRowTitle>
                <ListRowValue>256 GB</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Available</ListRowTitle>
                <ListRowValue>148.2 GB</ListRowValue>
              </ListRow>
            </ListSection>
            <ListSection>
              <ListRow>
                <ListRowTitle>Songs</ListRowTitle>
                <ListRowValue>1,204</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Photos</ListRowTitle>
                <ListRowValue>18,532</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Apps</ListRowTitle>
                <ListRowValue>87</ListRowValue>
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>

        <NavigationScreen value="wifi" title="Wi-Fi" style={grouped}>
          <NavigationBar>
            <NavigationBarBackButton />
          </NavigationBar>
          <List>
            <ListSection>
              <ListRow>
                <ListRowTitle>Wi-Fi</ListRowTitle>
                <ListRowAccessory>
                  <Switch aria-label="Wi-Fi" defaultChecked />
                </ListRowAccessory>
              </ListRow>
              <ListRow>
                <ListRowTitle>Driftwood Home</ListRowTitle>
                <ListRowAccessory type="checkmark" />
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>

        <NavigationScreen value="notifications" title="Notifications" style={grouped}>
          <NavigationBar>
            <NavigationBarBackButton />
          </NavigationBar>
          <List>
            <ListSection>
              <ListRow>
                <ListRowTitle>Show Previews</ListRowTitle>
                <ListRowValue>When Unlocked</ListRowValue>
              </ListRow>
              <ListRow>
                <ListRowTitle>Scheduled Summary</ListRowTitle>
                <ListRowAccessory>
                  <Switch aria-label="Scheduled Summary" />
                </ListRowAccessory>
              </ListRow>
            </ListSection>
          </List>
        </NavigationScreen>
      </NavigationStack>
    </DeviceFrame>
  )
}
