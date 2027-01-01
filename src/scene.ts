import { stage, stats, rules, type World } from './world'
export const sites = [
  [3, -227, 140],
  [0, -187, 193],
  [0, -146, 232],
  [0, -106, 270],
  [0, -66, 304],
  [0, -26, 346],
  [10, -271, 103],
  [-119, -187, 44],
  [139, -146, 46],
  [-116, 126, 126],
  [108, 155, 125],
  [196, 61, 72],
]
export function landscape(c: CanvasRenderingContext2D, w: World, cut: boolean) {
  let seed = 92
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const season = Math.floor((w.day % 360) / 90),
    snow = season === 3
  const night = w.day % 60 >= 15 && w.day % 60 < 30,
    sun = w.day % 60 >= 30
  const rect = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
  }
  function line(
    x: number,
    y: number,
    a: number,
    b: number,
    color: string,
    size = 1,
  ) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.strokeStyle = color
    c.lineWidth = size
    c.stroke()
  }
  function poly(color: string, ...v: number[]) {
    c.beginPath()
    for (let i = 0; i < v.length; i += 2) c.lineTo(v[i], v[i + 1])
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function oval(x: number, y: number, r: number, h: number, color: string) {
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function wash(y: number, b: number, colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, b)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    c.fillStyle = g
    c.fillRect(-1800, y, 3600, b - y)
  }
  function pine(x: number, y: number, h: number, color: string) {
    rect(x - h * 0.014, y - h, h * 0.03, h, color)
    for (let j = 1; j <= 6; j++) {
      const a = h * (0.04 + j * 0.023),
        b = y - h + j * h * 0.145
      poly(
        color,
        x - a,
        b,
        x - a * 0.46,
        b - h * 0.16,
        x - a * 0.66,
        b - h * 0.14,
        x,
        b - h * 0.36,
        x + a * 0.72,
        b - h * 0.12,
        x + a * 0.54,
        b - h * 0.13,
        x + a,
        b,
        x,
        b - a * 0.45,
      )
      if (snow) line(x - a, b, x, b - h * 0.32, '#d7e4ea88', h * 0.016)
    }
  }
  rect(-1800, -1600, 3600, 2400, '#112539')
  wash(
    -570,
    -55,
    night
      ? ['#09132c', '#16264b', '#325478', '#c58c88']
      : sun
        ? ['#357799', '#83c5d5', '#ffefd0', '#ffdeaa']
        : ['#122946', '#405982', '#a28ca1', '#ffb18a', '#ffdfac'],
  )
  for (let i = 0; i < 320; i++)
    oval(
      rand() * 1700 - 850,
      -540 + rand() * 300,
      rand() * 0.95,
      0.68,
      '#fffae6aa',
    )
  const halo = c.createRadialGradient(-132, -337, 20, -132, -337, 100)
  halo.addColorStop(0, '#ffecb54a')
  halo.addColorStop(1, '#ffddb100')
  c.fillStyle = halo
  c.fillRect(-232, -437, 200, 200)
  oval(-132, -337, 23, 23, '#fff5cd')
  for (let i = 0; i < 68; i++) {
    const x = rand() * 1800 - 900,
      y = -310 + rand() * 165
    for (let j = 0; j < 6; j++)
      oval(x + j * 12, y + rand() * 4, rand() * 76, rand() * 3, '#ffd7bc26')
  }
  for (let k = 0; k < 5; k++) {
    const color = ['#a38c99', '#827e94', '#656f88', '#405870', '#203f50'][k]
    let y = 0
    for (let x = -1800; x < 1800; x += 1.5) {
      y = y * 0.93 + (rand() - 0.5) * 7
      const top =
        -166 +
        34 * k +
        Math.sin(x * 0.014 + k * 3) * 25 +
        Math.cos(x * 0.033 + k) * 11 +
        y -
        Math.min(65, Math.abs(x) * 0.13)
      rect(x, top, 1.7, 260, color)
      if (k === 0 && top < -200)
        line(
          x,
          top,
          x - 12,
          top + 15 + Math.sin(x * 0.19) * 7,
          '#ffded77a',
          1.8,
        )
      if (k > 1) pine(x, top + 7, rand() * 6 * k, color)
    }
    wash(-230 + k * 36, -105 + k * 29, ['#f9b9ae00', '#ffd8bc55'])
  }
  wash(-10, 630, ['#f6bb97', '#6992a6', '#274d63', '#0e2331'])
  for (let i = 0; i < 4600; i++) {
    const y = rand() * 400,
      x = rand() * 1800 - 900
    rect(
      x,
      y,
      rand() * 19,
      0.4 + rand(),
      Math.abs(x) < rand() * 160 ? '#ffc38d88' : '#e6f4f736',
    )
  }
  for (let i = 0; i < 1400; i++) {
    const y = rand() * 180,
      x = (rand() - 0.5) * (330 - y * 0.65)
    rect(
      x,
      y,
      rand() * 8,
      0.6 + rand(),
      rand() < 0.25 ? '#ffd27d96' : '#13334836',
    )
  }
  for (let i = 0; i < 450; i++)
    oval(rand() * 1700 - 850, rand() * 34, rand() * 68, rand() * 3, '#fff2dc11')
  for (const d of [-1, 1]) {
    for (let i = 0; i < 390; i++) {
      const x = 170 + rand() * 800,
        y = 18 + Math.min(46, (x - 170) * 0.25) + Math.sin(x * 0.03) * 9
      rect(x * d, y - 64, 9, 65, '#173844')
      pine(x * d, y, rand() * 55 + 16, rand() < 0.5 ? '#173743' : '#204953')
    }
  }
  poly('#102c39', -224, 1, -125, -50, 154, -44, 224, 6, 142, 24, -111, 20)
  for (let i = 0; i < 160; i++)
    pine(rand() * 372 - 186, rand() * 13 + 4, rand() * 44, '#163d41')
  // Viaduct and copper catenary
  for (let x = -1000; x < 1000; x += 44) {
    rect(x, -6, 5, 37, '#263847')
    rect(x, -24, 1, 24, '#1b2e3c')
    line(x, -24, x + 44, -24, '#34414f', 0.7)
  }
  rect(-1600, -6, 3200, 6, '#162b36')
  rect(-1600, -7, 3200, 1, '#ffca91')
  function patch(i: number) {
    const [x, y, a] = sites[i + 9],
      state = stage(w, i)
    oval(x, y, a * 0.65, 32, '#173841')
    oval(
      x,
      y - 5,
      a * 0.58,
      27,
      snow
        ? '#c4d2d7'
        : ['#98794e', '#887865', '#658456', '#487459', '#315750'][state],
    )
    if (!state) {
      c.save()
      c.beginPath()
      c.ellipse(x, y - 5, a * 0.56, 24, 0, 0, Math.PI * 2)
      c.clip()
      for (let j = -16; j <= 16; j++) {
        line(x + j * 6 - 18, y + 20, x + j * 6 + 18, y - 32, '#d7ad64', 3)
        line(x + j * 6 - 19, y + 20, x + j * 6 + 17, y - 32, '#ffe7a4', 0.7)
      }
      c.restore()
      rect(x - 22, y - 20, 14, 9, '#774b39')
      poly('#d9c6a5', x - 24, y - 20, x - 15, y - 27, x - 6, y - 20)
      rect(x - 18, y - 17, 4, 5, '#ffda79')
    }
    if (i === 1) line(x - a * 0.5, y, x + a * 0.5, y + 5, '#4e5150', 7)
    if (i === 0 && w.flood === 1) oval(x, y, 36, 13, '#85b9bf')
    for (let j = 0; j < 44; j++) {
      const px = x + (rand() - 0.5) * a,
        py = y + (rand() - 0.5) * 29
      if (state >= 2 && !(i === 0 && w.flood === 1 && Math.abs(px - x) < 34))
        pine(
          px,
          py,
          state === 4 ? 24 + rand() * 39 : state === 3 ? 8 + rand() * 16 : 4,
          season === 2 ? '#875334' : '#1a4941',
        )
    }
    if (!i && w.flood === 1 && w.day - w.land[0] >= 180)
      for (const px of [x - 8, x + 13]) {
        line(px, y + 2, px, y - 10, '#272e37')
        oval(px, y - 8, 5, 3, 'ivory')
        line(px + 3, y - 9, px + 5, y - 18, 'ivory', 2)
        line(px + 4, y - 18, px + 11, y - 18, '#ffce87')
      }
  }
  patch(2)
  for (let x = -1500; x < 1500; x += 4) {
    const y = 216 - Math.min(120, Math.abs(x) * 0.4) + 32 * Math.sin(x * 0.018)
    rect(x, y, 5, 600, '#102632')
    pine(x, y + 15, rand() * 52 + 18, '#143340')
  }
  patch(0)
  patch(1)
  for (let i = 0; i < 520; i++) {
    const x = rand() * 1800 - 900,
      y = 260 + rand() * 250 - Math.min(112, Math.abs(x) * 0.45)
    pine(x, y, rand() * 105 + 35, rand() < 0.5 ? '#0c2431' : '#102c35')
  }
  const warm = ['#ffe9a7', '#ffb05e', '#ffd57e', '#fff4ba']
  const eco = stats(w).power < stats(w).load
  function floor(site: number, kind: number) {
    const [cx, y, a] = sites[site],
      x = cx - a / 2,
      r = x + a
    const upgrade = w.upgrades.includes(site)
    poly(
      '#ddd0b5',
      x - 4,
      y - 17,
      x + 18,
      y - 25,
      r - 20,
      y - 25,
      r + 5,
      y - 17,
    )
    rect(x, y - 17, a, 35, '#233643')
    // Recessed galleries and a shaded return on the western wall.
    poly(
      '#152c40',
      x,
      y - 17,
      x + a * 0.23,
      y - 13,
      x + a * 0.23,
      y + 11,
      x,
      y + 14,
    )
    for (let j = x + 3; j < r - 4; j += 6) {
      for (let f = 0; f < 3; f++)
        rect(
          j,
          y - 15 + f * 10,
          4.7,
          7,
          rand() < (eco ? 0.23 : sun ? 0.34 : 0.68)
            ? warm[Math.floor(rand() * 4)]
            : '#507487',
        )
    }
    rect(x, y - 16, a * 0.23, 31, '#151d3399')
    for (let j = 0; j < 3; j++) {
      rect(x, y - 16 + j * 10, a, 2, '#0e2035aa')
      rect(x + 3, y - 9 + j * 10, a - 5, 1, '#ffe2a34a')
    }
    for (let j = 0; j < 8; j++) {
      const pos = x + rand() * (a - 9)
      rect(pos, y - 15, rand() * 9, 26, '#14283b52')
    }
    rect(x, y + 5, a, 4, '#ffbf6138')
    for (let j = x; j < r; j += a / 5) {
      rect(j, y - 18, 3, 36, '#bac0b7')
      rect(j + 3, y - 18, 2, 36, '#58616a')
    }
    rect(x - 5, y + 12, a + 10, 7, '#485662')
    rect(x - 6, y + 11, a + 12, 4, snow ? 'white' : '#d7cdb9')
    rect(x - 5, y + 15, a + 10, 1.3, upgrade ? '#80ffb9' : '#ee985d')
    if (cut) {
      rect(
        x + 3,
        y - 16,
        a - 6,
        29,
        ['#467765', '#315e5c', '#985a41', '#34556c', '#665049', '#4a6876'][
          kind
        ],
      )
      rect(x + 3, y + 8, a - 6, 3, '#ffe7ab')
      for (let j = x + 7; j < r - 10; j += 22) {
        rect(j, y - 13, 1, 21, '#172a39')
        rect(j + 2, y - 13, 16, 2, '#ffecb3')
        rect(j + 4, y, 12, 7, kind === 3 ? '#7cd6ef' : '#b18160')
        if (kind === 2) rect(j + 4, y - 6, 7, 5, '#ffcd89')
      }
    }
    for (let j = x; j < r; j += 5) {
      if (kind === 0 || kind === 1 || rand() < 0.17 || upgrade) {
        const h = rand() * 9 + 4
        oval(
          j,
          cut ? y + 3 - h / 2 : y - 19 - h / 2,
          4,
          h * 0.58,
          rand() < 0.5 ? '#224e44' : season === 2 ? '#da813c' : '#609463',
        )
      }
    }
    if (!cut) {
      for (const side of [-1, 1]) {
        const edge = cx + side * (a / 2 - 5)
        line(edge, y - 19, edge, y - 33, '#493830', 1.5)
        for (let n = 0; n < 16; n++)
          oval(
            edge + rand() * 12 - 6,
            y - 27 - rand() * 10,
            rand() * 4,
            rand() * 5,
            rand() < 0.4 ? '#597849' : '#244d44',
          )
      }
      rect(x - 4, y + 9, a + 8, 1, '#c4c0ac')
      for (let u = x; u < r; u += 8) rect(u, y + 6, 0.6, 5, '#424d52')
      rect(x - 4, y + 6, a + 8, 0.7, '#ffd3a0')
    }
    if (kind === 1 || kind === 0) {
      for (let j = x; j < r - 8; j += 10) {
        poly('#9de5d44a', j, y - 17, j + 5, y - 30, j + 10, y - 17)
        line(j, y - 17, j + 5, y - 30, '#f8eaca')
        line(j + 5, y - 30, j + 10, y - 17, '#e7d4be')
      }
    }
    if (kind === 3 && site >= 6)
      for (const j of [x + 9, r - 9]) {
        line(j, y - 18, j, y - 51, '#fff5d9', 2)
        for (let i = 0; i < 3; i++)
          line(
            j,
            y - 51,
            j + 16 * Math.sin(i * 2.094),
            y - 51 + 16 * Math.cos(i * 2.094),
            '#fff5d9',
            2,
          )
      }
    if (site >= 6 || upgrade) {
      rect(
        x + 4,
        y - 12,
        9,
        19,
        ['#57c784', '#93d56e', '#ee8655', '#78dcfc', '#cc946b', '#bfccfe'][
          kind
        ],
      )
      if (kind === 5) rect(x, y + 5, a, 3, '#96d9ff')
    }
  }
  for (let i = 5; i >= 0; i--) floor(i, i)
  for (const x of [-53, 48]) {
    rect(x, -250, 10, 242, '#233645')
    rect(x, -248, 2, 240, '#c67b4c')
    rect(x + 8, -248, 1, 240, '#ffdf95')
  }
  for (let i = 0; i < 3; i++) {
    const [x, y, a] = sites[6 + i]
    if (i < w.slots.length) {
      floor(i + 6, w.slots[i])
      continue
    }
    if (i > w.slots.length) break
    for (let j = x - a / 2; j <= x + a / 2; j += a / 4) {
      line(j, y - 17, j, y + 21, '#505363', 2)
      if (j < x + a / 2) line(j, y + 19, j + a / 4, y - 16, '#ba8565', 1.8)
    }
    rect(x - a / 2, y - 18, a, 2, '#ffd49e')
    rect(x - a / 2, y + 17, a, 4, '#e7d2a9')
  }
  line(-36, -247, -36, -320, '#363645', 2)
  line(-36, -320, -20, -248, '#564956')
  oval(-36, -320, 2, 2, '#ff663c')
  if (night) rect(-1800, -10, 3600, 800, '#07193355')
  if (!cut && !sun) {
    c.globalCompositeOperation = 'screen'
    for (let i = 0; i < 48; i++) {
      const y = -rand() * 227 - 12,
        x = (rand() - 0.5) * (320 + y * 0.72)
      const glow = c.createRadialGradient(x, y, 0, x, y, 17)
      glow.addColorStop(0, '#ff992d77')
      glow.addColorStop(1, '#ff8b1800')
      c.fillStyle = glow
      c.fillRect(x - 17, y - 17, 34, 34)
    }
    c.globalCompositeOperation = 'source-over'
  }
}
export function animate(
  c: CanvasRenderingContext2D,
  w: World,
  t: number,
  cut: boolean,
) {
  const box = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
  }
  for (const x of [-50, 51])
    box(x, -135 + Math.sin(t * 0.6 + x) * 102, 5, 11, '#fff6b8')
  for (let j = 0; j < 5; j++) {
    const x = ((t * 39) % 760) - 70 - j * 32
    box(x, -17, 30, 9, '#e1ceb5')
    box(x, -18, 30, 2, '#c15e36')
    box(x + 28, -13, 2, 2, '#fff093')
    box(x, -12, 30, 2, '#ac593a')
    for (let a = 1; a < 29; a += 5) box(x + a, -16, 4, 3, '#ffec97')
  }
  for (let i = 0; i < 6 + w.slots.length; i++) {
    const [x, y, a] = sites[i]
    for (let j = 0; j < 5; j++) {
      const pos = x + Math.sin(j * 19 + t * 0.12 + i) * (a * 0.42),
        py = y + (cut ? 7 : 10)
      box(pos, py - 6, 2, 6, '#142933')
      box(pos, py - 7, 2, 2, '#ffe2ac')
    }
  }
  if (w.job) {
    const [x, y, a] = sites[w.job.site]
    box(
      x - a / 2,
      y + 15 - 32 * (1 - w.job.left / rules.build),
      a,
      32 * (1 - w.job.left / rules.build),
      '#df9045b0',
    )
    for (let i = -1; i <= 1; i++)
      box(x + i * a * 0.45, y - 40, 2, 57, '#ffbf57')
    box(x - a * 0.5, y - 39, a, 3, '#ffc567')
    box(x + Math.sin(t) * a * 0.4, y - 38, 1, 24, '#40281d')
  }
}
