"use client"

import { Card } from "macbetter/card"
import { NavigationBar, NavigationStack } from "macbetter/navigation-bar"
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow, type TableSort } from "macbetter/table"
import * as React from "react"
import { services } from "./data"
import { useInbox } from "./store"

// The chart library is a few hundred kilobytes, so the chart loads when Dashboards first opens.
const WeeklyChart = React.lazy(() => import("./chart"))

function Stat({ label, value, detail }: { label: string; value: React.ReactNode; detail: string }) {
  return (
    <Card className="ex-inbox-stat">
      <span className="ex-inbox-stat-label">{label}</span>
      <span className="ex-inbox-stat-value">{value}</span>
      <span className="ex-inbox-stat-detail">{detail}</span>
    </Card>
  )
}

const statusTint: Record<string, string> = { Operational: "green", Degraded: "orange", Investigating: "red" }

function Services() {
  const [sort, setSort] = React.useState<TableSort>({ column: "open", direction: "descending" })
  const rows = React.useMemo(() => {
    const key = sort.column as "name" | "open" | "response" | "uptime"
    const sorted = [...services].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0))
    return sort.direction === "ascending" ? sorted : sorted.reverse()
  }, [sort])
  return (
    <Table aria-label="Services" sort={sort} onSortChange={setSort} compact="auto" className="ex-inbox-table">
      <TableHeader>
        <TableColumn value="name">Service</TableColumn>
        <TableColumn priority="secondary">Status</TableColumn>
        <TableColumn value="open" align="end">
          Open
        </TableColumn>
        <TableColumn value="response" align="end" label="First reply">
          First Reply
        </TableColumn>
        <TableColumn value="uptime" align="end">
          Uptime
        </TableColumn>
      </TableHeader>
      <TableBody>
        {rows.map((service) => (
          <TableRow key={service.id} value={service.id}>
            <TableCell>{service.name}</TableCell>
            <TableCell secondary>
              <span className="ex-inbox-dot" data-tint={statusTint[service.status]} aria-hidden="true" />
              {service.status}
            </TableCell>
            <TableCell align="end">{service.open}</TableCell>
            <TableCell align="end">{service.response} min</TableCell>
            <TableCell align="end">{service.uptime.toFixed(2)}%</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Dashboards() {
  const { items } = useInbox()
  const open = items.filter((item) => item.status === "open").length
  const done = items.filter((item) => item.status === "done").length
  const servicesId = React.useId()
  return (
    <NavigationStack className="ex-inbox-dashboards">
      <NavigationBar title="Dashboards" subtitle="This week, all teams" largeTitle />
      <div className="ex-inbox-page">
        <div className="ex-inbox-stats">
          <Stat label="Open" value={open} detail="Waiting for a first look" />
          <Stat label="First reply" value="42 min" detail="Median, down 9 min" />
          <Stat label="Done" value={done + 36} detail="Since Monday" />
          <Stat label="Ignored" value="6%" detail="Of new items" />
        </div>
        <Card className="ex-inbox-card">
          <h2 className="ex-inbox-card-title">New items</h2>
          <React.Suspense fallback={<div className="ex-inbox-chart-placeholder" />}>
            <WeeklyChart />
          </React.Suspense>
        </Card>
        <Card role="region" className="ex-inbox-card ex-inbox-services" aria-labelledby={servicesId}>
          <h2 id={servicesId} className="ex-inbox-card-title">
            Services
          </h2>
          <Services />
        </Card>
      </div>
    </NavigationStack>
  )
}

export { Dashboards }
