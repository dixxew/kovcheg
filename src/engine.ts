import * as T from 'three'
import { architecture } from './architecture'
import { createTower } from './tower'
import { createRooms, animateRooms } from './rooms'
import { makeValley, plots, valleyKey } from './valley'
import { radius, sectorAngle, visible, type Mode } from './cutaway'
import type { World } from './world'
import { kinds, indexOfSite } from './economy'

type Target = { floor?: number; sector?: number; land?: number }
type State = {
  mode: Mode
  floor: number
  hidden: Set<number>
  selected: number
  district?: {
    region: number
    monument: boolean
    count: number
    building: boolean
    sites: boolean[]
    nature: number
    work: number
  }
}
const TAU = Math.PI * 2
const limit = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi))
function release(root: T.Object3D) {
  root.removeFromParent()
  const geometries = new Set<T.BufferGeometry>(),
    materials = new Set<T.Material>()
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose()
    if (o instanceof T.Mesh) {
      geometries.add(o.geometry)
      for (const mat of [o.material].flat()) materials.add(mat)
    }
  })
  geometries.forEach((g) => g.dispose())
  materials.forEach((m) => m.dispose())
}
export function createEngine(
  canvas: HTMLCanvasElement,
  onTap: (hit: Target) => void,
) {
  const pins = document.getElementById('pins')!
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 420)
  const sun = new T.DirectionalLight(0xfff0d7, 2.4)
  sun.position.set(-32, 53, 28)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -36,
    right: 36,
    top: 40,
    bottom: -36,
    near: 1,
    far: 130,
  })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.035
  sun.shadow.radius = 3
  const sky = new T.HemisphereLight(0xfffaff, 0xd3ddd9, 1.65)
  const rim = new T.DirectionalLight(0xd0eeff, 1.15)
  rim.position.set(13, 20, -42)
  scene.add(sun, sky, rim)
  const tower = createTower()
  const floors = tower.floors.map((shell, i) => {
    const floor = new T.Group()
    floor.position.y = i * 3.6
    floor.userData.floor = i + 1
    floor.add(shell)
    scene.add(floor)
    return { floor, shell, interior: null as T.Group | null, key: '' }
  })
  tower.roof.position.y = 25.2
  tower.roof.userData.floor = 7
  tower.base.userData.floor = 1
  scene.add(tower.base, tower.roof)
  const spotlight = new T.Mesh(
    new T.RingGeometry(0.2, 1, 64, 1, -Math.PI / 2, Math.PI / 4),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.26,
      color: 0xffae28,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
    }),
  )
  spotlight.rotation.order = 'YXZ'
  spotlight.rotation.x = -Math.PI / 2
  spotlight.renderOrder = 10
  scene.add(spotlight)
  const ray = new T.Raycaster()
  let valley: ReturnType<typeof makeValley> | undefined,
    vkey = ''
  let decor: T.Group | undefined,
    design = '',
    height = 7
  let mode: Mode = 'city',
    floor = 0,
    zoom = 1,
    yaw = 0,
    tilt = 0.34,
    scale = 1,
    dirty = true,
    last = -1,
    previousTime = 0,
    elapsed = 0
  let top = 120,
    bottom = 160,
    left = 0,
    right = 0,
    stamp = '',
    shiftX = 0,
    shiftY = 0
  const target = new T.Vector3(),
    aim = new T.Vector3()
  const current = { yaw, tilt, zoom }
  let fade = 0
  // Each facade owns its batch materials. Keep room materials untouched.
  function shade(shell: T.Group, dim: boolean, opacity: number) {
    shell.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const m = o.material
      if (!o.userData.tint) o.userData.tint = m.color.clone()
      m.color.copy(o.userData.tint).multiplyScalar(dim ? 0.34 : 1)
      if (m.transparent !== opacity < 1) {
        m.transparent = opacity < 1
        m.depthWrite = !m.transparent
        m.needsUpdate = true
      }
      m.opacity = opacity
      o.castShadow = opacity === 1 && !m.isMeshBasicMaterial
    })
  }
  let quiet = false,
    paused = false
  function project() {
    const wide = innerWidth - left - right,
      tall = innerHeight - top - bottom
    const span =
      mode === 'valley'
        ? 105
        : mode === 'floor'
          ? (floor === 1
              ? 22
              : floor === 4 || floor === 6
                ? radius(floor - 1)
                : radius(floor)) * 2.28
          : 52
    const h = mode === 'valley' ? 78 : mode === 'floor' ? span * 0.95 : 43
    scale = Math.max(0.5, Math.min(wide / span, tall / h)) * current.zoom
    const x = (left - right) / 2 + shiftX,
      y = (top - bottom) / 2 + shiftY
    camera.left = (-innerWidth / 2 - x) / scale
    camera.right = (innerWidth / 2 - x) / scale
    camera.top = (innerHeight / 2 + y) / scale
    camera.bottom = (-innerHeight / 2 + y) / scale
    const a = current.yaw,
      b = current.tilt
    camera.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(135)
      .add(aim)
    camera.lookAt(aim)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function positionLabels() {
    if (!pins.childElementCount) return
    const used: { x: number; y: number }[] = []
    for (let i = 0; i < pins.children.length; i++) {
      const node = pins.children[i] as HTMLElement
      const angle = sectorAngle(i)
      const r = radius(floor) * 0.84
      const [x, z] =
        mode === 'valley'
          ? plots[i]
          : [r * Math.sin(angle), r * Math.cos(angle)]
      const p = new T.Vector3(x, mode === 'valley' ? 3 : 1.55, z).project(
        camera,
      )
      const u = limit(((p.x + 1) * innerWidth) / 2, 23, innerWidth - 23),
        v = ((1 - p.y) * innerHeight) / 2
      node.hidden =
        v < top + 12 ||
        v > innerHeight - bottom - 15 ||
        Math.abs(p.x) > 1.1 ||
        used.some((pos) => Math.abs(pos.x - u) < 40 && Math.abs(pos.y - v) < 40)
      if (!node.hidden) {
        used.push({ x: u, y: v })
        node.style.left = u + 'px'
        node.style.top = v + 'px'
      }
    }
  }
  function home() {
    zoom = 1
    shiftX = shiftY = 0
    yaw = mode === 'valley' ? -0.15 : mode === 'city' ? -0.12 : 0
    tilt =
      mode === 'floor'
        ? 0.88
        : mode === 'valley'
          ? 0.88
          : mode === 'cut'
            ? 0.25
            : 0.51
    target.set(
      0,
      mode === 'floor'
        ? floor > 1
          ? -1
          : 1
        : mode === 'valley'
          ? 1
          : height === 7
            ? 12
            : Math.max(1, height * 1.7),
      mode === 'valley' ? 3 : 0,
    )
    dirty = true
  }
  function bounds(t: number, b: number, l = 0, r = 0) {
    top = t
    bottom = b
    left = l
    right = r
    dirty = true
  }
  function resize() {
    gl.setPixelRatio(
      Math.min(window.devicePixelRatio, innerWidth < 800 ? 2 : 1.55),
    )
    gl.setSize(innerWidth, innerHeight, false)
    dirty = true
  }
  function sync(w: World, state: State, reduced: boolean) {
    quiet = reduced
    paused = w.paused
    const next = state.mode,
      solo = next === 'floor'
    const d = state.district
    const count = d?.count ?? 7
    const change = next !== mode || state.floor !== floor || height !== count
    height = count
    mode = next
    floor = state.floor
    const types = d ? w.sectors.map((r) => r.kind) : kinds(w)
    const landKey = d
      ? [d.region, d.sites.join(), Math.floor(d.nature / 10)].join(':')
      : valleyKey(w)
    const shape = d ? [d.region, count, d.building, d.monument].join(':') : ''
    const phase = Math.floor((w.day % 60) / 15)
    const key = [
      mode,
      floor,
      phase,
      w.policies[1],
      w.job?.site,
      w.works?.id,
      ...state.hidden,
      w.sectors.map((s) => s.level).join(','),
      types.join(','),
      landKey,
      shape,
      d?.work,
    ].join(':')
    if (change || !stamp) home()
    spotlight.visible = solo && state.selected >= 0
    if (spotlight.visible) {
      spotlight.rotation.y = ((state.selected % 8) * Math.PI) / 4
      spotlight.position.y = 1
      spotlight.scale.setScalar(radius(floor))
    }
    dirty = true
    if (stamp === key) return
    tower.setSectors(
      types,
      w.policies[1],
      d?.work ??
        w.works?.id ??
        (w.job && w.job.site < 9 ? indexOfSite(w.job.site) : -1),
    )
    stamp = key
    const night = phase === 1
    document.body.classList.toggle('night', night)
    sky.intensity = night ? 0.78 : 1.65
    sun.intensity = night ? 0.58 : 2.4
    sun.color.set(night ? 0x93bdff : phase === 3 ? 0xffce98 : 0xfff0d7)
    rim.intensity = night ? 0.83 : 1.15
    const cut = mode === 'cut'
    const show = visible(solo ? floor : 0, cut ? state.hidden : new Set())
    if (d && shape !== design) {
      if (decor) release(decor)
      decor = architecture(d.region, count, d.building, d.monument)
      scene.add(decor)
      design = shape
    }
    if (decor) decor.visible = !cut && !solo
    if (landKey !== vkey) {
      if (valley) release(valley.root)
      valley = makeValley(w, d?.region, d?.sites, d?.nature)
      vkey = landKey
      scene.add(valley.root)
    }
    if (valley) valley.root.position.y = solo ? -3.6 * (floor - 1) : 0
    scene.fog = new T.Fog(0xc0d9df, 143, 204)
    tower.base.visible = count > 0 && (!solo || floor === 1)
    if (change || quiet) fade = solo && !quiet && floor < count ? 0.48 : 0
    tower.roof.visible = !solo && show.includes(7) && count === 7 && !d?.region
    for (const group of [tower.base, tower.roof])
      group.traverse((o) => {
        if (o.userData.front) o.visible = !cut
      })
    floors.forEach((f, i) => {
      const focus = solo && i + 1 === floor
      const above = solo && i === floor
      f.floor.visible =
        i < count &&
        (solo ? i < floor || (above && fade > 0) : show.includes(i + 1))
      f.floor.position.y = (solo ? i + 1 - floor : i) * 3.6
      shade(f.shell, solo && i + 1 < floor, above ? fade : 1)
      f.shell.children.forEach(
        (o) => (o.visible = focus ? !!o.userData.street : true),
      )
      f.shell.traverse((o) => {
        if (!focus && o.userData.front) o.visible = !cut
      })
      const slice = types.slice(i * 8, i * 8 + 8)
      const levels = w.sectors.slice(i * 8, i * 8 + 8).map((s) => s.level)
      const id = [solo, ...levels, ...slice].join(',')
      if ((focus || cut) && f.floor.visible && id !== f.key) {
        if (f.interior) release(f.interior)
        f.interior = createRooms(i + 1, slice, solo, levels)
        f.floor.add(f.interior)
        f.key = id
      }
      if (f.interior) {
        f.interior.visible = focus || cut
        f.interior.children.forEach((o) => {
          if (o.userData.sector !== undefined)
            o.visible = !cut || ![0, 7].includes(o.userData.sector)
        })
      }
    })
    gl.shadowMap.needsUpdate = true
  }
  function loop(time: number) {
    requestAnimationFrame(loop)
    if (document.hidden) return
    const dt = Math.min(0.1, (time - previousTime) / 1000)
    previousTime = time
    if (!paused && !quiet) elapsed += dt
    if (fade > 0 && mode === 'floor') {
      fade = Math.max(0, fade - dt * 1.35)
      floors[floor].floor.visible = fade > 0
      shade(floors[floor].shell, false, fade)
      dirty = true
    }
    const moving =
      Math.abs(current.yaw - yaw) +
        Math.abs(current.tilt - tilt) +
        Math.abs(current.zoom - zoom) +
        aim.distanceTo(target) >
      0.001
    if (
      !dirty &&
      !moving &&
      (paused || quiet || time - last < (mode === 'valley' ? 80 : 40))
    )
      return
    const factor = quiet || !moving || dt >= 0.1 ? 1 : 1 - Math.exp(-dt * 17)
    for (const k of ['yaw', 'tilt', 'zoom'] as const)
      current[k] += ({ yaw, tilt, zoom }[k] - current[k]) * factor
    aim.lerp(target, factor)
    const reposition = dirty || moving
    dirty = false
    last = time
    tower.tick(elapsed)
    if (mode === 'floor' && floors[floor - 1].interior)
      animateRooms(floors[floor - 1].interior!, elapsed)
    if (valley) valley.train.position.x = ((elapsed * 9 + 55) % 165) - 75
    project()
    if (reposition) positionLabels()
    gl.render(scene, camera)
  }
  function pick(x: number, y: number) {
    ray.setFromCamera(
      new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
      camera,
    )
    if (mode === 'valley') {
      const p = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), 0),
        new T.Vector3(),
      )
      if (p) {
        const land = plots.findIndex(
          ([a, b]) => Math.abs(p.x - a) < 10 && Math.abs(p.z - b) < 8,
        )
        if (land >= 0) return onTap({ land })
      }
    }
    const list: T.Object3D[] = []
    scene.traverseVisible((o) => {
      if (
        o instanceof T.Mesh &&
        o !== spotlight &&
        !(o instanceof T.InstancedMesh)
      )
        list.push(o)
    })
    for (const hit of ray.intersectObjects(list, false)) {
      let o: T.Object3D | null = hit.object
      const selection: Target = {}
      while (o) {
        if (o.userData.floor) selection.floor = o.userData.floor
        if (o.userData.sector !== undefined)
          selection.sector = o.userData.sector
        o = o.parent
      }
      if (selection.floor) {
        if (
          mode === 'floor' &&
          (selection.floor !== floor ||
            Math.hypot(hit.point.x, hit.point.z) > radius(floor))
        )
          continue
        if (mode === 'floor' && selection.sector === undefined) {
          const p = hit.point
          if (Math.hypot(p.x, p.z) > radius(floor) * 0.17)
            selection.sector = Math.floor(
              (((Math.atan2(p.x, p.z) + TAU) % TAU) * 4) / Math.PI,
            )
        }
        return onTap(selection)
      }
    }
    onTap({})
  }
  function magnify(ratio: number) {
    zoom = limit(zoom * ratio, 0.7, 3.8)
    dirty = true
  }
  const pointers = new Map<number, PointerEvent>()
  let dragged = false
  function distance() {
    const [a, b] = [...pointers.values()]
    return b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    dragged = pointers.size > 1
  }
  canvas.onpointermove = (e) => {
    const before = pointers.get(e.pointerId)
    if (!before) return
    const dx = e.clientX - before.clientX,
      dy = e.clientY - before.clientY
    if (!dragged && Math.hypot(dx, dy) < 5) return
    dragged = true
    const d = distance()
    pointers.set(e.pointerId, e)
    if (d || e.shiftKey || e.buttons === 2) {
      if (d) magnify(distance() / d)
      shiftX = limit(
        shiftX + dx * (d ? 0.5 : 1),
        -innerWidth * 0.7,
        innerWidth * 0.7,
      )
      shiftY = limit(
        shiftY + dy * (d ? 0.5 : 1),
        -innerHeight * 0.6,
        innerHeight * 0.6,
      )
    } else {
      yaw -= dx * 0.009
      tilt = limit(tilt + dy * 0.006, mode === 'valley' ? 0.32 : 0.08, 1.49)
    }
    dirty = true
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (!dragged) pick(e.clientX, e.clientY)
  }
  canvas.onpointercancel = (e) => {
    dragged = true
    pointers.delete(e.pointerId)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-e.deltaY * 0.001))
  }
  resize()
  home()
  requestAnimationFrame(loop)
  return {
    sync,
    resize,
    bounds,
    home,
    magnify,
    turn() {
      yaw += Math.PI / 4
      dirty = true
    },
    focusLand(i: number) {
      home()
      target.set(plots[i][0], 0, plots[i][1])
      zoom = 2.5
    },
    focusRoom(id: number, compact = false) {
      home()
      yaw = sectorAngle(id)
      zoom = compact ? 1 : 1.28
      const a = sectorAngle(id),
        r = radius(floor) * (compact ? 0.04 : 0.23)
      target.set(Math.sin(a) * r, 1, Math.cos(a) * r)
    },
  }
}
