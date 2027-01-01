import * as THREE from 'three'
import { radius } from './cutaway'
import { Batch } from './rooms'

const tau = Math.PI * 2
const bone = '#ffedca',
  steel = '#345567',
  shadow = '#1c3645'
const brass = '#ffa625',
  rust = '#cd5429',
  lamp = '#fff197'
const regions = [
  { wall: '#f5dab2', trim: '#db6726', glass: '#4ca897', accent: '#a5c933' },
  { wall: '#b5e9db', trim: '#147c90', glass: '#2fc7ce', accent: '#a6e34d' },
  { wall: '#98a4aa', trim: '#4e647a', glass: '#45697d', accent: '#ff722d' },
  { wall: '#ffd999', trim: '#c8592b', glass: '#355795', accent: '#ffb52e' },
  { wall: '#effaff', trim: '#4367a1', glass: '#67cff1', accent: '#5be3f4' },
  { wall: '#eee8ba', trim: '#2f7765', glass: '#68c29a', accent: '#e98271' },
]
type Palette = (typeof regions)[number]
type Point = [number, number, number]
const drum = new THREE.CylinderGeometry(1, 1, 1, 48)
const bubble = new THREE.SphereGeometry(1, 16, 5, 0, tau, 0, Math.PI / 2)
const pipe = new THREE.CylinderGeometry(0.5, 0.5, 1, 5, 1, true)
const cone = new THREE.CylinderGeometry(0.54, 1, 1, 12)
const bud = new THREE.DodecahedronGeometry(0.5)
const circle = new THREE.TorusGeometry(1, 0.042, 5, 32)

function radial(b: Batch, a: number, r: number, y: number, draw: () => void) {
  b.local(r * Math.sin(a), y, r * Math.cos(a), a, 1, 1, 1, draw)
}

function beam(b: Batch, color: string, w: number, a: Point, end: Point) {
  const x = end[0] - a[0],
    y = end[1] - a[1],
    z = end[2] - a[2]
  b.shape(
    pipe,
    color,
    a[0] + x / 2,
    a[1] + y / 2,
    a[2] + z / 2,
    w,
    Math.hypot(x, y, z),
    w,
    Math.atan2(x, z),
    0,
    Math.atan2(Math.hypot(x, z), y),
  )
}

function slab(b: Batch, color: string, r: number, y: number, h: number) {
  b.shape(drum, color, 0, y + h / 2, 0, r, h, r)
}

// Tower crane. One lattice side faces the street and the jib points over the centre.
function crane(b: Batch, deck: number) {
  const x = -17.9,
    z = -7.8,
    h = deck + 10.1
  b.local(x, 0, z, -0.39, 1, 1, 1, () => {
    b.box(steel, 0, 0.27, 0, 3.2, 0.8, 3.2)
    for (const sign of [-1, 1]) {
      for (const d of [-1, 1])
        b.box(brass, sign * 0.76, h / 2, d * 0.76, 0.23, h, 0.23)
      const n = Math.ceil(h / 2)
      for (let i = 0; i < n; i++) {
        const a = i % 2 ? -0.76 : 0.76,
          y = (h * i) / n,
          top = (h * (i + 1)) / n
        beam(b, brass, 0.15, [a, y, sign * 0.76], [-a, top, sign * 0.76])
        beam(b, brass, 0.15, [sign * 0.76, y, a], [sign * 0.76, top, -a])
      }
      beam(b, brass, 0.24, [sign * 1.4, h, 0], [0, h + 3.55, 0])
    }
    b.cyl(steel, 0, h - 0.36, 0, 2.45, 0.53)
    b.box(rust, 6.8, h, 0, 25.2, 0.38, 1.45)
    b.box(brass, 6.8, h + 1.25, 0, 25.2, 0.19, 0.26)
    for (let i = 0; i < 21; i++) {
      const px = -5.8 + i * 1.2
      for (const sign of [-1, 1]) {
        const foot = i % 2 ? px : px + 1.2
        beam(
          b,
          brass,
          0.16,
          [foot, h + 0.14, sign * 0.62],
          [2 * px + 1.2 - foot, h + 1.25, 0],
        )
      }
    }
    for (const dx of [-5.7, 9.5, 18.9])
      beam(b, steel, 0.1, [dx, h + 1.25, 0], [0, h + 3.55, 0])
    b.box(brass, 1.25, h - 1.27, 0.87, 1.65, 2.2, 1.65)
    b.box('#23566c', 1.32, h - 1.03, 0.93, 1.68, 1.22, 1.67)
    b.box('#79c4cf', 1.07, h - 0.8, 1.78, 0.99, 0.27, 0.05)
    for (let i = 0; i < 3; i++)
      b.box(steel, -5.34 + i * 0.78, h - 0.99, 0, 0.71, 2, 1.74)
    b.orb('#ff4621', 0, h + 3.58, 0, 0.52)
    b.box(steel, 15, h - 0.25, 0, 1.15, 0.45, 1.68)
    for (const side of [-1, 1]) {
      beam(b, shadow, 0.075, [15 + side * 0.36, h - 0.3, 0], [15, h - 3.2, 0])
      beam(b, steel, 0.095, [15, h - 3.2, 0], [15 + side * 2.1, h - 4.65, 0])
    }
    b.box(brass, 15, h - 3.2, 0, 0.62, 0.67, 0.46)
    b.box(steel, 15, h - 4.74, 0, 5.85, 0.27, 0.28)
    for (const dy of [-0.19, 0.19])
      b.box('#a0b7bc', 15, h - 4.74 + dy, 0, 5.85, 0.13, 0.83)
  })
}

function foundation(b: Batch, p: Palette) {
  // The valley has continuous ground. Bank the spoil up around the sunken floor.
  slab(b, '#755042', 21.35, -0.91, 0.43)
  const bank = new THREE.LatheGeometry(
    [
      [21.35, -0.5],
      [20.2, 0.62],
      [16.4, 0.62],
      [15.1, -0.47],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  )
  b.shape(bank, '#bc8753', 0, 0, 0, 1, 1, 1)
  slab(b, '#9d7354', 15.15, -0.49, 0.055)
  slab(b, '#687a7b', 8.6, -0.45, 0.34)
  slab(b, '#bdb5a5', 8.28, -0.11, 0.16)
  for (let i = -4; i <= 4; i++) {
    const half = Math.sqrt(8.15 ** 2 - (i * 1.65) ** 2)
    b.box('#776452', 0, 0.12, i * 1.65, half * 2, 0.11, 0.09)
    b.box('#845840', i * 1.65, 0.2, 0, 0.09, 0.095, half * 2)
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    radial(b, a, 14.45, -0.44, () => {
      b.box('#9b9283', 0, 0.51, 0, 3.84, 1.02, 1.23)
      b.box('#e2d6c1', 0, 1.12, 0, 3.87, 0.22, 1.37)
      if (i % 2) {
        b.box('#bead95', 0, 1.58, 0, 1.74, 0.93, 1.52)
        for (const x of [-0.52, 0.52]) b.box(steel, x, 2.4, 0, 0.13, 1, 0.13)
      }
    })
    if (i !== 0 && i !== 23)
      radial(b, a, 19.67, 0.61, () => {
        b.box(steel, -2.54, 0.86, 0, 0.19, 1.75, 0.2)
        b.box(i % 3 === 0 ? bone : brass, 0, 0.86, 0, 5.11, 0.55, 0.17)
        b.box(lamp, -2.54, 1.75, 0, 0.24, 0.26, 0.25)
        for (const x of [-1.4, 0, 1.4])
          b.box(
            i % 3 === 0 ? rust : shadow,
            x,
            0.86,
            0.09,
            0.52,
            0.59,
            0.04,
            0,
            -0.45,
          )
      })
  }
  // Prefabricated site office and pallets of structural steel.
  b.local(4.5, -0.42, -10.6, -0.37, 1, 1, 1, () => {
    b.box(p.trim, 0, 1.53, 0, 7.4, 3.06, 3.3)
    b.box(bone, 0, 3.15, 0, 7.77, 0.31, 3.6)
    b.box(bone, 2.3, 1.23, 1.67, 1.33, 2.46, 0.15)
    for (const x of [-2.32, -0.33]) {
      b.box(bone, x, 1.7, 1.67, 1.72, 1.36, 0.16)
      b.box('#428da1', x, 1.7, 1.77, 1.45, 1.09, 0.08)
    }
  })
  for (const x of [-10.7, 10.7]) {
    for (let i = 0; i < 5; i++)
      b.box(i % 2 ? steel : '#79949e', x, -0.25 + 0.32 * i, 0, 2.3, 0.31, 8.1)
    for (const z of [-2.75, 2.75]) b.box(brass, x, 0.4, z, 2.35, 1.68, 0.29)
  }
  for (let i = 0; i < 10; i++)
    b.orb(
      i % 2 ? '#c59052' : '#ddaa68',
      -8 + Math.cos(i * 2.39) * 2,
      0.15,
      8.5 + Math.sin(i * 2.39) * 1.7,
      3.6,
      1.5 + (i % 3),
      3.1,
    )
  // Excavator tracks, glazed cab, articulated arm and bucket.
  b.local(3.2, 0.26, 4.8, 0.24, 1, 1, 1, () => {
    for (const z of [-1, 1]) {
      b.box(shadow, 0, 0.49, z, 4.25, 0.97, 0.79)
      for (const x of [-1.44, 0, 1.44])
        b.shape(drum, steel, x, 0.5, z, 0.33, 0.83, 0.33, 0, 0, Math.PI / 2)
    }
    b.box(brass, 0.25, 1.43, 0, 4.13, 1.08, 2.65)
    b.box(steel, 0, 2.77, 0.41, 2.07, 1.78, 1.65)
    b.box('#73b7c9', -0.2, 2.9, 0.47, 1.55, 1.27, 1.67)
    b.box(brass, 0, 3.72, 0.41, 2.22, 0.24, 1.89)
    beam(b, brass, 0.84, [-1, 1.85, -0.65], [-4.25, 5.2, -0.65])
    beam(b, brass, 0.7, [-4.25, 5.2, -0.65], [-6.4, 1.21, -0.65])
    beam(b, steel, 0.21, [-2.4, 3.4, -0.32], [-4.75, 4.23, -0.32])
    b.box(steel, -6.13, 0.94, -0.65, 1.51, 1.14, 1.72, 0, 0.45)
  })
}

function frame(b: Batch, r: number, y: number) {
  const count = r > 15 ? 24 : 16,
    step = tau / count
  const w = 2 * r * Math.tan(step / 2)
  for (let i = 0; i < count; i++)
    radial(b, step * (i + 0.5), r, y, () => {
      b.box(steel, -w / 2, 1.8, 0, 0.34, 3.6, 0.44)
      b.box(i % 3 ? steel : rust, 0, 3.45, 0, w + 0.12, 0.3, 0.47)
      b.box(brass, 0, 0.34, 0, w, 0.28, 0.53)
      if (i % 3 !== 0)
        beam(b, '#94b0b9', 0.18, [-w / 2, 0.32, 0], [w / 2, 3.39, 0])
      if (i % 4 === 1) b.box('#70a1a1', 0, 1.86, -0.21, w - 0.28, 2.98, 0.16)
      if (i % 2 === 0) b.box(lamp, -w / 2, 3.79, 0, 0.34, 0.46, 0.4)
    })
  for (let i = 0; i < 8; i++)
    radial(b, (i * tau) / 8, r * 0.49, y, () => {
      b.box(steel, 0, 3.45, 0, 0.41, 0.32, r)
      b.box(steel, 0, 1.77, -r * 0.21, 0.5, 3.52, 0.5)
    })
}

function grove(b: Batch, i: number) {
  b.cyl('#78502f', 0, 0.81, 0, 0.26, 1.62)
  b.shape(bud, i % 2 ? '#579336' : '#327e4b', 0, 1.77, 0, 2.04, 2.4, 1.99)
  b.shape(
    bud,
    i % 2 ? '#bbd54e' : '#8dbd3a',
    0.29,
    2.47,
    0.07,
    1.72,
    1.51,
    1.64,
  )
}

function collector(b: Batch, w: number, d: number) {
  const tilt = 0.48
  b.box(bone, 0, 0, 0, w, 0.19, d, 0, 0, tilt)
  b.box('#274a87', 0, 0.13, 0.06, w - 0.21, 0.12, d - 0.24, 0, 0, tilt)
  for (const k of [-1, 0, 1]) {
    const z = k * d * 0.22
    b.box(
      '#73b7d9',
      0,
      0.2 - Math.sin(tilt) * z,
      0.1 + Math.cos(tilt) * z,
      w - 0.22,
      0.036,
      0.055,
      0,
      0,
      tilt,
    )
  }
  b.box('#6399cb', 0, 0.2, 0.1, 0.062, 0.038, d - 0.24, 0, 0, tilt)
}

// The façade bays sit between the elevator tracks, spanning a whole setback.
function bays(b: Batch, region: number, p: Palette, floors: number) {
  for (const [first, last] of [
    [1, 3],
    [4, 5],
    [6, 7],
  ]) {
    if (floors < first) break
    const h = 3.6 * (Math.min(last, floors) - first + 1)
    const r = radius(first)
    for (let i = 0; i < 8; i++)
      radial(b, ((i + 0.5) * tau) / 8, r + 0.34, (first - 1) * 3.6, () => {
        const w = r * 0.19
        switch (region) {
          case 0:
            for (let y = 2.93; y < h; y += 3.6) {
              b.box(p.wall, 0, y, 0.53, w + 0.62, 0.51, 1.45)
              b.box(p.trim, 0, y - 0.24, 0.53, w + 0.66, 0.14, 1.49)
              for (let j = -1; j <= 1; j++)
                b.orb(
                  j ? '#659334' : p.accent,
                  j * w * 0.34,
                  y + 0.38,
                  0.87,
                  w * 0.53,
                  0.93,
                  1,
                )
            }
            break
          case 1:
            b.cyl(p.trim, 0, h / 2, 0, w * 0.76, h, 2.34)
            b.cyl(p.glass, 0, h / 2, 0.17, w * 0.67, h - 0.62, 2.36)
            for (let y = 0.33; y < h; y += 1.8)
              b.cyl(y < 1 ? p.wall : p.accent, 0, y, 0.14, w * 0.81, 0.18, 2.56)
            b.cyl(p.wall, 0, h - 0.14, 0.12, w * 0.83, 0.28, 2.6)
            break
          case 2:
            for (const s of [-1, 1]) {
              b.box(p.trim, s * w * 0.35, h / 2, 0.18, 0.59, h, 1.4)
              beam(
                b,
                p.wall,
                0.43,
                [s * w * 0.35, 0, 0.9],
                [-s * w * 0.35, h, 0.9],
              )
            }
            b.box(p.accent, 0, h * 0.5, 0.99, w + 0.37, 0.63, 0.55)
            break
          case 3:
            for (let y = 2.62; y < h; y += 3.6) {
              b.box(p.trim, 0, y - 0.19, 0.47, w, 0.36, 1.2)
              radial(b, 0, 0.8, y, () => collector(b, w + 0.72, 1.93))
            }
            break
          case 4:
            b.box(p.trim, 0, h / 2, 0.14, w * 0.8, h, 0.97)
            for (const s of [-1, 1])
              b.box(p.wall, s * w * 0.33, h / 2, 0.58, w * 0.29, h, 1.1)
            for (let j = 0; j < h - 0.5; j += 0.79)
              b.box(p.accent, 0, j + 0.42, 0.75, w * 0.49, 0.23, 0.52)
            break
          default:
            for (const s of [-1, 1]) {
              b.shape(
                bud,
                s > 0 ? p.trim : p.glass,
                s * 0.55,
                h / 2,
                0.58,
                w * 0.58,
                h * 1.14,
                1.8,
                0,
                s * 0.21,
              )
              b.shape(bud, p.accent, s * 0.62, h * 0.71, 1.13, 0.72, 1.25, 0.85)
            }
        }
      })
  }
}

// A different skyline for each industry. Dimensions here are relative to the hub.
function hub(b: Batch, region: number, p: Palette, floors: number) {
  slab(b, shadow, 4.12, 0, 0.48)
  slab(b, p.wall, 3.94, 0.48, 0.43)
  switch (region) {
    case 0:
      b.shape(bubble, p.glass, 0, 0.89, 0, 3.7, 3.6, 3.7)
      for (let i = 0; i < 8; i++)
        radial(b, (tau * i) / 8, 0, 0.89, () => {
          for (let k = 0; k < 5; k++) {
            const point = (j: number): Point => [
              0,
              Math.sin((j * tau) / 20) * 3.61,
              Math.cos((j * tau) / 20) * 3.71,
            ]
            beam(b, bone, 0.13, point(k), point(k + 1))
          }
        })
      b.cyl(brass, 0, 4.52, 0, 0.91, 0.29)
      break
    case 1:
      for (let i = 0; i < 5; i++)
        radial(b, (i * tau) / 5, 2.23, 0.91, () => {
          const h = 2.8 + (i % 3) * 0.77
          b.cyl(p.glass, 0, h / 2, 0, 2.43, h)
          b.shape(bubble, p.accent, 0, h, 0, 1.16, 1.03, 1.16)
          for (const y of [0.35, h - 0.11]) b.cyl(p.wall, 0, y, 0, 2.62, 0.33)
        })
      b.cyl(p.trim, 0, 3.47, 0, 1.47, 5.76)
      b.orb(lamp, 0, 6.46, 0, 0.81)
      break
    case 2:
      for (let i = 0; i < 3; i++)
        radial(b, (i * tau) / 3, 1.98, 0.9, () => {
          const h = 3.7 + i * 1.52
          b.cyl(p.trim, 0, h / 2, 0, 2.38, h)
          b.shape(cone, p.wall, 0, h * 0.27, 0, 1.57, h * 0.57, 1.57)
          for (const y of [h * 0.7, h - 0.25])
            b.cyl(p.accent, 0, y, 0, 2.59, 0.46)
          b.cyl(shadow, 0, h + 0.02, 0, 1.88, 0.13)
        })
      break
    case 3:
      b.shape(cone, p.trim, 0, 2.83, 0, 1.58, 4.22, 1.58)
      b.shape(bud, lamp, 0, 5.54, 0, 2.44, 2.9, 2.44)
      for (let i = 0; i < 10; i++)
        radial(b, (tau * i) / 10, 3.2, 2.13, () => {
          b.box(p.accent, 0, 0, 0, 1.81, 0.28, 3.84, 0, 0, -0.77)
          b.box(p.glass, 0, 0.17, -0.15, 1.57, 0.13, 3.55, 0, 0, -0.77)
        })
      break
    case 4:
      b.shape(cone, p.wall, 0, 2.07, 0, 3.56, 2.34, 3.56)
      b.cyl(p.trim, 0, 3.31, 0, 4.29, 0.4)
      b.shape(bubble, p.glass, 0, 3.5, 0, 2, 1.98, 2)
      b.shape(circle, p.wall, 0, 4.2, 0, 3.46, 3.46, 3.46, -0.13, 0, 0.56)
      b.shape(circle, p.accent, 0, 4.2, 0, 3.16, 3.16, 3.16, 0.44, 0, -0.94)
      break
    default:
      for (let i = 0; i < 9; i++)
        radial(b, (i * tau) / 9, 2.26, 2.65, () => {
          b.shape(
            bud,
            i % 2 ? p.glass : p.trim,
            0,
            0,
            0,
            2.76,
            5.94,
            2.09,
            0,
            0.24,
            0.76,
          )
          b.shape(bud, p.accent, 0, 1.58, 1.67, 1.44, 2.28, 1.31, 0, 0.24, 0.76)
        })
      b.shape(bud, '#ffc864', 0, 3.79, 0, 3.97, 5.07, 3.97)
  }
  if (floors >= 5) {
    b.cyl(steel, -3.69, 3.29, -1.02, 0.2, 6.55)
    b.cyl(p.accent, -3.69, 5.42, -1.02, 0.54, 1.2)
    b.orb(lamp, -3.69, 6.59, -1.02, 0.48)
  }
}

function roof(b: Batch, region: number, p: Palette, floors: number) {
  const r = radius(floors)
  slab(b, p.trim, r + 0.58, -0.21, 0.31)
  slab(b, p.wall, r + 0.49, 0.1, 0.21)
  slab(b, '#bda88b', r - 0.68, 0.31, 0.09)
  slab(b, bone, r - 0.92, 0.4, 0.063)
  const size = [0, 1.03, 1.25, 1.52, 1.13, 1.28, 0.83, 0.97][floors]
  b.local(0, 0.46, 0, floors * 0.21, size, size, size, () =>
    hub(b, region, p, floors),
  )
  const count = r > 15 ? 16 : r > 10 ? 12 : 8
  const w = 2 * (r - 2.67) * Math.sin(Math.PI / count) * 0.88
  for (let i = 0; i < count; i++)
    radial(b, ((i + 0.5) * tau) / count, r - 2.64, 0.46, () => {
      b.box(p.trim, 0, 0.17, 0, w, 0.34, 2.54)
      if (i % 4 === 0 || region === 0 || region === 5) {
        b.box('#649649', 0, 0.36, 0, w - 0.19, 0.12, 2.38)
        const scale = i % 2 ? 0.61 : 0.86
        b.local(-0.4, 0.41, 0, i, scale, scale, scale, () => grove(b, i))
        b.orb(
          region === 5 && i % 2 ? p.accent : '#a2bd45',
          0.74,
          0.81,
          0.41,
          1.21,
          1,
          1.11,
        )
      } else if (region === 3 || i % 4 === 2) {
        b.cyl(steel, 0, 0.74, 0, 0.34, 0.82)
        radial(b, 0, 0, 1.21, () => collector(b, w, 2.59))
      } else if (region === 1) {
        b.cyl(p.wall, 0, 0.63, 0, w * 0.94, 0.68, 2.31)
        b.cyl(p.glass, 0, 0.99, 0, w * 0.84, 0.09, 2.03)
        for (let j = -1; j <= 1; j++)
          b.orb(
            p.accent,
            j * w * 0.23,
            1.06,
            j % 2 ? -0.35 : 0.32,
            0.82,
            0.21,
            0.73,
          )
      } else {
        b.box(p.wall, 0, 0.94, 0, w * 0.85, 1.26, 2.21)
        for (const sign of [-1, 1]) {
          b.cyl(shadow, sign * w * 0.21, 1.61, 0, w * 0.35, 0.2)
          b.cyl(p.accent, sign * w * 0.21, 1.73, 0, w * 0.16, 0.12)
        }
      }
    })
  // Early hubs leave room for a second ring of production sheds and paths.
  if (floors <= 3) {
    for (let i = 0; i < 8; i++)
      radial(b, (i * tau) / 8, 9.91, 0.46, () => {
        b.box('#c6b293', 0, 0.03, 0, 1.22, 0.06, 9.4)
        if (floors === 1 && i % 2) return
        b.box(p.trim, 0, 0.84, 0, 5.34, 1.67, 3.09)
        b.box(p.glass, 0, 1.07, 0, 5.39, 0.92, 3.13)
        b.box(p.wall, 0, 1.75, 0, 5.63, 0.37, 3.51)
        for (const x of [-1.57, 0, 1.57])
          b.box(bone, x, 1, 1.59, 0.12, 1.21, 0.12)
        if (floors === 3 || i % 2)
          b.shape(bubble, p.glass, 0, 1.94, 0, 2.51, 1.32, 1.46)
        else b.box(steel, 1.31, 2.15, 0, 1.75, 0.47, 1.57)
      })
  }
}

// From the district camera the west bank is clear of the main tower and rail line.
function monument(b: Batch, region: number, p: Palette) {
  switch (region) {
    case 0: {
      // Seed vault with an oversized bronze sprout above the entrance.
      slab(b, '#827464', 7.64, -1.2, 1.53)
      slab(b, '#88a849', 7.33, 0.33, 0.43)
      slab(b, bone, 5.26, 0.76, 2.67)
      slab(b, p.trim, 5.63, 3.43, 0.42)
      b.shape(bubble, p.glass, 0, 3.84, 0, 5.08, 3.79, 5.08)
      for (let i = 0; i < 12; i++)
        radial(b, (i * tau) / 12, 5.22, 2.02, () => {
          b.box(i ? '#348073' : shadow, 0, 0, 0, 1.7, 2.51, 0.38)
        })
      b.cyl(brass, 0, 8.86, 0, 0.55, 3.44)
      for (const s of [-1, 1]) {
        b.shape(
          bud,
          s < 0 ? '#84ba32' : '#c1e942',
          s * 1.41,
          10.36 + s * 0.51,
          0,
          4.77,
          1.76,
          2.35,
          0,
          s * 0.61,
        )
        beam(
          b,
          brass,
          0.2,
          [0, 9.32 + s * 0.51, 0.63],
          [s * 2.8, 11.42 + s * 0.51, 0.66],
        )
      }
      for (let i = 0; i < 3; i++)
        b.box(
          bone,
          0,
          0.48 - i * 0.18,
          5.78 + i * 0.65,
          3.3 + i * 0.42,
          0.57,
          0.73,
        )
      break
    }
    case 1: {
      // A twin water main on piers, with a central pressure tower.
      for (const side of [-1, 1]) {
        const x = side * 1.68
        beam(b, p.glass, 2.35, [x, 2.92, -10], [x, 2.92, 10])
        for (const z of [-9.7, -5, 0, 5, 9.7]) {
          b.box(steel, x, 0.19, z, 1.61, 2.62, 1.22)
          b.shape(drum, bone, x, 2.92, z, 1.34, 0.56, 1.34, 0, 0, Math.PI / 2)
        }
        b.cyl(p.trim, x, 1.32, 10, 2.41, 4.36)
      }
      slab(b, p.trim, 3.35, -1, 6.4)
      slab(b, bone, 4.21, 5.4, 0.57)
      slab(b, '#43bdde', 3.92, 5.97, 2.13)
      slab(b, bone, 4.17, 8.1, 0.48)
      slab(b, '#68ecf6', 3.62, 8.58, 0.07)
      for (let i = 0; i < 6; i++)
        radial(b, (i * tau) / 6, 3.99, 7, () => {
          b.box(p.trim, 0, 0, 0, 0.42, 2.31, 0.36)
        })
      break
    }
    case 2: {
      // Cable-stayed road across the pass.
      b.box(steel, 0, 3.25, 0, 5.23, 0.75, 20.48)
      for (let i = -4; i <= 4; i++)
        b.box(lamp, 0, 3.66, i * 2.26, 0.22, 0.09, 1.39)
      for (const side of [-1, 1]) {
        b.orb('#889192', 0, 0.15, side * 9.27, 9.4, 6.38, 6.45)
        b.box(bone, side * 2.53, 3.98, 0, 0.24, 0.72, 20.48)
        for (const z of [-4.3, 4.3]) {
          b.box(rust, side * 2.53, 4.92, z, 0.78, 12.1, 1)
          b.box(brass, side * 2.53, 10.89, z, 0.93, 0.61, 1.14)
          for (const d of [-4.46, -2.35, 2.35, 4.46])
            beam(
              b,
              bone,
              0.18,
              [side * 2.53, 10.31, z],
              [side * 2.53, 4.21, z + d],
            )
        }
        b.box(rust, 0, 9.21, side * 4.3, 5.36, 0.71, 0.89)
      }
      break
    }
    case 3: {
      // Concentric heliostats point at the central receiver.
      slab(b, '#ca915b', 8.18, -1.04, 1.32)
      slab(b, p.wall, 7.81, 0.28, 0.22)
      b.shape(cone, bone, 0, 4.39, 0, 1.49, 7.83, 1.49)
      b.cyl(p.trim, 0, 8.28, 0, 2.87, 0.68)
      b.shape(bud, lamp, 0, 9.55, 0, 2.67, 2.81, 2.67)
      b.shape(circle, brass, 0, 9.55, 0, 2.43, 2.43, 2.43, 0, 0, 0.43)
      for (const n of [8, 14])
        for (let i = 0; i < n; i++) {
          radial(b, (tau * i) / n, n === 8 ? 3.37 : 6.57, 0.5, () => {
            b.cyl(steel, 0, 0.56, 0, 0.32, 1.12)
            radial(b, Math.PI, 0, 1.16, () => collector(b, 2.51, 2.67))
          })
        }
      break
    }
    case 4: {
      // Insulated ice silos, capped with faceted blue ice.
      slab(b, p.trim, 7.8, -1.02, 1.35)
      slab(b, p.wall, 7.57, 0.33, 0.44)
      for (let i = 0; i < 3; i++)
        radial(b, Math.PI + (i * tau) / 3, 3.63, 0.77, () => {
          const h = i === 0 ? 6.29 : 3.86
          b.cyl(p.glass, 0, h / 2, 0, 5.68, h)
          for (const y of [0.41, h - 0.41]) b.cyl(p.wall, 0, y, 0, 5.98, 0.81)
          for (let j = 0; j < 6; j++)
            radial(b, (tau * j) / 6, 2.78, h / 2, () => {
              b.box(p.trim, 0, 0, 0, 0.39, h, 0.39)
            })
          b.shape(bubble, '#c6f7ff', 0, h, 0, 2.81, 1.53, 2.81)
          b.shape(bud, p.glass, 0, h + 1.42, 0, 2.21, 4.87, 2.21, 0, -0.26)
        })
      break
    }
    case 5: {
      // A planted wildlife crossing with two curved timber trusses.
      const height = (j: number) => 3.32 - 0.108 * j ** 2
      for (let j = -5; j <= 5; j++) {
        const z = j * 1.9,
          y = height(j)
        b.box(
          p.trim,
          0,
          y - 0.5,
          z,
          7.76,
          1.27,
          2.18,
          0,
          0,
          Math.atan(0.114 * j),
        )
        b.box(
          '#8bbd45',
          0,
          y + 0.17,
          z,
          7.38,
          0.44,
          2.26,
          0,
          0,
          Math.atan(0.114 * j),
        )
        for (const side of [-1, 1]) {
          if (j % 2 === 0)
            b.box('#96552f', side * 3.5, (y - 1) / 2, z, 0.59, y + 1.21, 0.66)
          if (j < 5)
            beam(
              b,
              bone,
              0.41,
              [side * 3.68, y + 1.13, z],
              [side * 3.68, height(j + 1) + 1.13, z + 1.9],
            )
          if (j % 2 === 0)
            b.local(side * 2.27, y + 0.31, z, j, 1.39, 1.39, 1.39, () =>
              grove(b, j + side + 1),
            )
          else b.orb(p.accent, side * 2.38, y + 0.74, z, 1.43, 1.28, 1.87)
        }
      }
    }
  }
}

/** Additional city geometry, in tower coordinates. One draw call per district. */
export function architecture(
  region: number,
  floors: number,
  building: boolean,
  completed = false,
): THREE.Group {
  const group = new THREE.Group()
  const b = new Batch()
  const p = regions[region] ?? regions[0]
  const y = floors * 3.6
  if (floors === 0) foundation(b, p)
  else {
    bays(b, region, p, floors)
    if (building && floors < 7) {
      slab(b, p.trim, radius(floors) + 0.44, y - 0.18, 0.2)
      slab(b, '#bcb6a6', radius(floors) + 0.28, y + 0.02, 0.11)
    } else if (region !== 0 || floors !== 7) {
      radial(b, 0, 0, y, () => roof(b, region, p, floors))
    }
  }
  if (building && floors < 7) frame(b, radius(floors + 1), y)
  if (floors === 0 || (building && floors < 7)) crane(b, y)
  if (completed)
    b.local(-32, 0, 6, -0.38, 1, 1, 1, () => monument(b, region, p))
  const mesh = b.mesh()
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
  return group
}
