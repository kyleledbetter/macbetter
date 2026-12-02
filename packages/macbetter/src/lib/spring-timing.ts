import { solveSpring } from "@ui-sdk/core/gesture"

/**
 * A CSS `linear()` easing and duration for a spring that starts with the
 * gesture's release velocity, so a CSS transition can carry a flick on.
 * `displacement` is where the value starts relative to its target, in pixels;
 * `velocity` is in pixels per millisecond along the same axis.
 */
function springTiming(displacement: number, velocity: number, response = 0.38, damping = 0.86) {
  if (Math.abs(displacement) < 1) return null
  const spring = solveSpring(response, damping, displacement, velocity)
  let duration = 1200
  for (let t = 0; t <= 1200; t += 8) {
    if (Math.abs(spring.position(t)) < 0.5 && Math.abs(spring.velocity(t)) < 0.02) {
      duration = Math.max(t, 120)
      break
    }
  }
  const steps = 32
  const points: string[] = []
  for (let i = 0; i <= steps; i++) {
    const progress = i === steps ? 1 : 1 - spring.position((duration * i) / steps) / displacement
    points.push(String(Math.round(progress * 10000) / 10000))
  }
  return { easing: `linear(${points.join(", ")})`, duration: `${duration}ms` }
}

export { springTiming }
