type SizeClassValue = "compact" | "regular"

/** SwiftUI's horizontal and vertical size classes. */
type SizeClass = { horizontal: SizeClassValue; vertical: SizeClassValue }

/**
 * The width and height lines, in CSS pixels. The same values are the CSS tokens
 * `--mb-breakpoint-regular`, `--mb-breakpoint-wide` and `--mb-breakpoint-regular-height`.
 */
const breakpoints = {
  /** Width is regular from here: the narrowest full-screen iPad (iPad mini in portrait). */
  regular: 744,
  /** Room for three columns: every iPad in landscape and most Mac windows. */
  wide: 1080,
  /** Height is regular from here: taller than any iPhone in landscape, shorter than any iPad. */
  regularHeight: 480,
} as const

/** The size class of a box this wide and this tall. */
function sizeClassFor(width: number, height: number): SizeClass {
  return {
    horizontal: width >= breakpoints.regular ? "regular" : "compact",
    vertical: height >= breakpoints.regularHeight ? "regular" : "compact",
  }
}

export { breakpoints, sizeClassFor }
export type { SizeClass, SizeClassValue }
