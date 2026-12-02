/** A tab's badge: a count, a short string, or `true` for a dot. */
type TabBarBadge = number | string | boolean | null | undefined

function hasBadge(badge: TabBarBadge): boolean {
  return !(badge == null || badge === false || badge === 0 || badge === "")
}

/** What a screen reader says for a badge, after the tab's name: "3 new items" unless a label is given. */
function badgeSpoken(badge: TabBarBadge, label: string | undefined): string | undefined {
  if (!hasBadge(badge)) return undefined
  if (label) return label
  if (badge === true) return "new"
  if (typeof badge === "number") return badge === 1 ? "1 new item" : `${badge} new items`
  return String(badge)
}

/**
 * How a badge joins a control's name. A plain-text label becomes `aria-label` ("Inbox, 3 new items"),
 * since a visually hidden span would be read with a stray space before the comma; any other label
 * keeps a hidden span after it.
 */
function badgeName(label: unknown, spoken: string | undefined): { ariaLabel?: string; hidden?: string } {
  if (!spoken) return {}
  if (typeof label === "string" || typeof label === "number") return { ariaLabel: `${label}, ${spoken}` }
  return { hidden: spoken }
}

export { badgeName, badgeSpoken, hasBadge }
export type { TabBarBadge }
