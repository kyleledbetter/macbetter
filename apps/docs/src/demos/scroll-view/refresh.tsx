"use client"

import { ScrollView } from "macbetter/scroll-view"
import * as React from "react"

const earlier = [
  { id: "a", from: "Priya", text: "The venue confirmed the room for Thursday." },
  { id: "b", from: "Marco", text: "I’ll bring the projector adapter." },
  { id: "c", from: "Lena", text: "Agenda draft is in the shared folder." },
  { id: "d", from: "Priya", text: "Lunch is at 12:30, vegetarian options included." },
  { id: "e", from: "Marco", text: "Running ten minutes late, start without me." },
  { id: "f", from: "Lena", text: "Slides are updated with the new numbers." },
]

export default function Example() {
  const [messages, setMessages] = React.useState(earlier)

  async function refresh() {
    await new Promise((resolve) => setTimeout(resolve, 1200))
    setMessages((list) =>
      list[0]?.id === "new" ? list : [{ id: "new", from: "Sam", text: "Parking passes are at the front desk." }, ...list]
    )
  }

  return (
    <ScrollView
      aria-label="Team messages"
      viewportProps={{ tabIndex: 0 }}
      variant="bordered"
      onRefresh={refresh}
      style={{ width: "100%", maxWidth: 420, height: 300 }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: 16 }}>
        {messages.map((message) => (
          <article key={message.id}>
            <div style={{ font: "var(--mb-text-headline)" }}>{message.from}</div>
            <div style={{ marginTop: 2, color: "var(--mb-label-secondary)" }}>{message.text}</div>
          </article>
        ))}
      </div>
    </ScrollView>
  )
}
