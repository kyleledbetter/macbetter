// The size-class entry point (`macbetter/size-class`). The constants work anywhere, including
// Server Components; the hooks and the provider come from a client module.
export { breakpoints, sizeClassFor } from "./breakpoints"
export type { SizeClass, SizeClassValue } from "./breakpoints"
export {
  SizeClassProvider,
  useSizeClass,
  useSizeClassBoundary,
  useSizeClassState,
} from "./size-class-hooks"
export type { SizeClassAxis, SizeClassBoundaryOptions, SizeClassState } from "./size-class-hooks"
