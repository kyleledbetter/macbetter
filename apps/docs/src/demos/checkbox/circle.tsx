import { Checkbox } from "macbetter/checkbox"

const lists = [
  { color: "orange", title: "Pick up dry cleaning" },
  { color: "green", title: "Buy oat milk" },
  { color: "purple", title: "Book the dentist" },
] as const

export default function Example() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24, justifyContent: "center" }}>
      <div style={{ display: "grid", gap: 12 }}>
        {lists.map((item, index) => (
          <Checkbox key={item.title} shape="circle" color={item.color} defaultChecked={index !== 1}>
            {item.title}
          </Checkbox>
        ))}
        <Checkbox shape="circle" defaultChecked="indeterminate">
          Select all
        </Checkbox>
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        {lists.map((item, index) => (
          <Checkbox key={item.title} variant="ring" color={item.color} defaultChecked={index !== 1}>
            {item.title}
          </Checkbox>
        ))}
        <Checkbox variant="ring" defaultChecked="indeterminate">
          Select all
        </Checkbox>
      </div>
    </div>
  )
}
