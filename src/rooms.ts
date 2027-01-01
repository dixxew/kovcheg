import * as THREE from 'three'

// Shared templates stay on the CPU. A complete furnished sector becomes one draw call.
const cube = new THREE.BoxGeometry()
const column = new THREE.CylinderGeometry(0.5, 0.5, 1, 12)
const potShape = new THREE.CylinderGeometry(0.5, 0.36, 1, 9)
const rock = new THREE.IcosahedronGeometry(0.55, 0)
const globe = new THREE.SphereGeometry(0.5, 8, 5)
const palette = new Map<string, THREE.Color>()
const paint = (hex: string) => {
  let color = palette.get(hex)
  if (!color) {
    color = new THREE.Color(hex)
    palette.set(hex, color)
  }
  return color
}
const cream = '#fff1cb',
  stone = '#e6c499',
  dark = '#203b48',
  teal = '#29616a',
  copper = '#e7742c',
  mint = '#79e9cb',
  gold = '#ffcb65',
  wood = '#ad6841',
  lightWood = '#e5a564',
  soil = '#5c4337',
  white = '#fff9e6'
const leaves = ['#538438', '#85b343', '#96c245', '#46784b']
const clothes = [
  '#e66c28',
  '#257b97',
  '#efbd4d',
  '#399185',
  '#dc6354',
  '#fcf1d9',
]

export class Batch {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private matrix = new THREE.Matrix4()
  private transform = new THREE.Matrix4()
  private normalMatrix = new THREE.Matrix3()
  private point = new THREE.Vector3()
  private rotation = new THREE.Quaternion()
  private angles = new THREE.Euler()
  private size = new THREE.Vector3()
  private position = new THREE.Vector3()

  // Local axes in a room follow its tangent and outward radius.
  local(
    x: number,
    y: number,
    z: number,
    yaw: number,
    sx: number,
    sy: number,
    sz: number,
    draw: () => void,
  ) {
    const parent = this.matrix
    const frame = new THREE.Matrix4()
      .makeRotationY(yaw)
      .scale(this.size.set(sx, sy, sz))
      .setPosition(x, y, z)
    this.matrix = parent.clone().multiply(frame)
    draw()
    this.matrix = parent
  }

  shape(
    shape: THREE.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    roll = 0,
    pitch = 0,
  ) {
    const offset = this.positions.length / 3,
      rgb = paint(color)
    this.rotation.setFromEuler(this.angles.set(pitch, yaw, roll, 'YXZ'))
    this.transform
      .compose(
        this.position.set(x, y, z),
        this.rotation,
        this.size.set(w, h, d),
      )
      .premultiply(this.matrix)
    this.normalMatrix.getNormalMatrix(this.transform)
    const p = shape.getAttribute('position'),
      n = shape.getAttribute('normal'),
      idx = shape.index
    for (let i = 0; i < p.count; i++) {
      const v = this.point
        .fromBufferAttribute(p, i)
        .applyMatrix4(this.transform)
      this.positions.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).applyNormalMatrix(this.normalMatrix)
      this.normals.push(v.x, v.y, v.z)
      this.colors.push(rgb.r, rgb.g, rgb.b)
    }
    if (idx)
      for (let i = 0; i < idx.count; i++)
        this.indices.push(offset + idx.getX(i))
    else for (let i = 0; i < p.count; i++) this.indices.push(offset + i)
  }
  box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    roll = 0,
    pitch = 0,
  ) {
    this.shape(cube, color, x, y, z, w, h, d, yaw, roll, pitch)
  }
  cyl(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
  ) {
    this.shape(column, color, x, y, z, w, h, d)
  }
  orb(color: string, x: number, y: number, z: number, w: number, h = w, d = w) {
    this.shape(rock, color, x, y, z, w, h, d)
  }
  mesh() {
    const g = new THREE.BufferGeometry()
    for (const [name, values] of Object.entries({
      position: this.positions,
      normal: this.normals,
      color: this.colors,
    })) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(values, 3))
    }
    g.setIndex(this.indices)
    g.computeBoundingSphere()
    return new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 }),
    )
  }
}

const half = Math.PI / 8

// Build annular sections instead of overlapping boxes, so that neighbouring
// sectors meet cleanly even when the camera is directly above the floor.
function arc(
  b: Batch,
  color: string,
  inner: number,
  outer: number,
  low: number,
  high: number,
  from = -half,
  to = half,
) {
  const pos: number[] = []
  const triangle = (a: number[], b: number[], c: number[]) =>
    pos.push(...a, ...b, ...c)
  function quad(a: number[], b: number[], c: number[], d: number[]) {
    triangle(a, b, c)
    triangle(a, c, d)
  }
  function edge(angle: number) {
    const x = Math.sin(angle),
      z = Math.cos(angle)
    return [
      [inner * x, low, inner * z],
      [outer * x, low, outer * z],
      [outer * x, high, outer * z],
      [inner * x, high, inner * z],
    ]
  }
  let [a, b0, c, d] = edge(from)
  quad(a, b0, c, d)
  const steps = Math.max(2, Math.ceil((to - from) * 12))
  for (let i = 1; i <= steps; i++) {
    const [e, f, g, h] = edge(from + ((to - from) * i) / steps)
    quad(d, c, g, h)
    quad(a, e, f, b0)
    quad(b0, f, g, c)
    if (inner > 0) quad(a, d, h, e)
    a = e
    b0 = f
    c = g
    d = h
  }
  quad(d, c, b0, a)
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  shape.computeVertexNormals()
  b.shape(shape, color, 0, 0, 0, 1, 1, 1)
}

function plant(b: Batch, x: number, z: number, scale = 1, y = 0) {
  b.local(x, y, z, 0, scale, scale, scale, () => {
    b.shape(potShape, '#c48551', 0, 0.22, 0, 0.58, 0.44, 0.58)
    b.cyl(soil, 0, 0.45, 0, 0.52, 0.06)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4
      b.shape(
        rock,
        leaves[i % 4],
        Math.sin(a) * 0.23,
        0.7 + i * 0.045,
        Math.cos(a) * 0.23,
        0.34,
        0.75,
        0.32,
        a,
        0,
        0.63,
      )
    }
  })
}
function bench(
  b: Batch,
  x: number,
  z: number,
  width: number,
  color = lightWood,
) {
  b.box(dark, x, 0.21, z, width - 0.2, 0.4, 0.48)
  b.box(color, x, 0.47, z, width, 0.14, 0.64)
  b.box(color, x, 0.77, z + 0.27, width, 0.56, 0.11)
}
function consoleDesk(b: Batch, x: number, z: number, w: number) {
  b.box(teal, x, 0.45, z, w - 0.19, 0.9, 0.74)
  b.box(cream, x, 0.94, z, w, 0.13, 0.86)
  b.box(dark, x, 1.36, z + 0.22, w * 0.72, 0.7, 0.13, 0, 0, 0.14)
  b.box('#48c6de', x, 1.36, z + 0.14, w * 0.64, 0.54, 0.04, 0, 0, 0.14)
  b.box(dark, x, 1.03, z - 0.18, w * 0.53, 0.06, 0.22)
  for (let i = 0; i < 4; i++)
    b.box(
      mint,
      x - w * 0.22 + i * w * 0.13,
      1.25,
      z + 0.086,
      0.12,
      0.08 + 0.08 * i,
      0.026,
    )
}
function table(b: Batch, x: number, z: number, w: number, d: number) {
  b.box(dark, x, 0.43, z, w * 0.54, 0.76, d * 0.63)
  b.box(lightWood, x, 0.87, z, w, 0.14, d)
}
function stool(b: Batch, x: number, z: number, color = copper) {
  b.cyl(dark, x, 0.21, z, 0.28, 0.4)
  b.cyl(color, x, 0.49, z, 0.64, 0.17)
}
function bookshelf(b: Batch, x: number, z: number, w: number) {
  b.box(wood, x, 1.1, z, w, 2.2, 0.46)
  for (let j = 0; j < 3; j++) {
    b.box(lightWood, x, 0.2 + j * 0.64, z - 0.08, w, 0.1, 0.51)
    for (let i = 0; i < 6; i++)
      b.box(
        [teal, cream, copper, lightWood, gold][(i + j) % 5],
        x + (i - 2.5) * w * 0.15,
        0.47 + j * 0.64,
        z - 0.23,
        w * 0.125,
        0.36 + ((i * 3 + j) % 4) * 0.045,
        0.23,
      )
  }
}
function bunk(b: Batch, x: number, z: number, linen: string, medical = false) {
  b.box(medical ? teal : wood, x, 0.27, z, 1.78, 0.51, 3.04)
  b.box(white, x, 0.6, z, 1.73, 0.27, 2.98)
  b.box(linen, x, 0.78, z - 0.49, 1.77, 0.16, 1.99)
  b.box(cream, x, 0.89, z + 0.38, 1.78, 0.09, 0.18)
  b.box(white, x, 0.83, z + 1, 1.28, 0.25, 0.58)
  b.box(medical ? white : lightWood, x, 0.75, z + 1.53, 1.92, 1.32, 0.19)
}
function lamp(b: Batch, x: number, z: number) {
  b.cyl(wood, x, 0.41, z, 0.66, 0.8)
  b.cyl(gold, x, 1.07, z, 0.12, 0.51)
  b.shape(potShape, '#fff5b9', x, 1.35, z, 0.54, 0.47, 0.54, 0, Math.PI)
}
function crate(b: Batch, x: number, y: number, z: number, c = lightWood) {
  b.box(c, x, y + 0.51, z, 1.31, 1, 1.13)
  b.box('#855032', x, y + 0.92, z, 1.35, 0.095, 1.16)
  b.box(cream, x, y + 0.56, z - 0.57, 0.48, 0.21, 0.03)
  for (const s of [-1, 1])
    b.box(wood, x + 0.52 * s, y + 0.49, z - 0.57, 0.11, 0.93, 0.06)
}

function person(b: Batch, i: number, stride = 0.3) {
  b.cyl('#ad916c', 0, 0.015, 0, 0.62, 0.016, 0.41)
  const shirt = clothes[i % clothes.length]
  const skin = ['#efb581', '#ad7049', '#d39266'][i % 3]
  for (const sign of [-1, 1]) {
    b.box(
      dark,
      sign * 0.107,
      0.37,
      sign * stride * 0.107,
      0.153,
      0.71,
      0.18,
      0,
      0,
      -sign * stride * 0.31,
    )
    b.box(
      '#273337',
      sign * 0.106,
      0.08,
      sign * stride * 0.205 - 0.055,
      0.18,
      0.13,
      0.29,
    )
    b.box(
      shirt,
      sign * 0.225,
      0.999,
      -sign * stride * 0.06,
      0.118,
      0.355,
      0.18,
      0,
      sign * 0.12,
      sign * stride * 0.3,
    )
    b.box(
      skin,
      sign * 0.25,
      0.73,
      -sign * stride * 0.142,
      0.1,
      0.27,
      0.12,
      0,
      0,
      sign * stride * 0.26,
    )
  }
  b.box(shirt, 0, 0.936, 0, 0.389, 0.581, 0.277)
  b.shape(globe, skin, 0, 1.428, -0.02, 0.37, 0.45, 0.36)
  b.shape(globe, i % 2 ? soil : dark, 0, 1.536, 0.02, 0.405, 0.311, 0.38)
  if (i % 4 === 0) b.cyl(copper, 0, 1.669, 0.01, 0.46, 0.104)
}

function garden(b: Batch, detail: boolean) {
  b.cyl('#78c5c6', 0, 0.08, -0.54, 3.2, 0.12, 2.7)
  for (let i = 0; i < 3; i++) {
    const x = [-2.35, 0.15, 2.41][i],
      z = i === 1 ? 1.38 : 0.41
    b.cyl('#709d49', x, 0.13, z, 2, 0.19, 1.61)
    b.cyl(wood, x, 0.94, z, 0.21, 1.62)
    for (let j = 0; j < 5; j++)
      b.orb(
        leaves[(i + j) % 4],
        x + Math.sin(j * 2.4) * 0.49,
        1.77 + j * 0.13,
        z + Math.cos(j * 2.4) * 0.38,
        1.3,
        1.18,
        1.13,
      )
  }
  bench(b, -2.5, -1.47, 1.62)
  if (detail) {
    for (let j = 0; j < 9; j++)
      b.orb(
        j % 3 ? '#a1a48e' : gold,
        0.3 + Math.sin(j * 1.93) * 1.5,
        0.23,
        Math.cos(j * 1.93) * 1.32 - 0.44,
        0.38,
        0.32,
        0.34,
      )
    plant(b, 2.55, -1.43, 0.93)
  }
}

function greenhouse(b: Batch, detail: boolean) {
  for (let i = -1; i <= 1; i++) {
    const x = i * 2.34
    b.box(teal, x, 0.29, 0, 1.8, 0.55, 3.84)
    b.box(cream, x, 0.62, 0, 1.9, 0.18, 3.88)
    b.box(soil, x, 0.729, 0, 1.62, 0.06, 3.66)
    for (let j = 0; j < 5; j++) {
      const z = (j - 2) * 0.713
      if (detail) {
        for (const s of [-1, 1]) {
          b.orb(
            leaves[(j + i + 2) % 4],
            x + s * 0.43,
            0.97,
            z,
            0.83,
            0.68,
            0.78,
          )
          if (j % 2 === 0)
            b.orb(i === 1 ? '#f46533' : '#bfda50', x + s * 0.4, 1.166, z, 0.39)
        }
      } else b.orb(leaves[(j + i + 2) % 4], x, 0.918, z, 1.54, 0.6, 0.77)
    }
    for (const s of [-1, 1])
      b.box(teal, x + s * 0.84, 1.32, 1.72, 0.1, 1.55, 0.1)
    b.box('#daffd4', x, 2.11, 1.7, 1.92, 0.17, 0.27)
  }
}
function apartment(b: Batch, detail: boolean, seed: number) {
  b.box('#a97958', 0.5, 0.038, -0.14, 4.91, 0.039, 3.83)
  b.box('#dcac72', 0.5, 0.072, -0.14, 4.66, 0.038, 3.53)
  bunk(b, -1.68, 0.22, [teal, copper, '#538d93'][seed % 3])
  lamp(b, -0.28, 1.54)
  bench(b, 1.74, 1.32, 2.11, '#76ada6')
  b.cyl(wood, 1.68, 0.38, 0.19, 1.19, 0.67)
  b.cyl(cream, 1.68, 0.76, 0.19, 1.26, 0.11)
  if (detail) {
    bookshelf(b, 1.87, -1.71, 2.25)
    plant(b, -2.98, 1.52, 1.25)
    plant(b, 0.16, -1.4, 0.74)
    b.box(white, 1.72, 0.86, 0.27, 0.52, 0.04, 0.31, 0.16)
  }
}
function utility(b: Batch, detail: boolean, water = false) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 2.14
    b.cyl(dark, x, 0.24, 0.63, 1.89, 0.44)
    b.cyl(water ? '#42bfd5' : '#406b86', x, 1.2, 0.63, 1.56, 1.95)
    for (const y of [0.5, 1.93])
      b.cyl(water ? cream : teal, x, y, 0.63, 1.71, 0.19)
    b.cyl(white, x, 2.21, 0.63, 1.68, 0.115)
    b.cyl(water ? '#6cdeff' : mint, x, 2.31, 0.63, 1.3, 0.12)
    b.cyl(dark, x, 2.414, 0.63, 0.54, 0.104)
    b.box(mint, x, 1.14, -0.146, 0.23, 1.13, 0.09)
    if (detail) {
      b.box(copper, x + 0.62, 1.7, 0.45, 0.14, 1.83, 0.42)
      b.cyl(wood, x, 2.58, 0.63, 0.15, 0.25)
    }
  }
  b.box(water ? '#3294b6' : copper, 0, 2.74, 0.63, 4.57, 0.14, 0.18)
  if (water) {
    for (const i of [-1, 1]) {
      b.box(white, i * 1.67, 0.43, -1.42, 3.08, 0.82, 1.01)
      b.box('#56d2e8', i * 1.67, 0.86, -1.42, 2.75, 0.081, 0.72)
    }
  } else consoleDesk(b, 0, -1.45, 3.84)
}
function workshop(b: Batch, detail: boolean) {
  for (const s of [-1, 1]) {
    const x = s * 2.13
    b.box(dark, x, 0.3, 0.44, 1.95, 0.56, 2.19)
    b.cyl(copper, x, 0.72, 0.44, 1.07, 0.27)
    b.box(copper, x, 1.51, 0.44, 0.42, 1.59, 0.48, 0, -s * 0.2)
    b.orb(dark, x + s * 0.15, 2.2, 0.44, 0.59)
    b.box(copper, x - s * 0.57, 2.35, 0.44, 1.71, 0.38, 0.46, 0, s * 0.14)
    b.box(teal, x - s * 1.36, 2.08, 0.44, 0.27, 0.73, 0.32)
    b.box(gold, x - s * 1.36, 1.63, 0.44, 0.13, 0.28, 0.15)
  }
  b.box('#637782', 0, 0.52, -1.34, 6.52, 0.88, 0.84)
  for (let i = 0; i < 10; i++)
    b.box(
      i % 2 ? dark : stone,
      (i - 4.5) * 0.622,
      0.99,
      -1.34,
      0.4,
      0.105,
      0.82,
    )
  if (detail) crate(b, -0.53, 1.06, -1.33)
}
function train(b: Batch, detail: boolean) {
  for (const z of [-1.12, 0.1]) b.box(dark, 0, 0.18, z, 6.55, 0.16, 0.13)
  b.box(teal, 0, 0.57, -0.5, 6.37, 0.57, 1.57)
  b.box(cream, 0, 1.28, -0.5, 6.3, 1.16, 1.64)
  b.box(copper, 0, 0.88, -0.5, 6.42, 0.16, 1.7)
  b.box(white, 0, 1.94, -0.5, 6.08, 0.19, 1.58)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.87
    b.box(dark, x, 1.41, -0.5, 0.71, 0.65, 1.69)
    if (detail) b.box('#68b8bf', x, 1.42, -0.5, 0.56, 0.5, 1.703)
  }
  for (const s of [-1, 1]) {
    b.box(teal, s * 3.13, 1.38, -0.5, 0.19, 0.68, 1.46)
    b.box(gold, s * 3.19, 0.87, -0.5, 0.15, 0.19, 1.03)
  }
  bench(b, 0, 1.55, 3.94)
}
function clinic(b: Batch, detail: boolean) {
  for (const s of [-1, 1]) {
    bunk(b, s * 2.16, -0.05, '#89dce6', true)
    b.box(teal, s * 1.04, 1.21, 0.85, 0.071, 2.4, 0.08)
    b.box(mint, s * 1.04, 2.15, 0.85, 0.35, 0.47, 0.23)
  }
  b.box('#168193', 0, 1.6, 1.54, 1.64, 1.68, 0.22)
  b.box(white, 0, 1.6, 1.4, 1.17, 0.37, 0.11)
  b.box(white, 0, 1.6, 1.4, 0.37, 1.17, 0.11)
  b.box('#168193', 0, 2.46, 1.62, 1.68, 0.09, 1.29)
  b.box(white, 0, 2.52, 1.62, 1.06, 0.04, 0.32)
  b.box(white, 0, 2.52, 1.62, 0.32, 0.04, 1.04)
  if (detail) consoleDesk(b, 0, -1.47, 1.82)
}
function classRoom(b: Batch, detail: boolean) {
  b.box(wood, 0, 1.56, 1.97, 5.63, 1.82, 0.15)
  b.box(teal, 0, 1.56, 1.85, 5.4, 1.63, 0.1)
  for (let row = 0; row < 3; row++)
    b.box(
      cream,
      -1.08 + row * 0.36,
      1.99 - row * 0.4,
      1.785,
      1.48 + row * 0.4,
      0.057,
      0.032,
    )
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 2.12,
      z = i < 3 ? 0.69 : -1.04
    table(b, x, z, 1.65, 0.81)
    stool(b, x, z - 0.68, i % 2 ? teal : copper)
    if (detail) {
      b.box('#cce8ec', x, 0.98, z, 0.53, 0.064, 0.42, 0.18)
      b.box(gold, x + 0.49, 0.995, z, 0.18, 0.11, 0.25)
    }
  }
}
function canteen(b: Batch, detail: boolean) {
  b.box(wood, 0, 0.51, 1.62, 6.12, 1, 0.95)
  b.box(cream, 0, 1.08, 1.62, 6.27, 0.18, 0.99)
  for (let i = 0; i < 5; i++) {
    b.box(dark, (i - 2) * 1.13, 1.23, 1.62, 0.93, 0.12, 0.7)
    b.box(
      [copper, gold, '#a8bd45'][i % 3],
      (i - 2) * 1.13,
      1.31,
      1.62,
      0.82,
      0.1,
      0.59,
    )
  }
  for (const s of [-1, 1]) {
    const x = s * 1.79
    b.cyl(wood, x, 0.43, -0.65, 0.43, 0.83)
    b.cyl(lightWood, x, 0.92, -0.65, 1.96, 0.21)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.786
      stool(b, x + Math.sin(a) * 1.28, -0.65 + Math.cos(a) * 1.28)
      if (detail)
        b.cyl(
          white,
          x + Math.sin(a) * 0.59,
          1.05,
          -0.65 + Math.cos(a) * 0.59,
          0.48,
          0.06,
        )
    }
    if (detail) plant(b, x, -0.65, 0.35, 1.045)
  }
}
function laboratory(b: Batch, detail: boolean) {
  consoleDesk(b, 1.72, 0.92, 2.89)
  stool(b, 1.72, -0.06, teal)
  b.box(white, -1.49, 0.47, 0.29, 2.57, 0.96, 2.34)
  b.cyl(teal, -1.49, 1.15, 0.29, 2, 0.29)
  b.shape(globe, '#61ccdf', -1.49, 1.92, 0.29, 1.53, 1.53, 1.53)
  b.cyl(mint, -1.49, 1.92, 0.29, 1.77, 0.165)
  table(b, 0, -1.46, 5.6, 0.81)
  for (let i = 0; i < (detail ? 9 : 4); i++) {
    const x = i * 0.5 - 1.97
    b.cyl([mint, '#e79563', '#90ddef'][i % 3], x, 1.21, -1.46, 0.32, 0.54)
    b.cyl(white, x, 1.55, -1.46, 0.17, 0.17)
  }
}
function warehouse(b: Batch, detail: boolean) {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.55
    crate(b, x, 0, 1.06)
    crate(b, x, 1.05, 1.06, i === 0 ? teal : lightWood)
    if (detail && i % 2 === 0) crate(b, x, 2.1, 1.06, stone)
    if (i !== 1) crate(b, x, 0, -0.96, i === 2 ? teal : lightWood)
  }
}
function construction(b: Batch) {
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      b.box(copper, 3 * s, 1.42, t * 1.75, 0.15, 2.84, 0.15)
      if (t === 1) b.box(gold, 3 * s, 2.78, 0, 0.18, 0.17, 3.8)
    }
  b.box(gold, 0, 2.78, 1.75, 6.12, 0.17, 0.17)
  b.box(dark, 0, 0.48, -1.8, 6, 0.49, 0.15)
  for (let i = 0; i < 9; i++)
    b.box(gold, (i - 4) * 0.68, 0.48, -1.81, 0.32, 0.5, 0.21, 0, 0.36)
  crate(b, 1.65, 0, 0.45)
  crate(b, 1.65, 1.04, 0.45)
  for (let i = 0; i < 4; i++)
    b.box(stone, -1.31, 0.1 + i * 0.21, 0.14, 2.16, 0.19, 1.72)
}
const tint = [
  '#74984b',
  '#90bb56',
  '#e9a365',
  '#51b5d3',
  '#e68538',
  '#7b9dbc',
  '#50c9b8',
  '#efc55b',
  '#dc7147',
  '#75d1da',
  '#9285cf',
  '#c99861',
]

function furnish(b: Batch, kind: number, details: boolean, seed: number) {
  switch (kind) {
    case 0:
      garden(b, details)
      break
    case 1:
      greenhouse(b, details)
      break
    case 2:
      apartment(b, details, seed)
      break
    case 3:
      utility(b, details)
      break
    case 4:
      workshop(b, details)
      break
    case 5:
      train(b, details)
      break
    case 6:
      clinic(b, details)
      break
    case 7:
      classRoom(b, details)
      break
    case 8:
      canteen(b, details)
      break
    case 9:
      utility(b, details, true)
      break
    case 10:
      laboratory(b, details)
      break
    case 11:
      warehouse(b, details)
      break
    default:
      construction(b)
  }
}
function commonRoom(b: Batch, kind: number, seed: number) {
  if (kind === 1 || kind === 0) {
    for (let i = -1; i <= 1; i++) plant(b, i * 1.22, 0, 1.09)
  } else if (kind === 2 || kind === 7 || kind === 8) {
    bench(b, 0, -0.36, 3.52, kind === 7 ? teal : copper)
    b.cyl(wood, 0, 0.29, 0.66, 0.48, 0.55)
    b.cyl(cream, 0, 0.64, 0.66, 1.04, 0.16)
    plant(b, 1.54, 0.48, 0.72)
  } else if (kind === 11 || kind === 4 || kind < 0) {
    crate(b, -0.81, 0, 0.04)
    crate(b, 0.81, 0, 0.04)
    crate(b, 0.81, 1.01, 0.04, copper)
  } else {
    b.local(0, 0, 0, Math.PI, 1, 1, 1, () => {
      consoleDesk(b, 0, 0.4, 3.11)
      stool(b, 0, -0.49, clothes[seed % 6])
    })
  }
}
function hub() {
  const b = new Batch()
  b.cyl(teal, 0, 0.18, 0, 3.19, 0.36)
  b.cyl(copper, 0, 1.65, 0, 2.51, 3.21)
  b.cyl(dark, 0, 1.62, 0, 2.576, 2.61)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    b.local(1.2 * Math.sin(a), 0, 1.2 * Math.cos(a), a, 1, 1, 1, () => {
      b.box(copper, 0.479, 1.69, 0, 0.154, 3.22, 0.31)
      b.box(i % 2 ? teal : gold, 0, 1.456, 0.09, 0.75, 2.21, 0.139)
      b.box(dark, 0, 1.43, 0.17, 0.031, 2.18, 0.042)
      b.box(white, 0, 2.76, 0.133, 0.62, 0.096, 0.082)
    })
  }
  b.cyl('#f08d37', 0, 3.212, 0, 2.79, 0.312)
  b.cyl('#8a4b36', 0, 3.386, 0, 1.74, 0.06)
  b.cyl('#4f7882', 0, 3.43, 0, 1.55, 0.069)
  const inside = new THREE.Group()
  inside.add(b.mesh())
  return inside
}

function buildSector(
  n: number,
  i: number,
  r: number,
  kind: number,
  detail: boolean,
) {
  const b = new Batch()
  const accent = tint[kind] ?? gold
  const seed = n * 8 + i
  arc(b, stone, 0, r, -0.32, -0.05)
  arc(b, '#f8ddba', 0, r, -0.05, 0)
  arc(
    b,
    kind === 0 ? '#abbe74' : '#caab88',
    r * 0.62,
    r - 0.42,
    0,
    0.038,
    -half + 0.012,
    half - 0.012,
  )
  arc(b, accent, r * 0.607, r * 0.62, 0, 0.052, -half + 0.012, half - 0.012)
  arc(b, teal, r - 0.42, r - 0.17, 0, 0.91)
  arc(b, cream, r - 0.45, r - 0.14, 0.91, 1.04)
  arc(b, white, r * 0.532, r * 0.537, 0, 0.025)
  // The cut opens along the boundaries after sectors 0 and 6.
  if (detail || (i !== 0 && i !== 6)) {
    b.local(0, 0, 0, half, 1, 1, 1, () => {
      b.box(teal, 0, 0.821, r * 0.808, 0.178, 1.641, r * 0.36)
      b.box(cream, 0, 1.69, r * 0.808, 0.228, 0.126, r * 0.36)
      b.box(stone, 0, 0.71, r * 0.345, 0.125, 1.42, r * 0.178)
      if (detail) {
        b.box(cream, 0, 1.47, r * 0.345, 0.2, 0.1, r * 0.178)
        b.box(cream, 0, 1.22, r - 0.35, 0.4, 2.44, 0.47)
        b.box(dark, 0, 1.23, r * 0.65, 0.24, 0.54, 0.48)
        b.box(gold, 0, 1.23, r * 0.646, 0.26, 0.23, 0.49)
      }
    })
  }
  if (!detail && (i === 1 || i === 6)) {
    const sign = i === 1 ? 1 : -1
    // Edge lighting and columns keep each storey legible in a distant cross-section.
    b.local(0, 0, 0, -sign * half, 1, 1, 1, () => {
      b.box(teal, 0.12 * sign, 3.151, r * 0.555, 0.29, 0.215, r * 0.852)
      b.box('#ffce74', 0.012 * sign, 3.016, r * 0.555, 0.104, 0.075, r * 0.821)
      for (const depth of [0.221, 0.616]) {
        b.box(wood, 0.278 * sign, 1.56, depth * r, 0.218, 3.115, 0.21)
        b.box(gold, 0.169 * sign, 1.675, depth * r, 0.055, 2.38, 0.092)
        b.box(cream, 0.278 * sign, 0.17, depth * r, 0.316, 0.34, 0.338)
      }
      b.box(accent, 0.053 * sign, -0.036, r * 0.79, 0.158, 0.067, r * 0.32)
      if (r > 10) {
        const scale = r * 0.047
        b.local(0.55 * sign, 0.05, r * 0.674, 0, scale, scale, scale, () =>
          plant(b, 0, 0),
        )
        b.local(
          0.83 * sign,
          0.05,
          r * 0.434,
          1.6 * sign,
          0.74,
          0.74,
          0.74,
          () => person(b, seed + 3),
        )
      }
    })
  }
  const size = r * 0.067
  b.local(
    0,
    0.044,
    r * 0.787,
    0,
    size,
    Math.min(1.04, 0.61 + size * 0.39),
    size,
    () => {
      furnish(b, kind, detail, seed)
    },
  )
  if (detail) {
    for (const s of [-1, 1]) {
      const a = s * 0.246
      arc(b, teal, r * 0.621, r * 0.621 + 0.135, 0, 0.67, a - 0.108, a + 0.108)
      arc(
        b,
        cream,
        r * 0.621 - 0.036,
        r * 0.621 + 0.159,
        0.67,
        0.769,
        a - 0.108,
        a + 0.108,
      )
      arc(
        b,
        accent,
        r * 0.621 - 0.05,
        r * 0.621 + 0.16,
        0.528,
        0.59,
        a - 0.108,
        a + 0.108,
      )
    }
    for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.181
      b.local(
        (r - 0.39) * Math.sin(a),
        0,
        (r - 0.39) * Math.cos(a),
        a,
        1,
        1,
        1,
        () => {
          b.box(dark, 0, 1.52, 0, r * 0.17, 1.024, 0.145)
          b.box('#3e969f', 0, 1.515, -0.036, r * 0.155, 0.868, 0.14)
          b.box(cream, 0, 2.072, 0, r * 0.182, 0.117, 0.204)
          b.box(mint, 0, 1.081, -0.092, r * 0.12, 0.079, 0.114)
        },
      )
    }
  }
  // Two clear spokes connect the inner elevator lobby to the ring street.
  if (i === 0 || i === 4) {
    for (const side of [-1, 1]) {
      b.box(
        '#ffedbf',
        side * r * 0.054,
        0.02,
        r * 0.323,
        0.083,
        0.024,
        r * 0.272,
      )
      if (detail && r > 10) plant(b, side * r * 0.12, r * 0.409, 0.73)
    }
  } else if (r > 10) {
    arc(
      b,
      '#c49166',
      r * 0.23,
      r * 0.448,
      0,
      0.046,
      -half + 0.021,
      half - 0.021,
    )
    arc(
      b,
      teal,
      r * 0.23,
      r * 0.23 + 0.153,
      0.046,
      1.239,
      -half + 0.021,
      half - 0.021,
    )
    arc(
      b,
      cream,
      r * 0.23 - 0.025,
      r * 0.23 + 0.198,
      1.239,
      1.344,
      -half + 0.021,
      half - 0.021,
    )
    b.local(0, 0.052, r * 0.344, 0, r * 0.048, 0.76, r * 0.065, () =>
      commonRoom(b, kind, seed),
    )
  } else {
    b.local(0, 0, r * 0.364, Math.PI, 0.72, 0.68, 0.72, () => {
      bench(b, 0, 0, 2.19, accent)
    })
  }
  if (detail && r > 10) {
    const a = -0.32
    b.local(
      Math.sin(a) * r * 0.58,
      0.033,
      Math.cos(a) * r * 0.58,
      a,
      0.85,
      0.85,
      0.85,
      () => plant(b, 0, 0),
    )
  }
  const group = new THREE.Group(),
    mesh = b.mesh()
  mesh.castShadow = detail
  mesh.receiveShadow = true
  group.rotation.y = (2 * i + 1) * half
  group.userData.sector = mesh.userData.sector = i
  group.add(mesh)
  return group
}

export function createRooms(
  n: number,
  kinds: number[],
  detail = true,
  levels: number[] = [],
) {
  const group = new THREE.Group()
  const radius = n <= 3 ? 18 : n <= 5 ? 13 : 8.5
  for (let i = 0; i < 8; i++) {
    const kind = kinds[(kinds.length > 8 ? (n - 1) * 8 : 0) + i] ?? -1
    const sector = buildSector(n, i, radius, kind, detail)
    const b = new Batch(),
      scale = radius > 10 ? 0.76 : 0.59
    b.local(0, 0, 0, Math.PI / 2, scale, scale, scale, () =>
      person(b, i + n, detail ? 1 : 0.3),
    )
    if (detail && levels[i] > 1 && kind >= 0) {
      const plaque = new Batch()
      const r = radius * 0.64
      plaque.box(dark, 0, 1.52, r, 1.38, 0.55, 0.16)
      for (let j = 0; j < levels[i]; j++)
        plaque.box(
          gold,
          (j - (levels[i] - 1) / 2) * 0.36,
          1.52,
          r + 0.11,
          0.23,
          0.27,
          0.11,
        )
      for (const d of [-1, 1])
        plaque.box(copper, 0.62 * d, 0.75, r, 0.08, 1.5, 0.1)
      const marker = plaque.mesh()
      marker.userData.sector = i
      sector.add(marker)
    }
    const walker = b.mesh()
    if (detail) {
      // Blend between opposite arm and leg poses without extra draws for individual limbs.
      const other = new Batch()
      other.local(0, 0, 0, Math.PI / 2, scale, scale, scale, () =>
        person(other, i + n, -1),
      )
      const pose = other.mesh()
      walker.geometry.morphAttributes.position = [
        pose.geometry.getAttribute('position'),
      ]
      walker.geometry.morphAttributes.normal = [
        pose.geometry.getAttribute('normal'),
      ]
      walker.updateMorphTargets()
      pose.geometry.dispose()
      pose.material.dispose()
    }
    walker.userData.sector = i
    walker.name = 'walker'
    walker.castShadow = false
    sector.add(walker)
    group.add(sector)
  }
  group.userData.walkRadius = radius * 0.532
  group.add(hub())
  animateRooms(group, 0)
  return group
}

export function animateRooms(group: THREE.Group, t: number) {
  const r = group.userData.walkRadius
  for (const sector of group.children) {
    const i = sector.userData.sector
    if (i === undefined) continue
    const walker = sector.getObjectByName('walker')! as THREE.Mesh
    const phase = i * 2.16 + t * 0.31
    const angle = 0.29 * Math.sin(phase)
    if (walker.morphTargetInfluences) {
      const step = Math.sin(angle * r * 9)
      walker.morphTargetInfluences[0] =
        0.5 + 0.5 * step * Math.abs(Math.tanh(Math.cos(phase) * 5))
    }
    walker.position.set(
      Math.sin(angle) * r,
      0.042 + 0.024 * Math.abs(Math.sin(t * 5 + i)),
      Math.cos(angle) * r,
    )
    walker.rotation.y =
      angle + ((Math.tanh(Math.cos(phase) * 10) + 1) * Math.PI) / 2
  }
}
