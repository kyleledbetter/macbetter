"use client"

import { Suggestion, Suggestions } from "macbetter/suggestion"
import { CalendarDaysIcon, FileTextIcon, MailIcon } from "lucide-react"
import { useState } from "react"

const starters = [
  { text: "Draft a polite reply to the landlord asking to renew the lease for another year", icon: <MailIcon /> },
  { text: "Summarize this week’s meeting notes into decisions and follow-ups", icon: <FileTextIcon /> },
  { text: "Plan a long weekend in Porto in March with a day trip", icon: <CalendarDaysIcon /> },
]

export default function Example() {
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%", maxWidth: 390 }}>
      <Suggestions aria-label="Suggestions" wrap onSelect={setChosen}>
        {starters.map((starter) => (
          <Suggestion key={starter.text} icon={starter.icon}>
            {starter.text}
          </Suggestion>
        ))}
      </Suggestions>
      <p className="mb-text-footnote mb-label-secondary" style={{ margin: 0 }} aria-live="polite">
        {chosen ? `Sends “${chosen}”` : "Choose a suggestion to send it."}
      </p>
    </div>
  )
}
