// Landesflagge zum Rennort (Teilstring im Streckennamen -> ISO-Ländercode)
const COUNTRY: [string, string][] = [
  ['albert park', 'AU'], ['phillip island', 'AU'], ['shanghai', 'CN'], ['suzuka', 'JP'], ['motegi', 'JP'],
  ['miami', 'US'], ['las vegas', 'US'], ['americas', 'US'], ['villeneuve', 'CA'], ['monaco', 'MC'],
  ['barcelona', 'ES'], ['madring', 'ES'], ['jerez', 'ES'], ['aragón', 'ES'], ['tormo', 'ES'],
  ['red bull ring', 'AT'], ['silverstone', 'GB'], ['spa', 'BE'], ['hungaroring', 'HU'], ['balaton', 'HU'],
  ['zandvoort', 'NL'], ['assen', 'NL'], ['monza', 'IT'], ['mugello', 'IT'], ['misano', 'IT'], ['imola', 'IT'],
  ['baku', 'AZ'], ['sepang', 'MY'], ['marina bay', 'SG'], ['rodríguez', 'MX'], ['carlos pace', 'BR'],
  ['goi', 'BR'], ['lusail', 'QA'], ['yas marina', 'AE'], ['bahrain', 'BH'], ['jeddah', 'SA'],
  ['algarve', 'PT'], ['brno', 'CZ'], ['le mans', 'FR'], ['sachsenring', 'DE'], ['chang', 'TH'],
  ['mandalika', 'ID'], ['termas', 'AR'],
]

export function flagOf(venue?: string | null): string | null {
  const v = venue?.toLowerCase() ?? ''
  const code = COUNTRY.find(([k]) => v.includes(k))?.[1]
  return code ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : null
}
