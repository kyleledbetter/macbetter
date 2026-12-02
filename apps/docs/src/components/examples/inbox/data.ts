/*
 * Inbox: a triage inbox for a small product team. Everything here is invented:
 * the people, the customers and the services.
 */

type Status = "open" | "todo" | "done" | "ignored"
type Kind = "bug" | "request" | "question" | "billing"
type TeamId = "web" | "mobile" | "billing"

type Person = { id: string; name: string; role: string }

type Item = {
  id: string
  title: string
  /** Who sent it: a customer, a teammate or a monitor. */
  from: string
  company: string
  kind: Kind
  team: TeamId
  status: Status
  assignee: string | null
  received: string
  priority: "High" | "Normal" | "Low"
  labels: string[]
  body: string[]
  /** An attached screenshot, drawn as artwork. */
  attachment?: string
  activity: { who: string; what: string; when: string }[]
}

const people: Person[] = [
  { id: "you", name: "Ada Lindqvist", role: "Support lead" },
  { id: "jonah", name: "Jonah Park", role: "Web engineer" },
  { id: "amara", name: "Amara Okafor", role: "iOS engineer" },
  { id: "marco", name: "Marco Ruiz", role: "Billing" },
]

const teams: { id: TeamId; name: string }[] = [
  { id: "web", name: "Web" },
  { id: "mobile", name: "Mobile" },
  { id: "billing", name: "Billing" },
]

const kinds: Record<Kind, string> = { bug: "Bug", request: "Request", question: "Question", billing: "Billing" }

const items: Item[] = [
  {
    id: "1043",
    title: "Can’t sign in on the new laptop",
    from: "Priya Natarajan",
    company: "Harbor Street Clinic",
    kind: "bug",
    team: "web",
    status: "open",
    assignee: null,
    received: "9:12 AM",
    priority: "High",
    labels: ["Sign-in"],
    body: [
      "Since this morning the sign-in page loops back to itself after I enter the code from my phone. It works on my old laptop and on my phone.",
      "I’ve cleared the browser’s data and tried a private window. Same thing. Our front desk opens at ten, so I need this working before then if at all possible.",
    ],
    attachment: "sign-in-loop",
    activity: [
      { who: "Priya Natarajan", what: "opened this item", when: "9:12 AM" },
      { who: "Inbox", what: "matched the Sign-in label", when: "9:12 AM" },
    ],
  },
  {
    id: "1044",
    title: "Export to CSV drops the last row",
    from: "Lena Brandt",
    company: "Quill Supply Co.",
    kind: "bug",
    team: "web",
    status: "open",
    assignee: "jonah",
    received: "8:47 AM",
    priority: "Normal",
    labels: ["Exports"],
    body: [
      "Every CSV export is one row short. The on-screen report shows 214 orders for October and the file has 213. It’s always the newest one that’s missing.",
    ],
    activity: [
      { who: "Lena Brandt", what: "opened this item", when: "8:47 AM" },
      { who: "Jonah Park", what: "was assigned", when: "8:52 AM" },
    ],
  },
  {
    id: "1045",
    title: "Dark appearance for the dashboard",
    from: "Tomás Herrera",
    company: "Alder & Pine Studio",
    kind: "request",
    team: "web",
    status: "open",
    assignee: null,
    received: "8:05 AM",
    priority: "Low",
    labels: ["Feature request"],
    body: [
      "Our team works late and the dashboard is the brightest thing on our screens. A dark appearance that follows the system setting would be lovely.",
    ],
    activity: [{ who: "Tomás Herrera", what: "opened this item", when: "8:05 AM" }],
  },
  {
    id: "1046",
    title: "Renewal quote for 40 seats",
    from: "Hollis Grant",
    company: "Northgate Bakery",
    kind: "billing",
    team: "billing",
    status: "open",
    assignee: "marco",
    received: "Yesterday",
    priority: "Normal",
    labels: ["Renewal"],
    body: [
      "We’re renewing in January and adding twelve people. Could you send a quote for 40 seats on the annual plan, with the education discount we had last year?",
    ],
    activity: [
      { who: "Hollis Grant", what: "opened this item", when: "Yesterday" },
      { who: "Marco Ruiz", what: "was assigned", when: "Yesterday" },
    ],
  },
  {
    id: "1047",
    title: "Push notifications arrive twice",
    from: "Wren Takahashi",
    company: "Fieldnote Farms",
    kind: "bug",
    team: "mobile",
    status: "open",
    assignee: "amara",
    received: "Yesterday",
    priority: "High",
    labels: ["Notifications", "iPhone"],
    body: [
      "Since updating the app on Monday, every mention arrives as two notifications a few seconds apart. Only on iPhone; the iPad gets one.",
    ],
    attachment: "double-push",
    activity: [
      { who: "Wren Takahashi", what: "opened this item", when: "Yesterday" },
      { who: "Amara Okafor", what: "was assigned", when: "Yesterday" },
      { who: "Amara Okafor", what: "added the iPhone label", when: "Yesterday" },
    ],
  },
  {
    id: "1048",
    title: "How do I move a project to another workspace?",
    from: "Inès Moreau",
    company: "Lantern Books",
    kind: "question",
    team: "web",
    status: "open",
    assignee: null,
    received: "Monday",
    priority: "Low",
    labels: ["How-to"],
    body: ["We set up a second workspace for the children’s list. Can I move the Spring catalog project into it without losing its history?"],
    activity: [{ who: "Inès Moreau", what: "opened this item", when: "Monday" }],
  },
  {
    id: "1049",
    title: "Card declined on the monthly charge",
    from: "Kofi Mensah",
    company: "Tidewater Rowing Club",
    kind: "billing",
    team: "billing",
    status: "todo",
    assignee: "marco",
    received: "Monday",
    priority: "Normal",
    labels: ["Payments"],
    body: ["Our card was declined this month. We’ve updated it in the billing settings. Can you retry the charge so the account isn’t paused?"],
    activity: [
      { who: "Kofi Mensah", what: "opened this item", when: "Monday" },
      { who: "Marco Ruiz", what: "moved it to Todo", when: "Monday" },
    ],
  },
  {
    id: "1050",
    title: "Widget shows yesterday’s numbers",
    from: "Mateo Rossi",
    company: "Cinder Coffee Roasters",
    kind: "bug",
    team: "mobile",
    status: "todo",
    assignee: "amara",
    received: "Sunday",
    priority: "Normal",
    labels: ["Widgets", "iPhone"],
    body: ["The Home Screen widget is a day behind until I open the app. Then it catches up."],
    activity: [
      { who: "Mateo Rossi", what: "opened this item", when: "Sunday" },
      { who: "Amara Okafor", what: "moved it to Todo", when: "Monday" },
    ],
  },
  {
    id: "1051",
    title: "Add a second admin to our account",
    from: "Leila Haddad",
    company: "Bramble & Co.",
    kind: "question",
    team: "web",
    status: "done",
    assignee: "you",
    received: "Last week",
    priority: "Low",
    labels: ["Accounts"],
    body: ["Our office manager needs admin rights too. Is that something we can do ourselves?"],
    activity: [
      { who: "Leila Haddad", what: "opened this item", when: "Last week" },
      { who: "Ada Lindqvist", what: "replied and marked it done", when: "Last week" },
    ],
  },
  {
    id: "1052",
    title: "Invoice address is out of date",
    from: "Jonas Becker",
    company: "Old Mill Joinery",
    kind: "billing",
    team: "billing",
    status: "done",
    assignee: "marco",
    received: "Last week",
    priority: "Low",
    labels: ["Invoices"],
    body: ["We moved in September. Please send future invoices to 14 Weir Lane."],
    activity: [
      { who: "Jonas Becker", what: "opened this item", when: "Last week" },
      { who: "Marco Ruiz", what: "marked it done", when: "Last week" },
    ],
  },
]

/** What a pull to refresh brings in, one batch per pull. */
const incoming: Item[][] = [
  [
    {
      id: "1053",
      title: "Search ignores accented names",
      from: "Zoë Laurent",
      company: "Lantern Books",
      kind: "bug",
      team: "web",
      status: "open",
      assignee: null,
      received: "Now",
      priority: "Normal",
      labels: ["Search"],
      body: ["Searching for “Zoe” doesn’t find me, “Zoë”. Searching with the accent works."],
      activity: [{ who: "Zoë Laurent", what: "opened this item", when: "Now" }],
    },
    {
      id: "1054",
      title: "Can we pay by bank transfer?",
      from: "Hollis Grant",
      company: "Northgate Bakery",
      kind: "billing",
      team: "billing",
      status: "open",
      assignee: null,
      received: "Now",
      priority: "Low",
      labels: ["Payments"],
      body: ["For the renewal, our accountant would rather pay by bank transfer than by card. Is that possible?"],
      activity: [{ who: "Hollis Grant", what: "opened this item", when: "Now" }],
    },
  ],
]

const services = [
  { id: "web", name: "Web app", status: "Operational", open: 9, response: 42, uptime: 99.98 },
  { id: "ios", name: "iPhone and iPad apps", status: "Degraded", open: 6, response: 75, uptime: 99.71 },
  { id: "sync", name: "Calendar sync", status: "Operational", open: 2, response: 38, uptime: 99.95 },
  { id: "billing", name: "Billing", status: "Operational", open: 4, response: 120, uptime: 100 },
  { id: "exports", name: "Exports", status: "Investigating", open: 3, response: 64, uptime: 99.4 },
  { id: "email", name: "Email notifications", status: "Operational", open: 1, response: 51, uptime: 99.99 },
]

/** New items each day this week, by kind. */
const weekly = [
  { day: "Mon", bug: 7, request: 3, question: 4, billing: 2 },
  { day: "Tue", bug: 5, request: 4, question: 6, billing: 1 },
  { day: "Wed", bug: 9, request: 2, question: 3, billing: 3 },
  { day: "Thu", bug: 4, request: 5, question: 5, billing: 2 },
  { day: "Fri", bug: 6, request: 3, question: 2, billing: 4 },
  { day: "Sat", bug: 2, request: 1, question: 1, billing: 0 },
  { day: "Sun", bug: 3, request: 1, question: 2, billing: 1 },
]

const personName = (id: string | null) => people.find((person) => person.id === id)?.name ?? "Unassigned"

export { incoming, items, kinds, people, personName, services, teams, weekly }
export type { Item, Kind, Person, Status, TeamId }
