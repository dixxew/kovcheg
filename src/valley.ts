import * as T from 'three'
import { stage, type World } from './world'

export const plots = [
  [-24, 32],
  [19, 33],
  [29, -10],
]
export function valleyKey(w: World) {
  return [
    Math.floor((w.day % 360) / 90),
    ...w.land.map((_, i) => stage(w, i)),
    w.farms.join(','),
    w.job && w.job.site >= 9 ? w.job.site : null,
    w.flood,
    w.day - w.land[0] >= 180,
  ].join('/')
}

// Reuse the same small set of meshes for the whole watershed.
export function makeValley(
  w: World,
  region = -1,
  sites: boolean[] = [],
  nature = 0,
) {
  const root = new T.Group()
  const parts = {
    block: new T.BoxGeometry(),
    rock: new T.DodecahedronGeometry(1),
    fir: new T.ConeGeometry(1, 1, 7),
    cylinder: new T.CylinderGeometry(1, 1, 1, 10),
  }
  const batches = new Map<
    keyof typeof parts,
    { matrix: T.Matrix4; color: T.Color }[]
  >()
  const dummy = new T.Object3D()
  function add(
    part: keyof typeof parts,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    tint: number,
    angle = 0,
    roll = 0,
  ) {
    dummy.position.set(x, y, z)
    dummy.scale.set(a, b, d)
    dummy.rotation.set(0, angle, roll)
    dummy.updateMatrix()
    if (!batches.has(part)) batches.set(part, [])
    batches
      .get(part)!
      .push({ matrix: dummy.matrix.clone(), color: new T.Color(tint) })
  }
  if (region >= 0 && region < biomes.length)
    landscape(add, region, sites, T.MathUtils.clamp(nature / 100, 0, 1))
  else legacyLandscape(w, add)
  // The line loops past the southern side of the city.
  for (let x = -110; x < 110; x += 5)
    add('block', x, 0.15, 23, 0.72, 2.8, 1.12, 0x8e9da1)
  add('block', 0, 1.53, 23, 230, 0.48, 1.5, 0x586673)
  for (const z of [22.42, 23.58])
    add('block', 0, 1.86, z, 230, 0.13, 0.14, 0xdedbc8)
  const material = new T.MeshStandardMaterial({ roughness: 0.88 })
  for (const [key, batch] of batches) {
    const mesh = new T.InstancedMesh(parts[key], material, batch.length)
    batch.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    mesh.receiveShadow = true
    mesh.castShadow = key !== 'block'
    root.add(mesh)
  }
  const train = new T.Group()
  for (let j = 0; j < 4; j++)
    for (const [h, y, col] of [
      [1.45, 2.68, 0xffefd2],
      [0.64, 2.89, 0x1e475b],
      [0.19, 2.41, 0xe67931],
    ]) {
      const mesh = new T.Mesh(
        parts.block,
        new T.MeshStandardMaterial({ color: col }),
      )
      mesh.scale.set(4.5, h, 1.55 + (y === 2.68 ? 0 : 0.04))
      mesh.position.set(-j * 4.82, y, 23)
      train.add(mesh)
    }
  root.add(train)
  return { root, train }
}

type Place = (
  part: 'block' | 'rock' | 'fir' | 'cylinder',
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: number,
  yaw?: number,
  roll?: number,
) => void

function legacyLandscape(w: World, add: Place) {
  const season = Math.floor((w.day % 360) / 90)
  const winter = season === 3
  let seed = 942
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function pine(x: number, z: number, size: number) {
    const tint = winter
      ? 0xcadfe0
      : season === 2 && random() > 0.56
        ? 0xc5893e
        : [0x296956, 0x32755b, 0x578350, 0x295a4a][Math.floor(random() * 4)]
    add('cylinder', x, 0, z, 0.16 * size, 2.4 * size, 0.16 * size, 0x624737)
    for (let j = 0; j < 3; j++)
      add(
        'fir',
        x,
        (1.2 + j * 1.1) * size,
        z,
        (1.42 - 0.28 * j) * size,
        2.9 * size,
        (1.42 - 0.28 * j) * size,
        tint,
        random() * 2,
      )
  }
  const river = (x: number) =>
    12 + Math.sin(x * 0.066) * 6 - 41 * Math.exp(-((x + 7) ** 2) / 850)
  add(
    'block',
    0,
    -2.4,
    0,
    410,
    3,
    410,
    winter ? 0xe0ebec : [0x84a660, 0x94af54, 0xad984f][season],
  )
  for (let x = -140; x <= 140; x++) {
    const z = river(x),
      a = Math.atan((river(x - 1) - river(x + 1)) / 2)
    add('block', x, -0.87, z, 2, 0.14, 10, 0x9bc7b6, a)
    add('block', x, -0.76, z, 2, 0.12, 8.5, winter ? 0x9bd6dc : 0x419fae, a)
    add(
      'block',
      x,
      -0.68,
      z + random() * 6 - 3,
      random() * 2,
      0.03,
      0.12,
      0x95dce0,
      a,
    )
    if (random() < 0.7)
      add(
        'rock',
        x,
        -0.68,
        z + (random() > 0.5 ? 4.6 : -4.6),
        0.75,
        0.65,
        0.68,
        0x888f81,
      )
  }
  if (w.flood === 1) {
    for (let j = 0; j < 45; j++) {
      const z = 32 - j,
        x = -24 - 10 * Math.sin((j / 45) * Math.PI) - j * 0.13
      add('rock', x, -0.74, z, 2.1, 0.14, 2.1, 0x52bbca)
    }
  }
  for (let i = 0; i < 5000; i++) {
    const x = random() * 245 - 122,
      z = random() * 245 - 122
    if (
      Math.hypot(x, z) < 22 ||
      Math.abs(z - river(x)) < 6 ||
      Math.abs(z - 23) < 2.5 ||
      plots.some(([u, v]) => Math.abs(x - u) < 11 && Math.abs(z - v) < 9)
    )
      continue
    if (Math.hypot(x, z) > 65 && i % 5 === 0) {
      const h = 7 + random() * 16
      add('rock', x, -4, z, 10, h, 11, winter ? 0xb5c6cf : 0x6a8684, random())
    } else pine(x, z, 0.48 + random() * 1.14)
  }
  for (const [i, [x, z]] of plots.entries()) {
    const s = stage(w, i)
    add(
      'block',
      x,
      -0.7,
      z,
      18,
      0.54,
      13,
      s === 0 ? 0xad813a : s === 1 ? 0xad9870 : 0x7d9e53,
    )
    if (s === 0) {
      for (let j = 0; j < 11; j++)
        add(
          'block',
          x - 8 + j * 1.57,
          -0.16,
          z,
          1.08,
          0.64,
          12,
          winter ? 0xe0dfc3 : 0xf6c759,
        )
      add('block', x - 6, 0.89, z - 4, 4, 2.7, 3, 0xe0cd9d)
      add('block', x - 6, 2.4, z - 4, 4.6, 0.6, 3.8, 0xac5739)
    }
    if (w.farms.includes(i) || w.job?.site === i + 9) {
      // A compact greenhouse on the edge leaves the plot free to rewild.
      const built = w.farms.includes(i)
      const edge = z + (i === 2 ? -6 : 6)
      add('block', x, -0.1, edge, 8, 0.9, 3, 0xf4d39c)
      if (built) add('block', x, 1.1, edge, 7.8, 1.7, 2.8, 0x52cdb1)
      for (let j = -4; j <= 4; j += 2) {
        for (const side of [-1, 1])
          add('block', x + j, 1, edge + side * 1.45, 0.16, 2, 0.15, 0xffedcd)
        add('block', x + j, 2, edge, 0.16, 0.18, 3, 0xffedcd)
      }
    }
    if (i === 1) {
      add('block', x, -0.3, z, 18, 0.4, 2, 0x5c6660)
      for (let j = -8; j < 9; j += 3)
        add('block', x + j, -0.085, z, 1, 0.05, 0.13, 0xdbc391)
    }
    if (i === 0 && w.flood === 1) {
      add('rock', x, -0.38, z, 7, 0.28, 4.9, 0x52bbca)
      if (w.day - w.land[0] >= 180)
        for (const d of [-1, 1]) {
          add('cylinder', x + d * 2, 0.48, z, 0.055, 1.3, 0.055, 0x5c5b40)
          add('rock', x + d * 2, 1.1, z, 0.8, 0.41, 0.42, 0xfffcf4)
          add('cylinder', x + d * 2 + 0.48, 1.58, z, 0.13, 1.1, 0.13, 0xfffcf4)
          add('rock', x + d * 2 + 0.52, 2.18, z, 0.28, 0.22, 0.21, 0xfffcf4)
          add('rock', x + d * 2 + 0.97, 2.18, z, 0.45, 0.06, 0.09, 0xef952d)
        }
    }
    if (s >= 2)
      for (let j = 0; j < 45; j++) {
        const u = random() * 17 - 8.5,
          v = random() * 12 - 6
        if (!i && w.flood === 1 && Math.hypot(u, v * 1.4) < 7) continue
        if (Math.abs(u) < 4.5 && (i === 2 ? -v : v) > 4) continue
        if (s === 2)
          add('rock', x + u, -0.28, z + v, 0.53, 0.77, 0.53, 0xa9c95e)
        else
          pine(x + u, z + v, (s === 3 ? 0.43 : 1.3) * (0.72 + random() * 0.5))
      }
  }
}

// Dry ground, restored ground, shore, water, outcrop and two canopy tones.
const biomes = [
  [0xb69b69, 0x86a75b, 0xd4b983, 0x3799af, 0x827e6c, 0x235c49, 0x568544],
  [0x9ca486, 0x84b580, 0xefd498, 0x278cb9, 0x747f89, 0x2a7761, 0x83a937],
  [0x877e78, 0x869273, 0xaba8a1, 0x538da2, 0x656675, 0x254858, 0x466e61],
  [0xd98b52, 0xe9b86d, 0xffe6af, 0x53c1bf, 0xa45536, 0x638934, 0x96a336],
  [0xc2d6e0, 0xe2f3fc, 0x86bed0, 0x306d9b, 0x8db5cb, 0x38677a, 0xb9d7d2],
  [0x788267, 0x69a34c, 0xb2b26c, 0x237f7d, 0x546957, 0x176750, 0x68a932],
]

function landscape(
  add: Place,
  region: number,
  sites: boolean[],
  growth: number,
) {
  const [dry, grass, shore, water, stone, dark, light] = biomes[region]
  const lake = region === 1,
    alpine = region === 2,
    desert = region === 3,
    ice = region === 4,
    delta = region === 5
  const mix = (a: number, b: number, t: number) =>
    new T.Color(a).lerp(new T.Color(b), t).getHex()
  const soil = mix(dry, grass, growth)
  const blue = mix(water, 0x4fced0, growth * 0.4)
  add('block', 0, -2.4, 0, 410, 3, 410, soil)

  // Each sample has its own sequence so existing trees stay put as land recovers.
  let seed = 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pools = lake
    ? [
        [-46, 22, 26, 34],
        [46, -15, 25, 28],
        [14, 53, 38, 21],
        [-10, -63, 54, 38],
      ]
    : ice
      ? [
          [-59, -35, 38, 82],
          [68, 0, 46, 89],
          [0, -78, 80, 56],
        ]
      : desert
        ? [
            [-40, -26, 19, 13],
            [39, 38, 22, 15],
            [6, -66, 27, 21],
          ]
        : delta
          ? [
              [-26, 38, 19, 13],
              [32, -15, 13, 14],
            ]
          : []
  const channels =
    lake || ice || desert
      ? []
      : [
          (x: number) =>
            12 + Math.sin(x * 0.066) * 6 - 41 * Math.exp(-((x + 7) ** 2) / 850),
        ]
  if (delta)
    channels.push(
      (x) => 32 + 7 * Math.sin(x * 0.11) - 0.14 * x,
      (x) => -37 + 9 * Math.sin(x * 0.105) + 0.11 * x,
    )
  const width = alpine ? 2.4 : delta ? 5.3 : 4.3
  pools.forEach(([x, z, a, b], i) => {
    const y = -0.83 + i * 0.02
    add('cylinder', x, y, z, a + 2, 0.1, b + 2, shore)
    add('cylinder', x, y + 0.07, z, a, 0.13, b, desert ? 0xfbe9c3 : blue)
    for (let j = 0; j < 56; j++) {
      const t = random() * Math.PI * 2,
        r = Math.sqrt(random()) * 0.87
      add(
        'block',
        x + Math.sin(t) * a * r,
        y + 0.14,
        z + Math.cos(t) * b * r,
        0.6 + random() * 3,
        0.025,
        0.16,
        desert ? 0xfff9eb : 0x93d9e3,
      )
    }
  })
  channels.forEach((river, i) => {
    for (let x = -148; x <= 148; x++) {
      const z = river(x),
        y = -0.82 + i * 0.025
      const angle = Math.atan((river(x - 1) - river(x + 1)) / 2)
      add('block', x, y, z, 2.4, 0.12, width * 2 + 2, shore, angle)
      add('block', x, y + 0.09, z, 2.4, 0.12, width * 2, blue, angle)
      add(
        'block',
        x,
        y + 0.16,
        z + (random() - 0.5) * width * 1.5,
        0.4 + random() * 2,
        0.03,
        0.12,
        0x90d5d5,
        angle,
      )
    }
  })
  function tree(x: number, z: number, s: number, y = -0.87) {
    const color = random() > 0.5 ? dark : light
    add('cylinder', x, y + s * 1.35, z, s * 0.16, s * 2.8, s * 0.16, 0x644435)
    if (desert) {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3
        add(
          'rock',
          x + Math.cos(a) * s,
          y + s * 2.8,
          z - Math.sin(a) * s,
          1.35 * s,
          0.25 * s,
          0.45 * s,
          j % 2 ? dark : light,
          a,
          -0.3,
        )
      }
    } else if (lake || delta) {
      for (const k of [-1, 1]) {
        add(
          'rock',
          x + k * s * 0.67,
          y + (3 + 0.34 * k) * s,
          z,
          1.73 * s,
          1.48 * s,
          1.64 * s,
          k === 1 ? color : dark,
        )
        if (delta)
          add(
            'block',
            x + k * s * 0.49,
            y + s * 0.8,
            z,
            0.21 * s,
            2 * s,
            0.21 * s,
            0x644435,
            0,
            k * 0.56,
          )
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const r = (1.42 - j * 0.3) * s
        add(
          'fir',
          x,
          y + (2 + 1.05 * j) * s,
          z,
          r,
          2.9 * s,
          r,
          ice && j > 0 ? 0xf5ffff : color,
          j * 0.51,
        )
      }
    }
  }
  for (let i = 0; i < 4200; i++) {
    seed = (Math.imul(i + 317, i + 593) * 48271 + region * 1177) % 2147483647
    const x = random() * 236 - 118,
      z = random() * 236 - 118
    const r = Math.hypot(x, z)
    if (
      r < 20.5 ||
      (Math.abs(x + 32) < 9 && Math.abs(z - 6) < 10) ||
      Math.abs(z - 23) < 2.4 ||
      plots.some(([u, v]) => Math.abs(x - u) < 10.2 && Math.abs(z - v) < 8)
    )
      continue
    const wet =
      pools.some(([u, v, a, b]) => Math.hypot((x - u) / a, (z - v) / b) < 1) ||
      channels.some((f) => Math.abs(f(x) - z) < width + 0.8)
    const s = 0.52 + random() * 0.88
    if (wet) {
      if (ice && i % 8 === 0) {
        add('rock', x, -0.72, z, 3.1 * s, 0.76 * s, 2.4 * s, 0xe5faff, i)
      } else if (delta && i % 4 === 0 && random() < growth) tree(x, z, s)
      continue
    }
    if (r > (alpine ? 34 : 51) && i % (alpine ? 3 : 7) === 0) {
      const h = (alpine ? 24 : desert ? 9 : 12) * s * Math.min(1, (r - 30) / 37)
      if (alpine || ice) {
        add('fir', x, h * 0.5 - 1, z, 10 * s, h, 9 * s, stone, i)
        add('fir', x, h * 0.83 - 1, z, 3.6 * s, h * 0.35, 3.24 * s, 0xe8f5fb, i)
      } else if (desert) {
        for (let j = 0; j < 3; j++)
          add(
            'cylinder',
            x,
            h * (0.15 + j * 0.31) - 1,
            z,
            (8 - j) * s,
            h * 0.35,
            (6 - j) * s,
            j === 1 ? 0xc97444 : stone,
            i,
          )
      } else add('rock', x, -3, z, 9 * s, h, 8 * s, stone, i)
    } else if (
      random() < (desert || ice ? 0.035 + growth * 0.22 : 0.16 + growth * 0.74)
    ) {
      tree(x, z, s * (0.74 + 0.34 * growth))
    } else if (i % 3 === 0) {
      add('rock', x, -1, z, s * 1.6, s * (alpine ? 2.1 : 0.8), s, stone, i)
    } else if (i % 4 === 0) {
      add(
        'rock',
        x,
        -0.98,
        z,
        3.8 * s,
        0.22 * s,
        2 * s,
        mix(soil, shore, 0.32),
        i,
      )
    }
  }

  const cream = 0xffe6b6,
    steel = 0x294859,
    rust = 0x975436,
    amber = 0xf98b2f
  const deck = 0xc98e56,
    glass = 0x3f9ca8
  for (const [i, [x, z]] of plots.entries()) {
    seed = 19391 + i * 903
    const put: Place = (part, u, y, v, a, b, d, color, angle, roll) =>
      add(part, u + x, y, v + z, a, b, d, color, angle, roll)
    const box = (
      u: number,
      y: number,
      v: number,
      a: number,
      b: number,
      d: number,
      color: number,
      roll = 0,
    ) => put('block', u, y, v, a, b, d, color, 0, roll)
    const disc = (
      u: number,
      y: number,
      v: number,
      r: number,
      h: number,
      color: number,
    ) => put('cylinder', u, y, v, r, h, r, color)
    const garden = (u: number, v: number, size = 1) =>
      tree(x + u, z + v, size, -0.32)
    const pond = (u: number, v: number, r: number, d: number) => {
      put('cylinder', u, -0.29, v, r + 0.6, 0.2, d + 0.6, shore)
      put('cylinder', u, -0.18, v, r, 0.16, d, ice ? 0x4acacb : blue)
      for (let k = -1; k <= 1; k++)
        box(
          u + k * 0.91,
          -0.09,
          v + k * d * 0.48,
          r * 0.38,
          0.03,
          0.12,
          0xb9f9ff,
        )
    }
    const afloat = lake || delta
    box(
      0,
      -0.66,
      0,
      18,
      0.56,
      13,
      sites[i]
        ? afloat && !(lake && i === 1)
          ? blue
          : lake
            ? shore
            : mix(soil, grass, 0.63)
        : mix(dry, stone, 0.36),
    )
    if (!sites[i]) {
      // Broken foundations and survey stakes give each derelict site a silhouette.
      for (const u of [-8, 8])
        for (const v of [-5.5, 5.5]) {
          box(u, 0.22, v, 0.3, 1.25, 0.3, steel)
          box(u, 0.77, v, 0.4, 0.32, 0.4, amber)
          box(u - Math.sign(u), -0.32, v, 2, 0.14, 0.28, cream)
        }
      for (let j = 0; j < 17; j++)
        put(
          'rock',
          random() * 14 - 7,
          -0.4,
          random() * 9 - 4.5,
          0.4 + random(),
          random() * 1.2,
          0.8,
          stone,
          j,
        )
      for (let k = 0; k < 3; k++)
        box(-5 + k * 2.7, 0.49, -2, 0.4, 2.1, 0.4, rust, k * 0.17)
      box(-2.2, 1.56, -2, 6.7, 0.43, 0.48, rust, 0.05)
      put('block', 3, -0.03, 2, 5.8, 0.62, 1.3, 0x867869, 0.62)
      continue
    }

    if (i === 0) {
      // Terraces, stilts, pontoons and insulated domes share the same village plan.
      if (desert) pond(0, 1, 5.1, 3.3)
      else box(0, -0.09, 1, 16, 0.34, 1.65, deck)
      for (const u of [-5.6, 0, 5.6]) {
        const v = u ? 2 : -3.2,
          base = alpine ? (u + 6) * 0.28 : lake ? 1.4 : 0.17
        if (alpine) box(u, base / 2 - 0.2, v, 5.5, base + 0.4, 5, stone)
        if (lake)
          for (const a of [-1.6, 1.6])
            for (const b of [-1.5, 1.5])
              box(u + a, 0.5, v + b, 0.34, 2, 0.34, rust)
        box(u, base, v, 4.95, 0.42, 4.6, delta ? amber : deck)
        if (ice) {
          put('rock', u, 0.42, v, 2.65, 3.35, 2.48, 0xf9fcff)
          box(u, 0.89, v + 1.99, 1.52, 1.65, 1.5, amber)
        } else {
          box(u, base + 1.38, v, 3.8, 2.38, 3.6, cream)
          box(u, base + 1.57, v, 3.87, 0.92, 3.67, steel)
          box(u, base + 1, v + 1.84, 0.85, 1.76, 0.2, deck)
          if (desert) box(u, base + 2.7, v, 4.4, 0.35, 4.2, rust)
          else
            for (const k of [-1, 1])
              box(
                u + k,
                base + 3.17,
                v,
                2.8,
                0.32,
                4.4,
                delta ? dark : lake ? glass : 0xc45733,
                -k * 0.59,
              )
        }
      }
      for (const k of [-1, 1]) garden(k * 7, -3.8, 1.27)
    } else if (i === 1) {
      if (alpine) {
        for (const k of [-1, 1]) {
          put('rock', 7 * k, -0.65, 0, 3.5, 3, 4, stone)
          box(7 * k, 4, 0, 0.64, 6, 0.6, steel)
          box(7 * k, 7, 0, 0.8, 0.6, 5, amber)
          box(0, 7, k * 2, 14.4, 0.13, 0.13, steel)
          box(k * 3, 6.35, k * 2, 0.17, 1.4, 0.17, steel)
          box(k * 3, 4.77, k * 2, 2.95, 2.22, 2.1, amber)
          box(k * 3, 5, k * 2, 3, 1.16, 2.15, steel)
        }
      } else if (lake || desert) {
        if (lake) box(0, -0.36, 4, 18, 0.12, 5, blue)
        for (const u of [-5, 0, 5]) {
          disc(u, 1.1, -2, 0.14, 3, rust)
          put('fir', u, 2.75, -2, 2.55, 1.36, 2.55, u ? amber : cream)
          box(u, -0.06, 0, 1.37, 0.45, 2.5, cream)
          if (desert) garden(u + 1.7, 3.3, 1.3)
        }
      } else {
        pond(-2, 0, 5.9, 4.75)
        if (ice) pond(5.1, 2.6, 2.9, 2.5)
        for (let j = 0; j < 13; j++) {
          const a = (j * Math.PI) / 6.5,
            u = -2 + Math.cos(a) * 6.2,
            v = Math.sin(a) * 5
          if (ice) put('rock', u, -0.27, v, 1.33, 1.12, 1.1, stone, a)
          else if (j % 2) garden(u, v)
        }
        box(5.7, 0, -1.6, 2.1, 0.36, 9.5, deck)
        box(2.5, 0.02, -1.6, 5.1, 0.36, 2, deck)
        if (delta) {
          disc(5.7, 1.3, -1.6, 0.44, 3, rust)
          disc(5.7, 2.86, -1.6, 2.8, 0.31, cream)
          put('fir', 5.7, 4.76, -1.6, 3, 1.5, 3, dark)
        }
      }
    } else if (region <= 1) {
      for (const u of [-6, -2, 2, 6]) {
        box(u, -0.23, 0, 3.1, 0.34, 11, lake ? steel : rust)
        for (let j = -4; j <= 4; j += 2) {
          if (lake) put('rock', u, -0.06, j, 1.32, 0.73, 1.14, j ? dark : light)
          else garden(u, j, 0.49)
        }
        for (const k of [-5, 5])
          disc(u, 0.27, k, 0.45, 0.82, lake ? amber : cream)
      }
    } else if (alpine || desert) {
      for (let k = 0; k < 4; k++)
        put(
          'cylinder',
          0,
          -0.25 + 0.1 * k,
          0,
          8 - k * 1.5,
          0.2,
          6 - k,
          mix(stone, steel, k / 4),
        )
      for (const k of [-1, 1]) {
        box(k * 2, 2.53, 0, 0.5, 5.7, 0.56, amber, k * 0.25)
        box(0, 4.1, k * 0.3, 4.2, 0.37, 0.32, amber, k * 0.68)
        for (let j = 0; j < 5; j++)
          put(
            'fir',
            k * (4.4 + random() * 2),
            1.07,
            j - 2,
            1,
            2.3 + random() * 2,
            1,
            desert ? 0xfff0da : 0x44576a,
            j,
            k * 0.27,
          )
      }
      box(0, 5.4, 0, 4, 0.54, 2, steel)
      box(0, 2.83, 0, 0.13, 4.87, 0.14, steel)
    } else {
      box(0, -0.09, 0, 16, 0.58, 10.5, steel)
      for (const u of [-5, 0, 5]) {
        const h = u ? 4 : 6
        disc(u, h / 2, 0, 2.16, h, ice ? glass : 0x75b953)
        for (const y of [0.55, h / 2, h]) disc(u, y, 0, 2.31, 0.42, cream)
        disc(u, h + 0.43, 0, 1.6, 0.58, steel)
        if (ice) put('rock', u, h + 0.6, 0, 1.68, 1.5, 1.68, 0xe7fbff)
        box(u, 0.98, 3, 0.56, 0.49, 2.2, amber)
      }
      box(0, 0.98, 4, 11, 0.49, 0.5, amber)
    }
  }
}
