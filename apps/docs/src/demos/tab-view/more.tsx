"use client"

import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowTitle, ListSection } from "macbetter/list"
import { NavigationBar, NavigationStack } from "macbetter/navigation-bar"
import { Tab, TabView } from "macbetter/tab-view"
import {
  AlarmClockIcon,
  CalendarIcon,
  CloudSunIcon,
  GlobeIcon,
  HourglassIcon,
  ListTodoIcon,
  NotebookPenIcon,
  TimerIcon,
} from "lucide-react"
import { useState } from "react"

const sections = [
  { value: "world", label: "World Clock", icon: <GlobeIcon /> },
  { value: "alarms", label: "Alarms", icon: <AlarmClockIcon />, badge: 2 },
  { value: "stopwatch", label: "Stopwatch", icon: <TimerIcon /> },
  { value: "timers", label: "Timers", icon: <HourglassIcon /> },
  { value: "calendar", label: "Calendar", icon: <CalendarIcon /> },
  { value: "reminders", label: "Reminders", icon: <ListTodoIcon />, badge: 5 },
  { value: "notes", label: "Notes", icon: <NotebookPenIcon /> },
  { value: "weather", label: "Weather", icon: <CloudSunIcon />, placement: "sidebarOnly" as const },
]

function Screen({ title }: { title: string }) {
  return (
    <NavigationStack>
      <NavigationBar title={title} largeTitle />
      <List variant="plain">
        <ListSection>
          <ListRow>
            <ListRowTitle>Nothing scheduled</ListRowTitle>
          </ListRow>
        </ListSection>
      </List>
    </NavigationStack>
  )
}

export default function Example() {
  const [section, setSection] = useState("reminders")
  return (
    <DeviceFrame scale={0.78}>
      <TabView aria-label="Planner" value={section} onValueChange={setSection}>
        {sections.map((item) => (
          <Tab key={item.value} value={item.value} label={item.label} icon={item.icon} badge={item.badge} placement={item.placement}>
            <Screen title={item.label} />
          </Tab>
        ))}
      </TabView>
    </DeviceFrame>
  )
}
