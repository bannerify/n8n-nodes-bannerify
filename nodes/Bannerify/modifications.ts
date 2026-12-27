/** The Modifications JSON of the node as the array of the API, which reads `value` by the type of the layer. */
export const parseModifications = (input: unknown): unknown[] => {
  if (typeof input === "string") return input.trim() ? parseModifications(JSON.parse(input)) : []
  if (Array.isArray(input)) return input
  if (!input || typeof input !== "object") return []

  return Object.entries(input).map(([name, value]) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? { name, ...value }
      : { name, value },
  )
}
