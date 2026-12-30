export function wrapArrayValue (value, key) {
  if (value == null) return

  return Array.isArray(value)
    ? value.map(el => (el != null && typeof el === 'object' ? el : { [key]: el }))
    : [{ [key]: value }]
}
