"use client"

import { Avatar } from "macbetter/avatar"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowIcon,
  ListRowSubtitle,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { NavigationBar, NavigationBarBackButton, NavigationScreen, NavigationStack } from "macbetter/navigation-bar"
import { Switch } from "macbetter/switch"
import { AtSignIcon, BellIcon, EyeOffIcon, MailIcon, UserRoundCheckIcon, UserRoundPlusIcon } from "lucide-react"
import * as React from "react"
import { people } from "./data"
import { setSetting, useInbox } from "./store"

const mentionChoices = [
  { value: "everyone", label: "Everyone" },
  { value: "team", label: "People on My Teams" },
  { value: "off", label: "Off" },
]

/** A row holding a switch: the row is static and the switch is named by the row's title. */
function SwitchRow({ title, subtitle, setting, icon, color }: {
  title: string
  subtitle?: string
  setting: string
  icon?: React.ReactNode
  color?: React.ComponentProps<typeof ListRowIcon>["color"]
}) {
  const { settings } = useInbox()
  return (
    <ListRow>
      {icon ? <ListRowIcon color={color}>{icon}</ListRowIcon> : null}
      <ListRowTitle>{title}</ListRowTitle>
      {subtitle ? <ListRowSubtitle>{subtitle}</ListRowSubtitle> : null}
      <ListRowAccessory>
        <Switch aria-label={title} checked={Boolean(settings[setting])} onCheckedChange={(on) => setSetting(setting, on)} />
      </ListRowAccessory>
    </ListRow>
  )
}

/** Three levels in one stack: push with a row, go back with the button, ⌘[ or a swipe from the edge. */
function Settings() {
  const { settings } = useInbox()
  const [path, setPath] = React.useState<string[]>([])
  const me = people[0]
  const mentions = mentionChoices.find((choice) => choice.value === settings.mentionsFrom)?.label

  return (
    <NavigationStack path={path} onPathChange={setPath} className="ex-inbox-settings">
      <NavigationScreen title="Settings">
        <NavigationBar largeTitle />
        <List>
          <ListSection>
            <ListRow>
              <Avatar name={me.name} size="lg" color="auto" />
              <ListRowTitle>{me.name}</ListRowTitle>
              <ListRowSubtitle>{me.role}</ListRowSubtitle>
            </ListRow>
          </ListSection>
          <ListSection>
            <ListRow onClick={() => setPath(["notifications"])}>
              <ListRowIcon color="red">
                <BellIcon aria-hidden="true" />
              </ListRowIcon>
              <ListRowTitle>Notifications</ListRowTitle>
              <ListRowValue>{settings.notifications ? "On" : "Off"}</ListRowValue>
              <ListRowAccessory type="disclosure" />
            </ListRow>
          </ListSection>
          <ListSection header="Triage" footer="New items from a team’s customers go to the person on call for that team.">
            <SwitchRow title="Assign New Items" setting="autoAssign" icon={<UserRoundPlusIcon aria-hidden="true" />} color="orange" />
            <SwitchRow title="Show Ignored Items" setting="showIgnored" icon={<EyeOffIcon aria-hidden="true" />} color="gray" />
          </ListSection>
        </List>
      </NavigationScreen>

      <NavigationScreen value="notifications" title="Notifications">
        <NavigationBar>
          <NavigationBarBackButton />
        </NavigationBar>
        <List>
          <ListSection>
            <SwitchRow title="Allow Notifications" setting="notifications" />
          </ListSection>
          <ListSection header="Notify me about">
            <ListRow onClick={() => setPath(["notifications", "mentions"])}>
              <ListRowIcon color="blue">
                <AtSignIcon aria-hidden="true" />
              </ListRowIcon>
              <ListRowTitle>Mentions</ListRowTitle>
              <ListRowValue>{mentions}</ListRowValue>
              <ListRowAccessory type="disclosure" />
            </ListRow>
            <SwitchRow title="Assigned to Me" setting="assigned" icon={<UserRoundCheckIcon aria-hidden="true" />} color="orange" />
            <SwitchRow
              title="Daily Digest"
              subtitle="A summary of open items at 9 AM"
              setting="digest"
              icon={<MailIcon aria-hidden="true" />}
              color="indigo"
            />
          </ListSection>
        </List>
      </NavigationScreen>

      <NavigationScreen value="mentions" title="Mentions">
        <NavigationBar>
          <NavigationBarBackButton />
        </NavigationBar>
        <List>
          <ListSection header="Notify me when I’m mentioned by">
            {mentionChoices.map((choice) => (
              <ListRow
                key={choice.value}
                aria-pressed={settings.mentionsFrom === choice.value}
                onClick={() => setSetting("mentionsFrom", choice.value)}
              >
                <ListRowTitle>{choice.label}</ListRowTitle>
                {settings.mentionsFrom === choice.value ? <ListRowAccessory type="checkmark" /> : null}
              </ListRow>
            ))}
          </ListSection>
          <ListSection footer="Plays a short sound when a mention arrives while Inbox is open.">
            <SwitchRow title="Play Sound" setting="mentionsSound" />
          </ListSection>
        </List>
      </NavigationScreen>
    </NavigationStack>
  )
}

export { Settings }
