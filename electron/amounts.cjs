// Only return monetary candidates, never full OCR lines or identifiers.
function amounts(lines) {
  const values = new Set()
  for (const line of lines) {
    const matches = line.matchAll(/(?<![\d.,/−-])(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d{1,12})[.,]\d{2}(?!\d|[.,/]\d|\s*%)/g)
    for (const match of matches) {
      if (/[−-]\s*$/.test(line.slice(0, match.index))) continue
      values.add(match[0].replace(/\s/g, '').replace(',', '.'))
    }
  }
  return [...values].slice(0, 40)
}
module.exports = { amounts }
