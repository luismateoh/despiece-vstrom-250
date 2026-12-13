/** Accent-insensitive lowercase: "catalogo" matches "Catálogo". Keeps string length for highlighting. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}
