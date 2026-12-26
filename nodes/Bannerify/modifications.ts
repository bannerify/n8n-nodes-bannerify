export const parseModifications = (value: unknown) => {
  if (value === undefined || value === null || value === "") return []
  if (Array.isArray(value)) return value

  if (typeof value !== "string") {
    if (typeof value !== "object") return []

    return Object.entries(value as Record<string, unknown>).map(([name, fieldValue]) => {
      if (fieldValue && typeof fieldValue === "object" && !Array.isArray(fieldValue)) {
        return { name, ...(fieldValue as Record<string, unknown>) }
      }
      return { name, text: String(fieldValue ?? "") }
    })
  }

  if (!value.trim()) return []

  const parsed = JSON.parse(value) as unknown
  if (Array.isArray(parsed)) return parsed
  if (!parsed || typeof parsed !== "object") return []

  return Object.entries(parsed as Record<string, unknown>).map(([name, fieldValue]) => {
    if (fieldValue && typeof fieldValue === "object" && !Array.isArray(fieldValue)) {
      return { name, ...(fieldValue as Record<string, unknown>) }
    }
    return { name, text: String(fieldValue ?? "") }
  })
}
