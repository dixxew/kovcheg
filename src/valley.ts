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
export function makeValley(w: World) {
  const root = new T.Group()
  const season = Math.floor((w.day % 360) / 90)
  const winter = season === 3
  let seed = 942
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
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
