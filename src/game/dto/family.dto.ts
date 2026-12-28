// One fictional household per demo server. Private answers stay in the game.
export const family = {
  consent: false,
  shared: false,
  invited: false,
  done: false,
  notifications: false,
  familyDone: false,
  feedback: '',
}

export function validFamily(value: unknown): value is typeof family {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const input = value as Record<string, unknown>
  const keys = Object.keys(family) as (keyof typeof family)[]
  return (
    Object.keys(input).length === keys.length &&
    keys.every((key) => typeof input[key] === typeof family[key]) &&
    typeof input.feedback === 'string' &&
    ['', 'Hữu ích', 'Cần cải thiện'].includes(input.feedback)
  )
}
