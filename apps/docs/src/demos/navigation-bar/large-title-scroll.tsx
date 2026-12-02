import { Button } from "macbetter/button"
import { DeviceFrame } from "macbetter/device-frame"
import { List, ListRow, ListRowSubtitle, ListRowTitle, ListRowValue, ListSection } from "macbetter/list"
import { LargeTitle, NavigationBar, NavigationBarTrailing } from "macbetter/navigation-bar"
import { SlidersHorizontalIcon } from "lucide-react"

const workouts = [
  { kind: "Outdoor Run", when: "Today, 7:12 AM", value: "6.2 km" },
  { kind: "Cycling", when: "Yesterday, 6:40 PM", value: "24.8 km" },
  { kind: "Pool Swim", when: "Sunday", value: "1,250 m" },
  { kind: "Hiking", when: "Saturday", value: "11.4 km" },
  { kind: "Outdoor Run", when: "Friday", value: "5.0 km" },
  { kind: "Yoga", when: "Thursday", value: "45 min" },
  { kind: "Cycling", when: "Wednesday", value: "31.2 km" },
  { kind: "Outdoor Walk", when: "Tuesday", value: "3.6 km" },
  { kind: "Strength", when: "Monday", value: "40 min" },
  { kind: "Outdoor Run", when: "Last Sunday", value: "8.1 km" },
  { kind: "Pool Swim", when: "Last Saturday", value: "1,000 m" },
  { kind: "Cycling", when: "Last Friday", value: "18.6 km" },
  { kind: "Yoga", when: "Last Thursday", value: "30 min" },
  { kind: "Outdoor Run", when: "Last Wednesday", value: "7.4 km" },
]

export default function Example() {
  return (
    <DeviceFrame scale={0.78}>
      {/* A plain scrolling div: the bar sits first and sticks, and shows its title once the large one has gone. */}
      <div data-large-title-scope style={{ height: "100%", overflowY: "auto", background: "var(--mb-bg-grouped)" }}>
        <NavigationBar title="Workouts" data-large-title-target>
          <NavigationBarTrailing>
            <Button variant="plain" shape="circle" aria-label="Filter">
              <SlidersHorizontalIcon aria-hidden="true" />
            </Button>
          </NavigationBarTrailing>
        </NavigationBar>
        <LargeTitle subtitle="This week you've moved 6 of 7 days and covered 89 km.">Workouts</LargeTitle>
        <List>
          <ListSection>
            {workouts.map((workout) => (
              <ListRow key={`${workout.kind}-${workout.when}`}>
                <ListRowTitle>{workout.kind}</ListRowTitle>
                <ListRowSubtitle>{workout.when}</ListRowSubtitle>
                <ListRowValue>{workout.value}</ListRowValue>
              </ListRow>
            ))}
          </ListSection>
        </List>
      </div>
    </DeviceFrame>
  )
}
