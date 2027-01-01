import * as THREE from 'three'
import { Batch } from './rooms'
import { radius, sectorAngle, floorForSector } from './cutaway'

// The radial frame always looks outwards. Splitting at ±45° lets the facade,
// terraces and moving cars open together without clipping the rooms behind them.
const pi = Math.PI
const tau = 2 * pi
const ivory = '#ffe7c0',
  stone = '#d5b491',
  dark = '#173445',
  teal = '#215265',
  ocean = '#287787',
  orange = '#ff781b',
  copper = '#c04e22',
  gold = '#ffb23a',
  lamp = '#fff2af'
const leaf = ['#64891e', '#8bac29', '#528038', '#99bd37', '#387452']
const shirts = ['#cd4a27', '#efae47', '#5ea5b1', '#2c5366', '#eae7ca']
const paneShape = new THREE.PlaneGeometry()
const unitSphere = new THREE.SphereGeometry(0.5, 10, 6)
const rod = new THREE.CylinderGeometry(0.5, 0.5, 1, 6)
function at(
  b: Batch,
  angle: number,
  r: number,
  y: number,
  draw: () => void,
  size = 1,
) {
  b.local(
    r * Math.sin(angle),
    y,
    r * Math.cos(angle),
    angle,
    size,
    size,
    size,
    draw,
  )
}
function line(
  b: Batch,
  color: string,
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
) {
  const delta = end.clone().sub(start),
    mid = start.clone().lerp(end, 0.5)
  const yaw = Math.atan2(delta.x, delta.z)
  b.shape(
    rod,
    color,
    mid.x,
    mid.y,
    mid.z,
    width,
    delta.length(),
    width,
    yaw,
    0,
    Math.atan2(Math.hypot(delta.x, delta.z), delta.y),
  )
}
function band(
  b: Batch,
  color: string,
  inner: number,
  r: number,
  y: number,
  h: number,
  start: number,
  span: number,
) {
  const count = Math.max(4, Math.ceil(span * r * 0.94))
  b.shape(
    new THREE.CylinderGeometry(r, r, h, count, 1, true, start, span),
    color,
    0,
    y + h / 2,
    0,
    1,
    1,
    1,
  )
  const top = new THREE.RingGeometry(inner, r, count, 1, start - pi / 2, span)
  b.shape(top, color, 0, y + h, 0, 1, 1, 1, 0, 0, -pi / 2)
  if (h > 0.2) {
    // Use an inward-facing skin and underside for low camera angles.
    b.shape(
      new THREE.CylinderGeometry(inner, inner, h, count, 1, true, start, -span),
      color,
      0,
      y + h / 2,
      0,
      1,
      1,
      1,
      span,
      0,
      0,
    )
    const bottom = new THREE.RingGeometry(
      inner,
      r,
      count,
      1,
      -start + pi / 2 - span,
      span,
    )
    b.shape(bottom, color, 0, y, 0, 1, 1, 1, 0, 0, pi / 2)
  }
}
function attach(parent: THREE.Group, b: Batch, front = false, glow = false) {
  const mesh = b.mesh()
  mesh.userData.front = front
  if (glow) {
    mesh.material.dispose()
    const lights = new THREE.Mesh(
      mesh.geometry,
      new THREE.MeshBasicMaterial({ vertexColors: true }),
    )
    lights.userData.front = front
    parent.add(lights)
    return lights
  }
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
function pedestrian(b: Batch, x: number, z: number, j: number) {
  const s = j % 3 === 0 ? 0.81 : 1
  b.local(x, 0.01, z, j * 0.9, s, s, s, () => {
    for (const d of [-1, 1]) {
      b.box(
        '#263f50',
        d * 0.066,
        0.176,
        d * 0.04,
        0.076,
        0.35,
        0.086,
        0,
        0,
        d * 0.2,
      )
      b.box('#e0ac7b', d * 0.157, 0.426, 0, 0.065, 0.247, 0.066, 0, d * 0.2)
    }
    b.cyl(shirts[j % shirts.length], 0, 0.44, 0, 0.24, 0.31, 0.16)
    b.orb('#efbc8b', 0, 0.707, 0, 0.2, 0.22, 0.21)
    b.orb('#58372c', 0, 0.779, -0.02, 0.224, 0.128, 0.213)
  })
}
function tree(b: Batch, x: number, z: number, s: number, k: number) {
  b.local(x, 0, z, k, s, s, s, () => {
    b.cyl('#83502b', 0, 0.65, 0, 0.19, 1.3)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39 + k,
        x = Math.sin(a) * 0.56,
        z = Math.cos(a) * 0.56
      line(
        b,
        '#865634',
        new THREE.Vector3(0, 0.68, 0),
        new THREE.Vector3(x, 1.47, z),
        0.11,
      )
      b.orb(leaf[(k + i) % 5], x, 1.62 + (i % 3) * 0.17, z, 1.18, 0.98, 1.12)
      b.orb(
        leaf[(i + 2) % 4],
        x + 0.09,
        1.94 + (i % 3) * 0.16,
        z,
        0.85,
        0.66,
        0.85,
      )
    }
    b.orb('#99b930', 0, 2.1, 0, 1.25, 1.01, 1.3)
  })
}
function garden(
  b: Batch,
  r: number,
  begin: number,
  length: number,
  id: number,
  trees: boolean,
) {
  band(b, '#f8e5be', r - 0.77, r + 0.77, 0, 0.23, begin, length)
  band(b, '#567437', r - 0.64, r + 0.64, 0.23, 0.09, begin, length)
  const count = Math.ceil((length * r) / 0.45)
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5) / count
    at(b, begin + u * length, r, 0.32, () => {
      b.orb(
        leaf[(id + j) % 5],
        0,
        0.11,
        0.24 * Math.cos(j * 2.7),
        0.8,
        0.52,
        0.7,
      )
      b.orb(j % 3 ? '#ffc03b' : '#f67d44', 0.07, 0.27, 0.39, 0.22, 0.25, 0.24)
      if (trees && (j === 2 || j === count - 3))
        tree(b, 0, -0.08, 0.88 + (id % 3) * 0.16, id + j)
    })
  }
}
function lampPost(b: Batch) {
  b.cyl(dark, 0, 0.47, 0, 0.088, 0.94)
  b.cyl(gold, 0, 0.94, 0, 0.19, 0.32)
  b.cyl(lamp, 0, 1.01, 0, 0.209, 0.2)
  b.cyl(copper, 0, 1.15, 0, 0.225, 0.07)
}
function panels(b: Batch) {
  for (let q = -1; q <= 1; q++) {
    b.cyl(stone, q * 1.1, 0.55, 0, 0.12, 1.1)
    b.box(ivory, q * 1.1, 1.13, 0, 1.07, 0.11, 1.66, 0, 0, 0.45)
    b.box('#2b518c', q * 1.1, 1.2, 0.032, 0.98, 0.054, 1.56, 0, 0, 0.45)
    for (let j = -1; j < 2; j++)
      b.box(
        '#95b8d0',
        q * 1.1,
        1.23 - j * 0.159,
        0.054 + j * 0.324,
        0.99,
        0.025,
        0.02,
        0,
        0,
        0.45,
      )
  }
}
function shaft(
  b: Batch,
  r: number,
  a: number,
  y: number,
  h: number,
  width: number,
) {
  at(b, a, r, y, () => {
    b.box(dark, 0, h * 0.5, 0.34, width, h, 0.6)
    for (const dir of [-1, 1]) {
      b.box(stone, dir * width * 0.146, h * 0.5, 0.69, 0.08, h, 0.12)
      b.box(copper, dir * width * 0.39, h * 0.5, 0.59, width * 0.25, h, 0.91)
      b.box(orange, dir * width * 0.39, h * 0.5, 0.75, width * 0.194, h, 0.81)
      b.box(gold, dir * width * 0.336, h * 0.5, 1.16, 0.045, h, 0.024)
    }
  })
}
function entrance(b: Batch) {
  at(b, 0, 18, 0, () => {
    b.box(dark, 0, 1.84, 0.61, 7.44, 3.98, 1.5)
    b.box('#29909c', 0, 1.71, 1.42, 5.47, 3.52, 0.1)
    for (let j = -2; j <= 2; j++) {
      b.box('#ffc568', j * 1.02, 1.16, 1.49, 0.9, 2.19, 0.06)
      b.box(teal, j * 1.02 + 0.48, 1.77, 1.51, 0.086, 3.46, 0.06)
    }
    b.box(teal, 0, 2.3, 1.53, 5.14, 0.11, 0.06)
    b.box(orange, 0, 4.87, 1.09, 5.9, 0.95, 1.39)
    b.box(copper, 0, 4.29, 1, 5.77, 0.27, 1.4)
    b.box(lamp, 0, 4.88, 1.817, 3.81, 0.15, 0.06)
    for (const dir of [-1, 1]) {
      b.box(copper, dir * 3.23, 1.51, 0.96, 1.14, 3.16, 1.08)
      b.box(orange, dir * 3.65, 1.53, 1.13, 0.91, 3.23, 1.27)
      b.box(orange, dir * 3.176, 3.89, 1.13, 1.1, 2.69, 1.27, 0, dir * 0.488)
      b.box(lamp, dir * 3.55, 1.73, 1.803, 0.114, 2.21, 0.04)
    }
    for (let j = 0; j < 4; j++)
      b.box(
        ivory,
        0,
        0.12 - j * 0.04,
        1.74 + j * 0.35,
        5.77 + j * 0.28,
        0.14,
        0.36,
      )
  })
}
function liftCabin() {
  const b = new Batch()
  b.box(dark, 0, 0, 0, 1.13, 1.52, 0.68)
  b.box('#ffe69b', 0, 0, 0.353, 1.05, 1.21, 0.09)
  for (const side of [-1, 1]) {
    b.box(orange, side * 0.574, 0, 0, 0.118, 1.54, 0.8)
    b.box(orange, 0, side * 0.756, 0, 1.26, 0.27, 0.815)
    b.box(gold, 0, side * 0.642, 0.43, 1.17, 0.071, 0.036)
  }
  b.local(0, -0.58, 0.433, 0, 0.83, 0.83, 0.83, () => pedestrian(b, 0.05, 0, 4))
  return b.mesh()
}
function tram() {
  const b = new Batch()
  for (const d of [-1, 1]) {
    b.box(ivory, d * 0.865, 0.61, 0, 1.68, 0.94, 0.86)
    b.box('#224858', d * 0.865, 0.68, 0, 1.7, 0.48, 0.88)
    b.box(orange, d * 0.865, 0.289, 0, 1.71, 0.136, 0.9)
    b.box('#4c636b', d * 0.865, 1.098, 0, 0.9, 0.09, 0.63)
    for (let i = 0; i < 3; i++)
      b.box(ivory, d * 0.865 + (i - 1) * 0.52, 0.7, 0, 0.052, 0.56, 0.915)
  }
  b.box(lamp, 1.73, 0.46, 0, 0.08, 0.127, 0.64)
  return b.mesh()
}
function dome(b: Batch) {
  b.cyl(stone, 0, 0.24, 0, 7.36, 0.48)
  b.cyl(ivory, 0, 0.58, 0, 7.06, 0.22)
  const pos = (i: number, j: number) => {
    const a = (tau * (i + (j % 2) * 0.5)) / 14,
      e = (pi * j) / 10
    return new THREE.Vector3(
      3.41 * Math.cos(e) * Math.sin(a),
      0.69 + 3.41 * Math.sin(e),
      3.41 * Math.cos(e) * Math.cos(a),
    )
  }
  // Alternating courses of triangles form a glazed conservatory.
  function pane(
    a: THREE.Vector3,
    u: THREE.Vector3,
    v: THREE.Vector3,
    tint: string,
  ) {
    const tri = new THREE.BufferGeometry().setFromPoints([a, u, v])
    tri.computeVertexNormals()
    b.shape(tri, tint, 0, 0, 0, 1, 1, 1)
  }
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 14; i++) {
      const a = pos(i, j),
        b0 = pos(i + 1, j),
        c = pos(i + (j % 2), j + 1),
        d = pos(i + (j % 2) - 1, j + 1)
      const tint = ['#308d93', '#42bdad', '#408f9d', '#4cb0af', '#61c5be']
      pane(a, b0, c, tint[(i + j * 3) % 5])
      if (j < 4) pane(a, c, d, tint[(i * 3 + j) % 5])
      line(b, ivory, a, b0, 0.067)
      line(b, ivory, a, c, 0.086)
      if (j < 4) line(b, ivory, a, d, 0.086)
    }
}
function shell(
  b: Batch,
  l: Batch,
  n: number,
  r: number,
  begin: number,
  length: number,
) {
  const isBase = [1, 4, 6].includes(n),
    isCrown = [3, 5, 7].includes(n)
  const rng = (i: number) => Math.abs(Math.sin(i * 96.27 + n * 143.2))
  const ring = (color: string, d: number, y: number, h: number) =>
    band(b, color, r - 0.09, r + d, y, h, begin, length)
  ring(dark, 0.03, 0, 3.54)
  ring(teal, 0.26, 0.04, 0.48)
  ring('#356975', 0.31, 0.45, 0.085)
  ring('#1c4d5b', 0.26, 2.73, 0.69)
  ring(dark, 0.29, 2.72, 0.1)
  ring(
    isCrown ? ivory : stone,
    isCrown ? 0.46 : 0.31,
    isCrown ? 2.99 : 3.37,
    isCrown ? 0.61 : 0.23,
  )
  if (isBase) ring(ivory, 0.32, -0.17, 0.43)
  const windows = n < 4 ? 64 : n < 6 ? 48 : 32
  const step = tau / windows
  for (let j = 0; j < Math.round(length / step); j++) {
    const angle = begin + (j + 0.5) * step
    const id = Math.round(angle / step) + n * 91
    const width = 2 * Math.tan(step * 0.5) * (r + 0.11)
    at(b, angle, r + 0.11, 0, () => {
      const warm = rng(id * 0.33) > 0.58
      b.box(warm ? '#559996' : '#2f8189', 0, 1.64, 0, width - 0.05, 2.13, 0.14)
      at(l, angle, r + 0.11, 0, () => {
        l.shape(
          paneShape,
          warm ? '#ffc579' : '#49aaa8',
          0,
          1.39,
          0.109,
          width - 0.1,
          1.44,
          1,
        )
        l.shape(
          paneShape,
          warm ? '#ffe4a0' : '#75c6bc',
          0,
          1.13,
          0.124,
          width - 0.09,
          0.68,
          1,
        )
        l.shape(
          paneShape,
          warm ? '#fff5b4' : '#99d6cb',
          0.14,
          2.06,
          0.132,
          0.48,
          0.068,
          1,
        )
      })
      b.box(dark, width * 0.5, 1.63, 0.092, 0.068, 2.19, 0.175)
      b.box(teal, 0, 2.3, 0.085, width, 0.055, 0.18)
      b.box(
        warm ? '#b87c40' : '#385663',
        0,
        0.78,
        0.149,
        width * 0.71,
        0.33,
        0.06,
      )
      if (id % 3 === 0) {
        b.box('#77543d', -0.11, 1.12, 0.154, 0.082, 0.97, 0.06)
        b.orb('#568646', -0.11, 1.67, 0.184, 0.68, 0.78, 0.19)
      } else if (id % 3 === 1) {
        b.box('#eff4d8', 0.22, 1.37, 0.155, 0.54, 0.35, 0.078)
        b.box(ocean, 0.224, 1.37, 0.204, 0.419, 0.27, 0.078)
      } else {
        b.box('#604339', -0.18, 1.25, 0.148, 0.27, 0.6, 0.052)
        b.orb('#825139', -0.18, 1.654, 0.158, 0.22, 0.24, 0.063)
      }
    })
  }
  for (let j = 0; j <= Math.round(length / (pi / 8)); j++) {
    const a = begin + (j * pi) / 8
    const k = Math.round(a / (pi / 8))
    if (begin < 0 && Math.abs(k) === 2) continue
    if (k % 4 === 0) shaft(b, r, a, 0, 3.6, n < 6 ? 2.52 : 2.08)
    else if (k % 2 === 0)
      at(b, a, r, 0, () => {
        const size = n < 4 ? 1.54 : n < 6 ? 1.22 : 0.94
        b.box(stone, 0, 1.8, 0.29, size + 0.12, 3.6, 0.68)
        b.box(ivory, 0, 1.8, 0.41, size, 3.6, 0.69)
        if (isBase) b.box(ivory, 0, 0.7, 0.5, size + 0.27, 1.43, 0.86)
      })
  }
}
function terrace(
  b: Batch,
  r: number,
  outer: number,
  begin: number,
  length: number,
  front: boolean,
  ground = false,
) {
  const h = ground ? 0.86 : 0.33
  band(b, ivory, r, outer, -h, h, begin, length)
  band(b, stone, outer - 0.16, outer + 0.06, -h, 0.146, begin, length)
  band(b, '#ccb193', r + 0.16, r + 0.28, 0.006, 0.02, begin, length)
  band(b, '#c9ac83', outer - 0.33, outer - 0.24, 0, 0.038, begin, length)
  const count = Math.round(length / (pi / 8))
  for (let i = 0; i < count; i++) {
    const a = begin + ((i + 0.5) * pi) / 8
    const j = (Math.round(a / (pi / 8) - 0.5) + 16) % 16
    const exit = ground && (j === 0 || j === 15)
    if (!exit)
      garden(b, outer - 1.11, a - 0.156, 0.312, j, ground || j % 3 === 1)
    if (j % 2 === 0 || exit) at(b, a, outer - 0.33, 0.04, () => lampPost(b))
    if (!exit && j % 3 !== 1)
      at(b, a, r + (r < 10 ? 1.26 : 1.62), 0, () => pedestrian(b, 0.05, 0, j))
  }
  if (ground) {
    if (front) {
      entrance(b)
      for (const [j, a] of [
        -0.27, -0.23, -0.122, -0.048, 0.025, 0.113, 0.132, 0.219,
      ].entries())
        at(b, a, 20.75 + (j % 2) * 0.48, 0.18, () => pedestrian(b, 0, 0, j))
    } else
      for (const a of [-1.12, 1.18, 2.5, -2.36]) {
        at(b, a, outer - 1.6, 0.1, () => tree(b, 0, 0, 1.65, 7))
      }
  } else {
    for (let j = 0; j < count * 4; j++) {
      const a = begin + (j * pi) / 32
      at(b, a, outer - 0.18, 0, () => b.cyl(stone, 0, 0.34, 0, 0.06, 0.68))
    }
    band(b, stone, outer - 0.21, outer - 0.15, 0.68, 0.057, begin, length)
    if (!front)
      for (const a of [1.32, 2.54, 4.59])
        at(
          b,
          a,
          r + (r < 10 ? 0.86 : 1.94),
          0.04,
          () => panels(b),
          r < 10 ? 0.72 : 1,
        )
    if (r < 10) {
      band(b, '#7f807d', r + 1.81, r + 2.55, 0.02, 0.048, begin, length)
      band(b, dark, r + 2.03, r + 2.09, 0.063, 0.034, begin, length)
    } else if (front) {
      at(b, -0.43, r + 2, 0.04, () => panels(b))
      at(b, 0.38, r + 2, 0.01, () => {
        b.cyl(stone, 0, 0.072, 0, 4, 0.15, 1.6)
        b.cyl('#59c6c6', 0, 0.16, 0, 3.8, 0.15, 1.41)
        for (let i = 0; i < 6; i++)
          b.orb(
            '#959482',
            i * 0.36 - 0.89,
            0.38,
            -0.47,
            0.66,
            0.55 + Math.sin(i) * 0.27,
            0.59,
          )
        b.box('#73d1de', 0, 0.48, -0.4, 0.51, 0.73, 0.51)
      })
    }
  }
}
// Keep the window geometry stable while changes to the district or its
// lighting policy alter the colour of the corresponding band of glass.
const workLight = new THREE.Color('#ff9f3c')
const tints = [
  '#b8e889',
  '#c4f481',
  '#ffb968',
  '#79dcff',
  '#ffac57',
  '#bddae0',
  '#eefff9',
  '#ffce91',
  '#ffcd72',
  '#70caeb',
  '#8ee9ed',
  '#cda785',
].map((color) => new THREE.Color(color))
function windowsOf(mesh: THREE.Mesh, floor: number) {
  const { position, color } = mesh.geometry.attributes
  const original = color.clone()
  const sectors = Array.from(
    { length: position.count },
    (_, i) =>
      floor * 8 +
      Math.floor(
        (((Math.atan2(position.getX(i), position.getZ(i)) + tau) % tau) * 8) /
          tau,
      ),
  )
  const c = new THREE.Color()
  return (types: number[], brightness: number, site: number) => {
    const active = floorForSector(site) === floor + 1
    for (let i = 0; i < sectors.length; i++) {
      const kind = types[sectors[i]]
      c.fromBufferAttribute(original, i)
      if (site === sectors[i]) c.set('#ffbf43')
      else if (kind < 0) c.multiplyScalar(0.16)
      else {
        c.lerp(tints[kind], 0.34).multiplyScalar(brightness)
        if (active) c.lerp(workLight, 0.4)
      }
      color.setXYZ(i, c.r, c.g, c.b)
    }
    color.needsUpdate = true
  }
}
// There is only one construction crew. Reuse its gantry at each site.
function gantry(r: number) {
  const b = new Batch()
  const half = pi / 8 - 1.42 / r
  for (const y of [0.35, 2.77])
    band(b, orange, r + 0.36, r + 0.85, y, 0.21, -half, 2 * half)
  for (let i = 0; i < 5; i++) {
    const a = half * (i * 0.5 - 1)
    at(b, a, r + 0.79, 0, () => {
      b.box(gold, 0, 1.66, 0, 0.135, 2.54, 0.18)
      b.box(lamp, 0, 2.89, 0, 0.25, 0.24, 0.31)
    })
    if (i < 4)
      at(b, a + half * 0.25, r + 0.81, 0, () => {
        const p = (r + 0.81) * Math.tan(half * 0.25)
        line(
          b,
          i % 2 ? dark : ivory,
          new THREE.Vector3(-p, 0.48, 0),
          new THREE.Vector3(p, 2.82, 0),
          0.108,
        )
      })
  }
  return b.mesh()
}
export function createTower() {
  const base = new THREE.Group(),
    roof = new THREE.Group()
  const floors = Array.from({ length: 7 }, () => new THREE.Group())
  const cars: {
    car: THREE.Mesh
    phase: number
    range: number
    start: number
  }[] = []
  const lights: ReturnType<typeof windowsOf>[] = []
  const rigs = [18, 13, 8.5].map(gantry)
  let rig: THREE.Mesh | undefined
  let site = -1
  let lightKey = ''
  const curb = new Batch()
  band(curb, ivory, 21.04, 21.64, -0.852, 0.825, -pi / 4, pi / 2)
  band(curb, stone, 21.48, 21.66, -0.861, 0.16, -pi / 4, pi / 2)
  attach(base, curb)
  const train = tram()
  const trips = new THREE.Group()
  trips.add(train)
  train.position.set(0, 0.09, 10.68)
  floors[5].add(trips)
  for (const front of [false, true]) {
    const start = front ? -pi / 4 : pi / 4
    const length = front ? pi / 2 : pi * 1.5
    const plaza = new Batch()
    terrace(plaza, 17.92, 21.6, start, length, front, true)
    attach(base, plaza, front)
    for (const [index, group] of floors.entries()) {
      const n = index + 1,
        r = radius(n)
      const b = new Batch(),
        lit = new Batch()
      shell(b, lit, n, r, start, length)
      if (!front) {
        for (const a of [-pi / 4, pi / 4])
          at(b, a, r, 0, () => {
            b.box(ivory, 0, 1.8, 0.06, 0.22, 3.6, 0.88)
            if (n === 4 || n === 6) {
              const length = n === 4 ? 5.49 : 4.99
              b.box(ivory, 0, -0.17, length / 2, 0.12, 0.33, length)
            }
          })
      }
      if (n === 4 || n === 6) {
        const street = new Batch()
        terrace(street, r, n === 4 ? 18.49 : 13.49, start, length, front)
        attach(group, street, front).userData.street = true
      }
      attach(group, b, front)
      lights.push(windowsOf(attach(group, lit, front, true), index))
      if (n === 1 || n === 4 || n === 6) {
        for (const a of front ? [0] : [pi / 2, pi, pi * 1.5]) {
          const car = liftCabin()
          car.castShadow = true
          car.userData.front = front
          car.rotation.y = a
          car.position.set(
            (r + 1.11) * Math.sin(a),
            1.1,
            (r + 1.11) * Math.cos(a),
          )
          const anchor = new THREE.Group()
          anchor.position.y = n === 1 && front ? 5.93 : 1.04
          group.add(anchor)
          anchor.add(car)
          cars.push({
            car,
            phase: a + n,
            start: index,
            range: (n === 1 ? 10.8 : 7.2) - anchor.position.y - 1,
          })
        }
      }
    }
    const park = new Batch()
    band(park, ivory, 0.01, 8.85, -0.37, 0.4, start, length)
    band(park, stone, 8.51, 8.66, 0.03, 0.19, start, length)
    for (let i = 0; i < (front ? 2 : 6); i++) {
      const angle = start + ((i + 0.5) * pi) / 4
      garden(park, 7.37, angle - 0.338, 0.67, i, !front && i % 2 === 0)
      at(park, angle, 5.25, 0.058, () => pedestrian(park, 0, 0, 3 + i))
    }
    if (!front) {
      dome(park)
      for (const [i, a] of [1.76, 2.14, 2.67].entries()) {
        at(park, a, 5.6, 0, () => {
          const height = 4.8 + i * 1.05
          park.cyl(ivory, 0, 1.48, 0, 0.4, 2.96)
          park.cyl(orange, 0, 2.89, 0, 0.52, 0.33)
          park.cyl(teal, 0, height * 0.5, 0, 0.105, height)
          park.orb(lamp, 0, height, 0, 0.24)
          if (i === 1) {
            park.cyl(orange, 0, 3.68, 0, 1.25, 0.17)
            park.cyl(stone, 0, 3.81, 0, 0.91, 0.16)
          }
          if (!i)
            park.shape(
              unitSphere,
              ivory,
              0,
              3.5,
              0,
              1.27,
              1.27,
              0.35,
              0,
              0,
              -0.52,
            )
        })
      }
    }
    attach(roof, park, front)
  }
  return {
    base,
    floors,
    roof,
    setSectors(types: number[], lighting = 1, workSite = -1) {
      const key = lighting + ':' + workSite + ':' + types.join(',')
      if (key === lightKey) return
      lightKey = key
      const brightness = [0.46, 1, 1.39][lighting] ?? 1
      for (const recolor of lights) recolor(types, brightness, workSite)
      if (site === workSite) return
      site = workSite
      rig?.removeFromParent()
      rig = undefined
      if (site >= 0) {
        const floor = floorForSector(site)
        rig = rigs[floor <= 3 ? 0 : floor <= 5 ? 1 : 2]
        rig.rotation.y = sectorAngle(site)
        floors[floor - 1].add(rig)
      }
    },
    tick(t: number) {
      for (const { car, phase, range, start } of cars) {
        car.position.y = range * (0.5 + 0.5 * Math.sin(t * 0.62 + phase))
        // Hide cars that travel through a missing floor, while respecting the cutout.
        const stop =
          start + Math.floor((car.parent!.position.y + car.position.y) / 3.6)
        car.parent!.visible = floors[stop].parent?.visible !== false
      }
      trips.rotation.y = t * 0.21 + 0.4
      const cut = floors[5].children.some((m) => m.userData.front && !m.visible)
      train.visible = !cut || Math.cos(trips.rotation.y) < 0.56
      if (rig) rig.visible = !cut || (site % 8 !== 0 && site % 8 !== 7)
    },
  }
}
