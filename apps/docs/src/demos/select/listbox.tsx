import { Listbox, ListboxItem } from "macbetter/listbox"

export default function Example() {
  return (
    <div style={{ display: "grid", gap: 6, width: 240 }}>
      <span id="week-label">Start week on</span>
      <Listbox aria-labelledby="week-label" defaultValue="monday">
        <ListboxItem value="saturday">Saturday</ListboxItem>
        <ListboxItem value="sunday">Sunday</ListboxItem>
        <ListboxItem value="monday">Monday</ListboxItem>
        <ListboxItem value="region">Region default</ListboxItem>
      </Listbox>
    </div>
  )
}
