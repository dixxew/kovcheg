import { base, projects, rules, type World } from './world'

export const rooms = [
  ['Сосновая роща', 'Пруд', 'Оранжерея'],
  ['Рассада', 'Гидропоника', 'Сбор урожая'],
  ['Квартиры', 'Школа', 'Столовая'],
  ['Генераторы', 'Аккумуляторы', 'Диспетчерская'],
  ['Ремонт', 'Сборочный цех', 'Склад'],
  ['Вокзал', 'Платформа', 'Депо'],
]
export const floorOf = (site: number) => [6, 5, 4, 3, 2, 1, 7, 5, 4][site]
export function level(w: World, n: number) {
  const site = n === 7 ? 6 : 6 - n
  const kind = site < 6 ? site : (w.slots[0] ?? -1)
  const name = (i: number) =>
    w.job?.site === i
      ? 'Стройка · ' + projects[w.job.kind][0]
      : i < 6
        ? base[i]
        : (projects[w.slots[i - 6]]?.[0] ?? 'Свободная терраса')
  const wing = n === 5 ? 7 : n === 4 ? 8 : -1
  const annex = wing > 0 && wing <= 6 + w.slots.length ? wing : -1
  const sectors = (kind < 0 ? [name(site)] : rooms[kind]).map(
    (title, index) => ({ title, site, index, kind }),
  )
  if (annex !== -1)
    sectors.push({
      title: name(annex),
      site: annex,
      index: 3,
      kind: w.slots[annex - 6] ?? -1,
    })
  return { site, title: name(site), sectors }
}
export type LayerState = { solo: number; hidden: Set<number>; angle: number }
export function visible(state: LayerState) {
  return [1, 2, 3, 4, 5, 6, 7].filter((n) =>
    state.solo ? n === state.solo : !state.hidden.has(n),
  )
}
type Point = [number, number]
type Hit = { floor: number; sector: number; points: Point[] }
export function pick(hits: Hit[], x: number, y: number) {
  return hits.findLast(({ points }) =>
    points.every(([a, b], i) => {
      const [u, v] = points[(i + 1) % points.length]
      return (u - a) * (y - b) - (v - b) * (x - a) >= -0.01
    }),
  )
}
const colors = [
  '#8fc96d',
  '#49c3a0',
  '#f59e70',
  '#56c9ed',
  '#eab562',
  '#91a3e6',
  '#ffd077',
]
export function renderCut(
  c: CanvasRenderingContext2D,
  w: World,
  state: LayerState,
  time: number,
) {
  const hits: Hit[] = []
  const solo = !!state.solo
  const tilt = solo ? 0.59 : 0.265
  const angle = (state.angle * Math.PI) / 180
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const height = Math.sqrt(1 - tilt * tilt)
  function face(points: Point[], color: string, stroke = '') {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = color
    c.fill()
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = 0.85
      c.stroke()
    }
  }
  const floors = visible(state)
  for (const n of floors) {
    const { site, sectors } = level(w, n)
    const center = (4 - n) * 82 * (solo ? 0 : 1)
    const width = 324 - (n - 1) * 21,
      depth = 112
    function project(x: number, y: number, z: number): Point {
      return [
        x * cos - y * sin,
        center + (x * sin + y * cos) * tilt - z * height,
      ]
    }
    function plane(x: number, y: number, z: number, a: number, b: number) {
      return [
        project(x, y, z),
        project(x + a, y, z),
        project(x + a, y + b, z),
        project(x, y + b, z),
      ]
    }
    function box(
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      h: number,
      top: string,
      front = '#415369',
      side = '#22374c',
    ) {
      const p = plane(x, y, z, a, b),
        q = plane(x, y, z + h, a, b)
      const l = sin > 0 ? 1 : 3,
        r = (l + 1) % 4
      face([p[l], p[r], q[r], q[l]], side)
      face([p[2], p[3], q[3], q[2]], front)
      face(q, top)
    }
    const left = -width / 2
    const lit = w.upgrades.includes(site)
    box(left, -56, -14, width, depth, 11, '#627785', '#344659', '#172d42')
    box(
      left,
      -56,
      -6,
      width,
      depth,
      2,
      '#947048',
      lit ? '#85ffbd' : '#ffb661',
      '#b37042',
    )
    box(
      left - 2,
      -58,
      -3,
      width + 4,
      depth + 4,
      4,
      '#e2dac6',
      '#bfc9bf',
      '#8397a1',
    )
    for (let x = left + 5; x < width / 2 - 5; x += 9)
      box(x, 56, -12, 5, 1, 3, '#ccc0a7', '#ffdb8d')
    // Place the floors in world coordinates, then draw furnishings from back to front.
    const objects: { depth: number; draw: () => void }[] = []
    function add(x: number, y: number, draw: () => void) {
      objects.push({ depth: x * sin + y * cos, draw })
    }
    const sectorWidth = (width - 12) / sectors.length
    for (const [i, sector] of sectors.entries()) {
      const { kind, site: id, index } = sector
      const x = left + 6 + i * sectorWidth,
        a = sectorWidth - 3
      const accent = colors[kind] ?? colors[6]
      const points = plane(x, -51, 1, a, 102)
      face(points, '#344e5b')
      face(points, accent + '55', accent)
      hits.push({ floor: n, sector: i, points })
      box(x, -51, 1, a, 3, 22, '#f8e6bf', '#263e50')
      for (let j = 3; j < a - 6; j += 9)
        box(
          x + j,
          -48,
          5,
          6,
          1,
          13,
          '#fff0c1',
          (j + n) % 4 ? '#ffd691' : '#8dc6dd',
        )
      box(x, -51, 23, a, 4, 2, '#fff6dc', accent)
      box(x, 42, 1, a, 6, 1, accent)
      const job = w.job?.site === id ? w.job : null
      if (kind < 0 || job) {
        for (const u of [x + 3, x + a - 5])
          for (const v of [-40, 32])
            box(u, v, 1, 3, 3, 28, '#ffe19d', '#dc9959')
        for (const v of [-40, 32])
          box(x + 3, v, 27, a - 5, 3, 2, '#ffe19d', '#cb8649')
        for (let u = 0; u < a - 10; u += 14)
          face(plane(x + u, 0, 2, 8, 4), '#f5c061')
        if (job)
          box(
            x + 5,
            -30,
            2,
            a - 10,
            52,
            22 * (1 - job.left / rules.build),
            '#ffda82',
            '#db9750',
          )
        continue
      }
      const count = Math.max(2, Math.floor(a / 21))
      for (let j = 0; j < count; j++)
        for (let row = 0; row < 3; row++) {
          const u = x + 3 + (j * (a - 5)) / count,
            v = -40 + row * 24,
            b = (a - 5) / count - 3
          add(u, v, () => {
            face(plane(u + 2, v + 3, 1, b, 18), '#10253555')
            if (kind === 0) {
              if (index === 1) {
                box(u - 2, v, 2, b + 3, 24, 1, '#58c2c7')
                face(plane(u + 3, v + 4, 3, 7, 2), '#bbf9ff')
                return
              }
              box(u, v, 1, b, 17, 4, '#63874d', '#45675c')
              const [px, py] = project(
                u + b / 2,
                v + 8,
                15 + ((row + j) % 3) * 3,
              )
              box(u + b / 2, v + 8, 4, 2, 2, 13, '#835838', '#775438')
              for (let k = 0; k < 3; k++) {
                c.beginPath()
                c.arc(px - k * 1.6, py - k * 2, 9 - k, 0, Math.PI * 2)
                c.fillStyle = [
                  '#20664b',
                  '#45915a',
                  index === 2 ? '#f2b667' : '#90c967',
                ][k]
                c.fill()
              }
            } else if (kind === 1) {
              box(u, v, 1, b, 19, 6, '#244b42', '#d1d8b8')
              for (let k = 0; k < 3; k++)
                box(
                  u + 1,
                  v + 2 + k * 6,
                  7,
                  b - 2,
                  4,
                  index === 0 ? 1 : 4,
                  index === 2 ? '#deb64b' : '#9ddd69',
                  '#368558',
                )
              if (index === 1) box(u, v, 11, 2, 19, 2, '#90eeff')
            } else if (kind === 2) {
              box(u, v, 1, b, 16, 6, '#f5d6a5', '#af6d51')
              if (index === 0) {
                box(u, v, 7, b, 5, 3, '#fff7dd')
                box(u, v + 8, 7, b, 7, 1, '#df805e')
              } else {
                box(u + 3, v + 16, 1, 6, 5, 5, '#ffb877')
                if (index === 1) box(u + 2, v + 3, 7, 7, 6, 1, '#f8fffa')
                else {
                  box(u + 3, v + 3, 7, 5, 5, 1, '#ffffff')
                  box(u + 10, v + 4, 7, 3, 3, 4, '#6eb585')
                }
              }
            } else if (kind === 3) {
              const h = index === 2 ? 7 : 13 + 4 * (j % 2)
              box(u, v, 1, b, 16, h, '#90adbe', '#325064')
              box(u + 2, v + 2, h + 1, b - 4, 10, 2, '#6ceaff')
              box(u + 2, v + 16, 4, b - 4, 1, 2, '#acf7ff', '#53e0ff')
            } else if (kind === 4) {
              box(u, v, 1, b, 16, 9, '#d29254', '#885139')
              box(
                u + 2,
                v + 2,
                10,
                b - 5,
                9,
                index === 2 ? 6 : 3,
                '#ffce83',
                '#314450',
              )
            } else {
              box(u - 3, v, 1, b + 3, 3, 1, '#182a3d')
              if (index === 0) {
                if (row === 0) box(u, v, 2, b, 14, 16, '#e5af72', '#735845')
                else if (row === 1) box(u, v, 2, b, 6, 5, '#f1c894', '#c47a4e')
              } else if (row === 1) {
                box(u - 2, v, 2, b + 2, 14, 12, '#e4e6d8', '#df7747')
                box(u, v + 14, 6, b - 2, 1, 6, '#374f5d', '#243c50')
              }
            }
          })
        }
      for (let j = 0; j < 3; j++) {
        const u =
            x +
            6 +
            (a - 12) * (0.5 + 0.43 * Math.sin(time * 0.6 + j * 2 + n + i)),
          v = 36 + j
        add(u, v, () => {
          box(u, v, 1, 3, 3, 7, '#ebad79', j === 1 ? '#e68d52' : '#152b43')
          box(u, v, 8, 3, 3, 3, '#ffe6b7', '#eabe92')
        })
      }
    }
    objects.sort((a, b) => a.depth - b.depth).forEach((o) => o.draw())
    if (solo)
      for (let i = 0; i < sectors.length; i++) {
        const [px, py] = project(left + 6 + (i + 0.5) * sectorWidth, 0, 21)
        hits.push({
          floor: n,
          sector: i,
          points: [
            [px - 16, py - 16],
            [px + 16, py - 16],
            [px + 16, py + 16],
            [px - 16, py + 16],
          ],
        })
        c.beginPath()
        c.arc(px, py, 12, 0, Math.PI * 2)
        c.fillStyle = '#102639'
        c.fill()
        c.strokeStyle = '#ffdfa3'
        c.lineWidth = 1.5
        c.stroke()
        c.fillStyle = '#fff5d5'
        c.font = 'bold 14px sans-serif'
        c.textAlign = 'center'
        c.fillText(String(i + 1), px, py + 5)
      }
    if (!solo) {
      const [x, y] = project(left, 56, 0)
      c.strokeStyle = '#bad9ed66'
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(-181, center)
      c.lineTo(x, y)
      c.stroke()
      c.fillStyle = '#dcf3fa'
      c.font = 'bold 16px sans-serif'
      c.textAlign = 'center'
      c.fillText('0' + n, -197, center + 5)
    }
  }
  return hits
}
