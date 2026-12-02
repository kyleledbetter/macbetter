import type { Metadata } from "next"
import { ExampleSource } from "@/components/examples/example-source"
import { RemindersExample } from "@/components/examples/reminders/reminders"
import { socialMetadata } from "@/lib/og/routes"

const description =
  "A to-do app modeled on Reminders, written once and shown on a Mac, an iPad and an iPhone: smart lists and your own lists in a sidebar that becomes the first screen of a push stack, swipe actions for Details, Flag and Delete, a details inspector that becomes a sheet, search, and a toolbar that overflows, built with macbetter."

export const metadata: Metadata = {
  title: "Reminders example",
  description,
  alternates: { canonical: "/examples/reminders" },
  ...socialMetadata({ path: "examples/reminders", title: "Reminders example", description }),
}

export default function Page() {
  return (
    <ExampleSource slug="reminders">
      <RemindersExample />
    </ExampleSource>
  )
}
