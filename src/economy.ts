import type { World } from './world'

export const balance = {
  people: 5000,
  capacity: 5000,
  load: 48,
  power: 60,
  food: 30,
  field: 8,
  growth: 10,
}
export const policies = [
  {
    name: 'Заселение',
    options: ['Пауза', 'Обычное', 'Быстрое'],
    hint: 'Принимать 0, 10 или 30 жителей за день. При дефиците заселение остановится.',
  },
  {
    name: 'Свет в галереях',
    options: ['Сумерки', 'Обычный', 'Яркий'],
    hint: 'Сумерки экономят 4 МВт ценой 3 п. благополучия. Яркие улицы дают 3 п. за 4 МВт.',
  },
  {
    name: 'Смена инженеров',
    options: ['В цехах', 'Поровну', 'В науке'],
    hint: 'У выбранной службы отдача вырастет на 50%, у другой снизится вдвое.',
  },
]
export const names = [
  'Парк',
  'Теплица',
  'Жильё',
  'Энергостанция',
  'Мастерская',
  'Станция',
  'Клиника',
  'Школа',
  'Столовая',
  'Водоочистка',
  'Лаборатория',
  'Склад',
]
export const modes = ['Бережный', 'Обычный', 'Усиленный', 'Выкл.']
export const terraceIds = [48, 39, 31]
export const floorSite = (floor: number) => (floor === 7 ? 6 : 6 - floor)
export const indexOfSite = (site: number) =>
  [40, 32, 24, 16, 8, 0, ...terraceIds][site]
export type Sector = { kind: number; level: number; mode: number }
export type Works = {
  paid?: number
  id: number
  kind: number
  left: number
  duration: number
  root: number
  cost: number
  science: number
}
// One row per floor, starting at ground level. The three terraces are assigned by projects.
export const layout = [
  [5, 5, 5, 11, 8, 4, 11, 5],
  [4, 4, 4, 9, 10, 11, 4, 2],
  [3, 3, 3, 3, 3, 9, 3, 10],
  [2, 2, 6, 2, 7, 2, 8, -1],
  [1, 1, 1, 1, 1, 9, 11, -1],
  [0, 0, 0, 7, 6, 0, 2, 8],
  [-1, 2, 2, 8, 6, 0, 10, 0],
].flat()
export function original(): Sector[] {
  return layout.map((kind) => ({ kind, level: 1, mode: 1 }))
}
export function kinds(w: World) {
  return w.sectors.map(({ kind }, id) => {
    if (w.works?.id === id) return -1
    const slot = terraceIds.indexOf(id)
    return slot < 0 ? kind : (w.slots[slot] ?? -1)
  })
}
const watts = [0.6, 2, 0.5, 0.1, 1, 0.8, 1, 0.8, 0.8, 1.3, 1.4, 0.3]
const waterUse = [10, 60, 0, 0, 5, 0, 10, 5, 10, 0, 10, 0]
export const constructionCost = [18, 32, 36, 45, 24, 25, 32, 28, 20, 36, 38, 16]
export const round = (n: number) => Math.round(n * 10) / 10
// Jobs are staffed proportionally across the seven floors when labour is scarce.
const positions = [21, 52, 10, 37, 64, 46, 74, 45, 38, 34, 41, 20]
export function workforce(w: World) {
  const jobs = w.sectors.map((sector, i) => {
    const slot = terraceIds.indexOf(i)
    const k = slot < 0 ? sector.kind : (w.slots[slot] ?? -1)
    if (k < 0) return 0
    return Math.round(
      positions[k] *
        [0.7, 1, 1.35, 0][sector.mode] *
        (1 + 0.25 * (sector.level - 1)) *
        (slot >= 0 && k === 1 ? 2 : 1),
    )
  })
  const available = Math.floor(w.people / 2)
  const required = jobs.reduce((a, b) => a + b, 0)
  const employed = Math.min(available, required)
  const staffing = required ? employed / required : 1
  let total = 0
  const assigned = jobs.map((n) => {
    const start = Math.round(total * staffing)
    total += n
    return Math.round(total * staffing) - start
  })
  const efficiency = assigned.map((a, i) =>
    jobs[i] ? (a / jobs[i]) * (1 + w.practice[i] / 100) : 0,
  )
  return { available, required, employed, staffing, assigned, jobs, efficiency }
}
export function output(s: Sector, id = -1, efficiency = 1) {
  const { kind: k, level, mode } = s
  const farm = k === 1 && terraceIds.includes(id)
  const factor = (level + 1) / 2
  const effect = factor * [0.75, 1, 1.5, 0][mode] * (k === 11 ? 1 : efficiency)
  const each = (kind: number, amount: number) =>
    k === kind ? effect * amount : 0
  return {
    capacity: k === 2 ? 300 * factor : 0,
    power: each(3, balance.power / 6),
    load:
      k < 0
        ? 0
        : (farm ? 9 : watts[k]) *
          [0.5, 1, 2, 0][mode] *
          (1 + (level - 1) * 0.25),
    food: each(1, farm ? 12 : balance.food / 5),
    thirst: k < 0 ? 0 : (farm ? 100 : waterUse[k]) * effect,
    water: each(9, 400),
    materials: each(4, 1),
    storage: each(11, 60),
    research: each(10, 1),
    health: each(6, 1800),
    school: each(7, 2500),
    trains: each(5, 6),
    meals: each(8, 1700),
    happiness: each(0, 2) + each(2, 1) + each(8, 1),
  }
}
function sum(sectors: Sector[], efficiency?: number[]) {
  const totals = output({ kind: -1, level: 1, mode: 1 })
  const keys = Object.keys(totals) as (keyof typeof totals)[]
  for (const [id, sector] of sectors.entries()) {
    const data = output(sector, id, efficiency?.[id])
    for (const key of keys) totals[key] += data[key]
  }
  return totals
}
const start = sum(original())
export function system(w: World) {
  const staff = workforce(w)
  const net = sum(w.sectors, staff.efficiency)
  net.food += 4 * w.farms.length
  // Programmes are city infrastructure and remain after their founding room moves.
  if (w.flags.includes('heat')) net.load -= 5
  if (w.flags.includes('mist')) net.water += 120
  if (w.flags.includes('seed')) {
    net.food += 6
    net.thirst += 35
    net.load += 2
  }
  if (w.flags.includes('freight')) {
    net.trains += 8
    net.load++
  }
  if (w.flags.includes('care')) net.health += 1800
  if (w.flags.includes('canopy')) net.happiness += 6
  const count = (i: number) =>
    (i === 1 ? 0 : w.slots.filter((k) => k === i).length) +
    Number(w.upgrades.includes(i))
  const [arrivals, lighting, engineers] = w.policies
  const extra = (w.people - balance.people) / 100
  const capacity =
    balance.capacity + 600 * count(2) + net.capacity - start.capacity
  const power = round(net.power + 18 * count(3))
  const load = round(
    Math.max(
      0,
      balance.load +
        4 * (lighting - 1) +
        net.load -
        start.load -
        (w.club === 2 ? 3 : 0) +
        extra +
        5 * count(0) +
        9 * count(1) -
        7 * count(4) +
        2 * count(5),
    ),
  )
  const food = round(net.food + 12 * count(1))
  const need = w.people / 100
  const imports = round(Math.max(0, need - food))
  const water = round(net.water)
  const thirst = round(
    0.12 * w.people + net.thirst + count(1) * 100 + count(0) * 30,
  )
  const health = Math.min(100, Math.floor((net.health * 100) / w.people))
  const education = Math.min(100, Math.floor((net.school * 100) / w.people))
  const meals = Math.min(100, Math.floor((net.meals * 100) / w.people))
  const logistics = round(net.trains + 6 * count(5))
  const storage = Math.round(60 + net.storage)
  // Outside traders always deliver spare parts, even if the last workshop is closed.
  const production = round(
    1 +
      (net.materials + 2 * count(4)) *
        (1.5 - 0.5 * engineers) *
        (power >= load ? 1 : 0.5),
  )
  const research = round(
    (w.flags.includes('canopy') ? 2 : 0) +
      net.research *
        (0.5 + 0.5 * engineers) *
        (0.5 + education / 200) *
        (power >= load ? 1 : 0.5),
  )
  const emergency = round(
    Math.max(0, imports - Math.min(3 * balance.field, logistics)),
  )
  const dailyFood = round(
    Math.max(0, food - need) - Math.min(w.stock, emergency),
  )
  const shortage = round(emergency - Math.min(w.stock, emergency))
  const happy = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        72 +
          3 * (lighting - 1) +
          net.happiness -
          start.happiness +
          12 * count(0) +
          7 * count(5) +
          (capacity > w.people ? 6 : 0) +
          (w.club === 1 ? 4 : 0) +
          (w.route === 1 ? 3 : 0) -
          (load > power ? 10 : 0) -
          (water < thirst ? 8 : 0) -
          (shortage > 0 ? 6 : 0) -
          (100 - health) * 0.15 -
          (100 - meals) * 0.08 -
          (100 - education) * 0.05 +
          (w.flags.includes('waterGarden') ? 3 : 0) +
          (w.flags.includes('openLibrary') ? 4 : 0),
      ),
    ),
  )
  // Reserve occupied homes for the entire duration of a conversion.
  const works = w.works
  const limit =
    works && w.sectors[works.id].kind === 2 && works.kind !== 2
      ? capacity - output(w.sectors[works.id]).capacity
      : capacity
  const rate = [0, balance.growth, balance.growth * 3][arrivals]
  const headroom =
    Math.floor(round(Math.min(3 * balance.field, logistics) - imports) * 10) *
    10
  const growth =
    power >= load && water >= thirst && happy >= 40
      ? Math.max(0, Math.min(limit - w.people, rate, headroom))
      : 0
  return {
    staff,
    capacity,
    power,
    load,
    food,
    need,
    imports,
    happy,
    water,
    thirst,
    production,
    research,
    health,
    education,
    meals,
    logistics,
    storage,
    growth,
    emergency,
    dailyFood,
    shortage,
  }
}
export const sectorLabel = (id: number) =>
  'Этаж ' + (1 + Math.floor(id / 8)) + ' · Сектор ' + ((id % 8) + 1)
export function project(w: World, id: number, kind: number) {
  const s = w.sectors[id]
  const upgrade = kind === s.kind
  const level = upgrade ? s.level + 1 : 1
  const cost = upgrade
    ? constructionCost[kind] * (level - 1)
    : constructionCost[kind] + 8
  const price = upgrade ? 90 * s.level : 0
  const science = level === 3 ? 40 : 0
  const duration = upgrade ? (level === 2 ? 24000 : 36000) : 42000
  const target = { kind, level, mode: upgrade ? s.mode : 1 }
  const capacityLoss = output(s).capacity - output(target).capacity
  const why =
    terraceIds.includes(id) && !(s.kind === 1 && upgrade)
      ? 'Откройте проект террасы.'
      : w.job || w.works
        ? 'Строительная бригада занята.'
        : level > 3
          ? 'Достигнут максимальный уровень.'
          : capacityLoss > 0 && system(w).capacity - capacityLoss < w.people
            ? 'Сначала добавьте жильё для переселения.'
            : price > w.cash
              ? 'Не хватает монет · ' + (price - w.cash)
              : cost > w.materials
                ? 'Недостаёт материалов · ' + round(cost - w.materials) + ' ед.'
                : science > w.science
                  ? 'Недостаёт исследований · ' +
                    round(science - w.science) +
                    ' ед.'
                  : ''
  return { price, cost, science, duration, target, why, upgrade }
}
