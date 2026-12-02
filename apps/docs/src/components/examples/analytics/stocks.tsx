"use client"

import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { List, ListRow, ListRowContent, ListRowSwipeAction, ListRowSwipeActions, ListSection } from "macbetter/list"
import { NavigationSplitView, NavigationSplitViewContent, NavigationSplitViewDetail } from "macbetter/navigation-split-view"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "macbetter/table"
import { ChartCandlestickIcon, ChartLineIcon, Trash2Icon } from "lucide-react"
import * as React from "react"
import { Sparkline } from "@/components/charts"
import { Donut, RangeControl, type DonutPart } from "./charts"
import { PriceChart, type ChartStyle } from "./stocks-charts"
import {
  compact,
  dollars,
  history,
  holdings,
  price,
  signed,
  sparkline,
  spec,
  statistics,
  stockRanges,
  stocks,
  type Stock,
  type StockRange,
} from "./stocks-data"
import "./stocks.css"

/*
 * Stocks, in the manner of the Stocks app: a watchlist column that drives
 * the big price chart, key statistics as label and value pairs, and the
 * positions you hold.
 */

/** Change as Stocks shows it: a solid chip, signed, so the color is never the only cue. */
function ChangeChip({ stock }: { stock: Stock }) {
  const change = stock.last - stock.previousClose
  const up = change >= 0
  return (
    <span className="ex-chip" data-direction={up ? "up" : "down"}>
      <span className="mb-visually-hidden">{up ? "Up" : "Down"} </span>
      {signed((change / stock.previousClose) * 100)}%
    </span>
  )
}

/** Waits as long as a quote refresh would take. */
function refreshQuotes() {
  return new Promise((resolve) => setTimeout(resolve, 900))
}

type WatchlistProps = {
  symbols: string[]
  value: string | null
  onValueChange: (symbol: string) => void
  onRemove: (symbol: string) => void
  query: string
}

/** The symbols you follow. Swipe a row, or open its context menu, to remove it; pull down to refresh. */
function Watchlist({ symbols, value, onValueChange, onRemove, query }: WatchlistProps) {
  const needle = query.trim().toLowerCase()
  const shown = stocks.filter(
    (s) => symbols.includes(s.symbol) && (!needle || s.symbol.toLowerCase().includes(needle) || s.name.toLowerCase().includes(needle))
  )
  if (shown.length === 0) {
    return (
      <ContentUnavailable size="sm" className="ex-stocks-empty">
        <ContentUnavailableTitle>{needle ? "No Results" : "No Symbols"}</ContentUnavailableTitle>
        <ContentUnavailableDescription>
          {needle ? `No symbols match “${query.trim()}”.` : "Symbols you follow show here."}
        </ContentUnavailableDescription>
      </ContentUnavailable>
    )
  }
  return (
    <List variant="plain" aria-label="Watchlist" className="ex-watchlist" onRefresh={refreshQuotes}>
      <ListSection>
        {shown.map((stock) => (
          <ListRow
            key={stock.symbol}
            className="ex-watch-row"
            aria-current={stock.symbol === value || undefined}
            aria-label={`${stock.symbol}, ${stock.name}, ${price.format(stock.last)}`}
            onClick={() => onValueChange(stock.symbol)}
          >
            <ListRowContent className="ex-watch-content">
              <span className="ex-watch-name">
                <strong>{stock.symbol}</strong>
                <span>{stock.name}</span>
              </span>
              <Sparkline values={sparkline(stock)} baseline={stock.previousClose} width={58} height={28} className="ex-watch-spark" />
              <span className="ex-watch-price">
                <span>{price.format(stock.last)}</span>
                <ChangeChip stock={stock} />
              </span>
            </ListRowContent>
            <ListRowSwipeActions side="trailing" allowsFullSwipe>
              <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => onRemove(stock.symbol)}>
                Remove
              </ListRowSwipeAction>
            </ListRowSwipeActions>
          </ListRow>
        ))}
      </ListSection>
    </List>
  )
}

function Quote({ stock, range }: { stock: Stock; range: StockRange }) {
  const reference = range === "1D" ? stock.previousClose : history(stock, range).start
  const change = stock.last - reference
  const up = change >= 0
  return (
    <header className="ex-quote">
      <div className="ex-quote-name">
        <h2>{stock.symbol}</h2>
        <p>
          {stock.name} · {stock.sector}
        </p>
      </div>
      <div className="ex-quote-price">
        <span className="ex-quote-last">{price.format(stock.last)}</span>
        <span className="ex-quote-change" data-direction={up ? "up" : "down"}>
          <span className="mb-visually-hidden">{up ? "Up" : "Down"} </span>
          {signed(change)} ({signed((change / reference) * 100)}%)
          <span className="ex-quote-range"> {range === "1D" ? "Today" : spec[range].phrase.replace(/^over the /, "")}</span>
        </span>
      </div>
    </header>
  )
}

function StyleToggle({ value, onValueChange }: { value: ChartStyle; onValueChange: (value: ChartStyle) => void }) {
  return (
    <SegmentedControl size="sm" aria-label="Chart style" value={value} onValueChange={(next) => next && onValueChange(next as ChartStyle)}>
      <SegmentedControlItem value="line" aria-label="Line">
        <ChartLineIcon aria-hidden="true" />
      </SegmentedControlItem>
      <SegmentedControlItem value="candles" aria-label="Candlesticks">
        <ChartCandlestickIcon aria-hidden="true" />
      </SegmentedControlItem>
    </SegmentedControl>
  )
}

function KeyStatistics({ stock }: { stock: Stock }) {
  const stats = statistics(stock)
  const items: [string, string][] = [
    ["Open", price.format(stats.open)],
    ["High", price.format(stats.high)],
    ["Low", price.format(stats.low)],
    ["Volume", compact.format(stats.volume)],
    ["Avg. volume", compact.format(stats.averageVolume)],
    ["Market cap", compact.format(stats.marketCap)],
    ["P/E ratio", stats.pe ? stats.pe.toFixed(2) : "—"],
    ["52-week high", price.format(stats.yearHigh)],
    ["52-week low", price.format(stats.yearLow)],
    ["Dividend yield", stats.dividendYield ? `${(stats.dividendYield * 100).toFixed(2)}%` : "—"],
    ["EPS", price.format(stock.eps)],
    ["Beta", stock.beta.toFixed(2)],
  ]
  const id = React.useId()
  return (
    <section className="ex-stats" aria-labelledby={id}>
      <h3 id={id} className="ex-stocks-heading">
        Key statistics
      </h3>
      <dl>
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Portfolio({ compact: phone }: { compact?: boolean }) {
  const portfolio = holdings()
  const up = portfolio.dayGain >= 0
  const parts: DonutPart[] = portfolio.rows.map(({ stock, value }) => ({
    key: stock.symbol,
    label: stock.symbol,
    value: Math.round(value),
    color: stock.color,
    css: stock.css,
    display: dollars.format(value),
  }))
  const largest = portfolio.rows.reduce((a, b) => (b.value > a.value ? b : a))
  const id = React.useId()
  return (
    <section className="ex-portfolio" aria-labelledby={id}>
      <div className="ex-portfolio-head">
        <h3 id={id} className="ex-stocks-heading">
          Holdings
        </h3>
        <span className="ex-portfolio-total">
          {dollars.format(portfolio.total)}
          <span data-direction={up ? "up" : "down"}>
            {up ? "+" : "−"}
            {dollars.format(Math.abs(portfolio.dayGain))} today
          </span>
        </span>
      </div>
      <div className="ex-portfolio-body">
        {phone ? null : (
          <Table aria-label="Holdings" className="ex-holdings">
            <TableHeader>
              <TableColumn>Symbol</TableColumn>
              <TableColumn align="end" priority="detail">Shares</TableColumn>
              <TableColumn align="end" priority="detail">Price</TableColumn>
              <TableColumn align="end" priority="secondary">Value</TableColumn>
              <TableColumn align="end" priority="detail">Today</TableColumn>
              <TableColumn align="end" priority="detail">Total gain</TableColumn>
            </TableHeader>
            <TableBody>
              {portfolio.rows.map(({ stock, value, dayGain, totalGain }) => (
                <TableRow key={stock.symbol} value={stock.symbol}>
                  <TableCell>
                    <span className="ex-holding-swatch" style={{ background: stock.css }} aria-hidden="true" />
                    <strong>{stock.symbol}</strong>
                  </TableCell>
                  <TableCell secondary align="end" className="ex-num">
                    {stock.held}
                  </TableCell>
                  <TableCell secondary align="end" className="ex-num">
                    {price.format(stock.last)}
                  </TableCell>
                  <TableCell align="end" className="ex-num">
                    {dollars.format(value)}
                  </TableCell>
                  <TableCell align="end" className="ex-num" data-direction={dayGain >= 0 ? "up" : "down"}>
                    {dayGain >= 0 ? "+" : "−"}
                    {dollars.format(Math.abs(dayGain))}
                  </TableCell>
                  <TableCell align="end" className="ex-num" data-direction={totalGain >= 0 ? "up" : "down"}>
                    {totalGain >= 0 ? "+" : "−"}
                    {dollars.format(Math.abs(totalGain))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Donut
          title="Allocation"
          summary={`${dollars.format(portfolio.total)} across ${portfolio.rows.length} holdings. ${largest.stock.symbol} is the largest, at ${Math.round(largest.share * 100)}%.`}
          columns={["Symbol", "Value"]}
          parts={parts}
          center={`$${(portfolio.total / 1000).toFixed(1)}K`}
          centerLabel="Allocation"
          size={phone ? 132 : 140}
          className="ex-allocation"
        />
      </div>
    </section>
  )
}

type StocksScreenProps = {
  range: StockRange
  onRangeChange: (range: StockRange) => void
  query: string
  /** Stacks the detail into one column, for a phone. */
  compact?: boolean
  /** Shows the range control in the detail rather than in the window's toolbar. */
  inlineRange?: boolean
  /** In a Mac window, whose toolbar already says Stocks: the list is titled My Symbols. */
  inWindow?: boolean
}

/**
 * The watchlist beside the quote, as a list and its detail: side by side in a wide window or on an
 * iPad, a push with swipe back on an iPhone.
 */
function StocksScreen({ range, onRangeChange, query, compact: phone, inlineRange = phone, inWindow }: StocksScreenProps) {
  const [symbols, setSymbols] = React.useState(() => stocks.map((s) => s.symbol))
  const [symbol, setSymbol] = React.useState<string | null>("MCBT")
  const [kind, setKind] = React.useState<ChartStyle>("line")
  const stock = stocks.find((s) => s.symbol === symbol)
  const remove = (removed: string) => {
    setSymbols((current) => current.filter((entry) => entry !== removed))
    if (removed === symbol) setSymbol(null)
  }

  return (
    <NavigationSplitView
      aria-label="Stocks"
      className="ex-stocks"
      autoSaveId="analytics-example-stocks"
      sidebarSelection={stock ? symbol : null}
      onSidebarSelectionChange={setSymbol}
    >
      <NavigationSplitViewContent
        title={inWindow ? "My Symbols" : "Stocks"}
        subtitle={inWindow ? `${symbols.length} symbols` : "Markets closed · Friday, November 13"}
        minWidth={240}
        idealWidth={290}
        maxWidth={380}
      >
        <Watchlist symbols={symbols} value={symbol} onValueChange={setSymbol} onRemove={remove} query={query} />
      </NavigationSplitViewContent>
      <NavigationSplitViewDetail title={stock?.symbol ?? "Stocks"} toolbar={stock ? <StyleToggle value={kind} onValueChange={setKind} /> : undefined}>
        {stock ? (
          <div className="ex-stocks-detail" data-compact={phone ? "" : undefined}>
            <Quote stock={stock} range={range} />
            {inlineRange ? <RangeControl ranges={stockRanges} value={range} onValueChange={onRangeChange} label="Chart range" block /> : null}
            <div className="ex-quote-bar">
              <span>At close · Nov 13, 4:00 PM EST</span>
            </div>
            <PriceChart stock={stock} range={range} kind={kind} height={phone ? 250 : 300} />
            <KeyStatistics stock={stock} />
            <Portfolio compact={phone} />
          </div>
        ) : (
          <ContentUnavailable className="ex-stocks-none">
            <ContentUnavailableIcon>
              <ChartCandlestickIcon aria-hidden="true" />
            </ContentUnavailableIcon>
            <ContentUnavailableTitle>No Symbol Selected</ContentUnavailableTitle>
            <ContentUnavailableDescription>Choose a symbol in your watchlist to see its chart.</ContentUnavailableDescription>
          </ContentUnavailable>
        )}
      </NavigationSplitViewDetail>
    </NavigationSplitView>
  )
}

export { StocksScreen }
