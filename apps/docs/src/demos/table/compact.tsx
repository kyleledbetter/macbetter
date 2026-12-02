"use client"

import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow, type TableSort } from "macbetter/table"
import * as React from "react"

const invoices = [
  { id: "1042", customer: "Harbor Coffee Co.", number: "INV-1042", amount: 1280, status: "Overdue", due: "Nov 28", dueDate: "2026-11-28" },
  { id: "1043", customer: "Northwind Studio", number: "INV-1043", amount: 4600, status: "Paid", due: "Dec 2", dueDate: "2026-12-02" },
  { id: "1044", customer: "Juniper Dental", number: "INV-1044", amount: 920, status: "Sent", due: "Dec 9", dueDate: "2026-12-09" },
  { id: "1045", customer: "Atlas Bike Repair", number: "INV-1045", amount: 2150, status: "Draft", due: "Dec 15", dueDate: "2026-12-15" },
]

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

export default function Example() {
  const [sort, setSort] = React.useState<TableSort>({ column: "due", direction: "ascending" })
  const [selected, setSelected] = React.useState<string[]>([])
  const rows = React.useMemo(() => {
    const key = sort.column === "due" ? "dueDate" : (sort.column as "customer" | "amount")
    const sorted = [...invoices].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0))
    return sort.direction === "ascending" ? sorted : sorted.reverse()
  }, [sort])

  return (
    <div style={{ width: "100%", maxWidth: 720 }}>
      <Table
        aria-label="Invoices"
        selectionMode="single"
        value={selected}
        onValueChange={setSelected}
        sort={sort}
        onSortChange={setSort}
      >
        <TableHeader>
          <TableColumn value="customer">Customer</TableColumn>
          <TableColumn priority="secondary">Invoice</TableColumn>
          <TableColumn>Status</TableColumn>
          <TableColumn value="due">Due</TableColumn>
          <TableColumn value="amount" align="end">
            Amount
          </TableColumn>
        </TableHeader>
        <TableBody>
          {rows.map((invoice) => (
            <TableRow key={invoice.id} value={invoice.id}>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell secondary>{invoice.number}</TableCell>
              <TableCell>{invoice.status}</TableCell>
              <TableCell secondary>{invoice.due}</TableCell>
              <TableCell align="end">{currency.format(invoice.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
