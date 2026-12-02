"use client"

import { Disclosure, DisclosureButton, DisclosureContent } from "macbetter/disclosure"
import { ChartFrame, ChartLegend } from "@/components/charts/chart-frame"
import { EChartsBarChart } from "@/components/charts/evil/charts/echarts-bar-chart"
import { useEvilChart } from "@/components/charts/theme"
import { weekly } from "./data"

const series = {
  bug: { label: "Bugs", color: "series1" },
  request: { label: "Requests", color: "series2" },
  question: { label: "Questions", color: "series3" },
  billing: { label: "Billing", color: "series4" },
} as const

const total = weekly.reduce((sum, day) => sum + day.bug + day.request + day.question + day.billing, 0)

/** New items each day this week, stacked by type. Loaded on its own, since the chart library is large. */
export default function WeeklyChart() {
  const { ref, config, chartOptions } = useEvilChart(series)
  return (
    <ChartFrame
      ref={ref}
      title="New items this week, by type"
      summary={`${total} new items this week. Bugs peaked on Wednesday; the weekend was quiet.`}
      table={{
        columns: ["Day", "Bugs", "Requests", "Questions", "Billing"],
        rows: weekly.map((d) => [d.day, d.bug, d.request, d.question, d.billing]),
      }}
      className="ex-inbox-chart"
    >
      <div className="ex-inbox-chart-plot">
        {config && chartOptions ? (
          <EChartsBarChart data={weekly} config={config} chartOptions={chartOptions} xDataKey="day" stackType="stacked" barRadius={4} className="h-full w-full">
            <EChartsBarChart.Grid />
            <EChartsBarChart.XAxis dataKey="day" hideDots />
            <EChartsBarChart.YAxis hideDots />
            <EChartsBarChart.Tooltip roundness="lg" position="fixed" />
            <EChartsBarChart.Bar dataKey="bug" />
            <EChartsBarChart.Bar dataKey="request" />
            <EChartsBarChart.Bar dataKey="question" />
            <EChartsBarChart.Bar dataKey="billing" />
          </EChartsBarChart>
        ) : null}
      </div>
      {/* Open beside the chart on a wide screen, folded away on a phone. */}
      <Disclosure defaultOpen="regular">
        <DisclosureButton>Legend</DisclosureButton>
        <DisclosureContent>
          <ChartLegend
            items={(Object.keys(series) as (keyof typeof series)[]).map((key, index) => ({
              label: series[key].label,
              color: `var(--mb-chart-${index + 1})`,
              value: weekly.reduce((sum, day) => sum + day[key], 0),
            }))}
          />
        </DisclosureContent>
      </Disclosure>
    </ChartFrame>
  )
}
