// Edge Function: Streckenlayouts für alle Rennorte (Formel 1, MotoGP) in Tabelle `track`.
// Wird von Hand aufgerufen (z. B. für eine neue Saison) und holt nur Orte ohne Layout.
//   ?force=1         alle neu berechnen
//   ?venue=<text>    nur diesen Ort (Teilstring), immer neu
// Quellen (frei nutzbar):
//   1. bacinger/f1-circuits, MIT-Lizenz (fast alle F1-Strecken)
//   2. OpenStreetMap über Overpass, ODbL (© OpenStreetMap-Mitwirkende): alle übrigen
import { createClient } from 'npm:@supabase/supabase-js@2'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const GEOJSON = 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson'
// Mehrere Overpass-Server, der erste, der antwortet, gewinnt
const OVERPASS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]

type Pt = [number, number] // [lon, lat]

// Ort (Teilstring, klein) -> ID in bacinger/f1-circuits
const BACINGER: [string, string][] = [
  ['albert park', 'au-1953'], ['hermanos rodr', 'mx-1962'], ['carlos pace', 'br-1940'], ['interlagos', 'br-1940'],
  ['monza', 'it-1922'], ['baku', 'az-2016'], ['catalunya', 'es-1991'], ['monaco', 'mc-1929'],
  ['francorchamps', 'be-1925'], ['gilles villeneuve', 'ca-1978'], ['of the americas', 'us-2012'],
  ['zandvoort', 'nl-1948'], ['hungaroring', 'hu-1986'], ['las vegas', 'us-2023'], ['lusail', 'qa-2004'],
  ['losail', 'qa-2004'], ['madring', 'es-2026'], ['marina bay', 'sg-2008'], ['miami', 'us-2022'],
  ['red bull ring', 'at-1969'], ['sepang', 'my-1999'], ['shanghai', 'cn-2004'], ['silverstone', 'gb-1948'],
  ['suzuka', 'jp-1962'], ['yas marina', 'ae-2009'], ['mugello', 'it-1914'], ['algarve', 'pt-2008'],
  ['bahrain', 'bh-2002'], ['jeddah', 'sa-2021'], ['imola', 'it-1953'], ['enzo e dino', 'it-1953'],
]

// Übrige Strecken: Mittelpunkt (lat, lon) und ungefähre Länge in m, damit die richtige Schleife gewählt wird
const OSM: [string, number, number, number][] = [
  ['goi', -16.7196, -49.1925, 3835],
  ['balaton', 47.0280, 18.2150, 4075],
  ['chang international', 14.9600, 103.0850, 4554],
  ['ricardo tormo', 39.4889, -0.6290, 4005],
  ['jerez', 36.7085, -6.0340, 4423],
  ['brno', 49.2040, 16.4440, 5403],
  ['le mans', 47.9560, 0.2100, 4185],
  ['misano', 43.9620, 12.6850, 4226],
  ['motegi', 36.5330, 140.2270, 4801],
  ['aragón', 41.0780, -0.2030, 5077],
  ['mandalika', -8.8950, 116.3050, 4310],
  ['phillip island', -38.5010, 145.2340, 4448],
  ['sachsenring', 50.7920, 12.6880, 3671],
  ['assen', 52.9620, 6.5240, 4542],
]

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// Meter-Projektion um einen Bezugspunkt (genau genug für eine Rennstrecke)
function project(pts: Pt[]): [number, number][] {
  const lat0 = pts.reduce((s, p) => s + p[1], 0) / pts.length
  const k = Math.cos((lat0 * Math.PI) / 180)
  return pts.map(([lon, lat]) => [lon * 111320 * k, lat * 110540])
}

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1])

function lengthM(pts: Pt[]) {
  const m = project(pts)
  let l = 0
  for (let i = 1; i < m.length; i++) l += dist(m[i - 1], m[i])
  return Math.round(l)
}

// Douglas-Peucker
function simplify(pts: [number, number][], tol: number): [number, number][] {
  if (pts.length < 3) return pts
  const [a, b] = [pts[0], pts[pts.length - 1]]
  let max = 0, idx = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const len = Math.hypot(dx, dy)
    // Geschlossene Schleife (Anfang = Ende): Abstand zum Anfangspunkt
    const d = len < 1e-9 ? dist(p, a) : Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len
    if (d > max) { max = d; idx = i }
  }
  if (max <= tol) return [a, b]
  return [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)]
}

// SVG-Pfad im Feld 0..100 (Norden oben, zentriert)
function toPath(pts: Pt[]): string {
  const m = project(pts).map(([x, y]) => [x, -y] as [number, number])
  const xs = m.map((p) => p[0]), ys = m.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const s = 96 / Math.max(x1 - x0, y1 - y0)
  const ox = (100 - (x1 - x0) * s) / 2, oy = (100 - (y1 - y0) * s) / 2
  const n = simplify(m.map(([x, y]) => [ox + (x - x0) * s, oy + (y - y0) * s] as [number, number]), 0.25)
  return 'M' + n.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z'
}

// ---------- OpenStreetMap ----------
interface Way { id: number; nodes: number[]; geometry: { lat: number; lon: number }[]; tags?: Record<string, string> }

const skipWay = (t: Record<string, string> = {}) =>
  Object.entries(t).some(([k, v]) => /pit|karting|kart|motocross|drag|paddock|service|access_road/i.test(`${k}=${v}`)) ||
  t.area === 'yes'

// Äußere Schleife jeder Komponente (Linke-Hand-Regel), die mit passender Länge gewinnt
function bestLoop(ways: Way[], expected: number): Pt[] | null {
  const pos = new Map<number, Pt>()
  const adj = new Map<number, Set<number>>()
  const link = (a: number, b: number) => {
    if (a === b) return
    if (!adj.has(a)) adj.set(a, new Set())
    if (!adj.has(b)) adj.set(b, new Set())
    adj.get(a)!.add(b); adj.get(b)!.add(a)
  }
  for (const w of ways) {
    if (skipWay(w.tags)) continue
    w.nodes.forEach((id, i) => {
      pos.set(id, [w.geometry[i].lon, w.geometry[i].lat])
      if (i > 0) link(w.nodes[i - 1], id)
    })
  }
  // Sackgassen abschneiden
  let pruned = true
  while (pruned) {
    pruned = false
    for (const [id, s] of adj) {
      if (s.size <= 1) { for (const o of s) adj.get(o)?.delete(id); adj.delete(id); pruned = true }
    }
  }
  const k = Math.cos(((pos.values().next().value?.[1] ?? 0) * Math.PI) / 180)
  const xy = (id: number) => { const p = pos.get(id)!; return [p[0] * k, p[1]] }
  const seen = new Set<number>()
  let best: Pt[] | null = null, bestErr = Infinity
  for (const start of adj.keys()) {
    if (seen.has(start)) continue
    // Komponente einsammeln
    const comp: number[] = [], stack = [start]
    seen.add(start)
    while (stack.length) {
      const v = stack.pop()!
      comp.push(v)
      for (const w of adj.get(v)!) if (!seen.has(w)) { seen.add(w); stack.push(w) }
    }
    if (comp.length < 10) continue
    const s = comp.reduce((a, b) => (xy(b)[0] < xy(a)[0] ? b : a))
    let prevXY = [xy(s)[0] - 1, xy(s)[1]], prev = -1, v = s
    const loop: number[] = [s]
    for (let step = 0; step < 20000; step++) {
      const [vx, vy] = xy(v)
      const back = Math.atan2(prevXY[1] - vy, prevXY[0] - vx)
      let pick = -1, bestAng = Infinity
      for (const w of adj.get(v)!) {
        const [wx, wy] = xy(w)
        let ang = back - Math.atan2(wy - vy, wx - vx) // im Uhrzeigersinn ab "zurück"
        while (ang <= 1e-9) ang += 2 * Math.PI
        if (w === prev) ang = 2 * Math.PI + 1 // Umkehren nur, wenn nichts anderes geht
        if (ang < bestAng) { bestAng = ang; pick = w }
      }
      prevXY = [vx, vy]; prev = v; v = pick
      if (v === s) break
      loop.push(v)
    }
    const pts = [...loop, s].map((id) => pos.get(id)!)
    const err = Math.abs(lengthM(pts) - expected)
    if (err < bestErr) { bestErr = err; best = pts }
  }
  return best
}

// Ways einer Relation der Reihe nach zu einer Linie verketten
function chain(ways: Pt[][]): Pt[] {
  const near = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6
  let line: Pt[] = []
  for (const w of ways) {
    if (!line.length) { line = [...w]; continue }
    const end = line[line.length - 1]
    if (near(end, w[0])) line.push(...w.slice(1))
    else if (near(end, w[w.length - 1])) line.push(...[...w].reverse().slice(1))
    else if (line.length === ways[0].length && near(line[0], w[0])) line = [...line.reverse(), ...w.slice(1)]
    else if (line.length === ways[0].length && near(line[0], w[w.length - 1])) line = [...line.reverse(), ...[...w].reverse().slice(1)]
    else line.push(...w) // Lücke: trotzdem anhängen
  }
  return line
}

async function overpass(q: string): Promise<{ elements: (Way & { type: string; members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[] })[] }> {
  let last = ''
  for (const server of OVERPASS) {
    try {
      const r = await fetch(server, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'sport-tracker/1.0' },
        body: 'data=' + encodeURIComponent(q),
        signal: AbortSignal.timeout(40000),
      })
      if (r.ok) return await r.json()
      last = `${server} ${r.status}`
    } catch (e) {
      last = `${server} ${e}`
    }
  }
  throw new Error('overpass: ' + last)
}

async function osmLoop(lat: number, lon: number, expected: number): Promise<Pt[] | null> {
  // 1. Bevorzugt: Relation type=circuit (fertige Streckenvariante, z. B. "Circuit Bugatti")
  const rel = await overpass(`[out:json][timeout:60];rel(around:3000,${lat},${lon})["type"="circuit"];out geom;`)
  let best: Pt[] | null = null, bestErr = Infinity
  for (const r of rel.elements) {
    const ways = (r.members ?? []).filter((m) => m.type === 'way' && m.geometry?.length && !/pit/i.test(m.role))
      .map((m) => m.geometry!.map((g) => [g.lon, g.lat] as Pt))
    if (!ways.length) continue
    const pts = chain(ways)
    const err = Math.abs(lengthM(pts) - expected)
    if (err < bestErr) { bestErr = err; best = pts }
  }
  if (best && bestErr < expected * 0.08) return best
  // 2. Sonst: äußere Schleife aller Raceway-Wege
  const j = await overpass(`[out:json][timeout:60];way(around:2500,${lat},${lon})["highway"="raceway"];out geom;`)
  return bestLoop(j.elements.filter((e) => e.type === 'way' && e.geometry?.length), expected)
}

Deno.serve(async (req) => {
  const url = new URL(req.url)
  const force = url.searchParams.has('force')
  const only = url.searchParams.get('venue')?.toLowerCase()

  const { data: ev, error } = await db.from('event').select('venue')
    .or('id.like.f1:%,id.like.motogp:%').not('venue', 'is', null)
  if (error) return new Response(error.message, { status: 500 })
  const { data: have } = await db.from('track').select('venue')
  const done = new Set((have ?? []).map((t) => t.venue as string))
  const venues = [...new Set((ev ?? []).map((e) => e.venue as string))]
    .filter((v) => (only ? v.toLowerCase().includes(only) : force || !done.has(v)))

  let features: { properties: { id: string }; geometry: { coordinates: Pt[] } }[] | null = null
  const out: Record<string, string> = {}
  for (const venue of venues) {
    const low = venue.toLowerCase()
    try {
      let pts: Pt[] | null = null, source = ''
      const b = BACINGER.find(([k]) => low.includes(k))
      if (b) {
        features ??= (await (await fetch(GEOJSON)).json()).features
        pts = features!.find((f) => f.properties.id === b[1])?.geometry.coordinates ?? null
        source = 'bacinger/f1-circuits (MIT)'
      } else {
        const o = OSM.find(([k]) => low.includes(k))
        if (o) {
          pts = await osmLoop(o[1], o[2], o[3])
          source = 'OpenStreetMap (ODbL)'
          await sleep(1500) // Overpass schonen
        }
      }
      if (!pts || pts.length < 10) { out[venue] = 'kein Layout'; continue }
      const length_m = lengthM(pts)
      const { error: e } = await db.from('track').upsert({ venue, path: toPath(pts), length_m, source, updated_at: new Date().toISOString() })
      if (e) throw e
      out[venue] = `${source}, ${length_m} m`
    } catch (e) {
      out[venue] = 'Fehler: ' + String(e)
    }
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { 'Content-Type': 'application/json' } })
})
