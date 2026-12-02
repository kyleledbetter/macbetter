import type { Metadata } from "next"
import { ExampleSource } from "@/components/examples/example-source"
import { InboxExample } from "@/components/examples/inbox/inbox"
import { socialMetadata } from "@/lib/og/routes"

const description =
  "A triage inbox for a small team, written once and shown on a Mac, an iPad and an iPhone: a sidebar that becomes a tab bar, a list and detail that become a push stack, swipe actions, pull to refresh, filters, a toolbar that overflows, an inspector, dashboards and settings, built with macbetter."

export const metadata: Metadata = {
  title: "Inbox example",
  description,
  alternates: { canonical: "/examples/inbox" },
  ...socialMetadata({ path: "examples/inbox", title: "Inbox example", description }),
}

export default function Page() {
  return (
    <ExampleSource slug="inbox">
      <InboxExample />
    </ExampleSource>
  )
}
