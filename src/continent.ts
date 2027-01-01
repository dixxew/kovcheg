import { z } from 'zod'
import { cost, quote, repayment } from './exchange'
import { discoveries, prerequisite } from './discoveries'
import { regions, monuments } from './regions'
import { names } from './economy'

const int = z.int().nonnegative()
const amount = z.number().min(0).max(1e14)
const room = z.object({
  kind: int.max(11),
  level: int.min(1).max(3),
  on: z.boolean(),
})
const job = z.object({
  type: z.enum(['floor', 'room', 'site', 'monument']),
  id: int.max(55),
  kind: int.max(11),
  left: int.positive(),
  duration: int.positive(),
  price: amount,
})
const citySchema = z.object({
  floors: int.max(7),
  rooms: z.array(room.nullable()).length(56),
  sites: z.array(z.boolean()).length(3),
  workers: int.max(50000),
  experts: int.max(50000),
  rent: int.max(2),
  admit: z.boolean(),
  food: amount,
  science: amount,
  produced: amount,
  studied: z.array(int.max(3)).max(4),
  nature: int.max(100),
  stable: int.max(3),
  certified: z.boolean(),
  monument: z.boolean(),
  grain: int.max(200),
  product: int.max(200),
  send: z.int().min(-1).max(5),
  job: job.nullable(),
})
const schema = z.object({
  version: z.literal(2),
  time: int,
  paused: z.boolean(),
  month: int,
  part: int.lt(120000),
  cash: amount,
  debt: amount,
  term: int.max(60),
  cities: z.array(citySchema).min(1).max(6),
  current: int.max(5),
  log: z.array(z.string().max(250)).max(60),
  won: z.boolean(),
})
export type Campaign = z.infer<typeof schema>
export type City = z.infer<typeof citySchema>
export type Job = z.infer<typeof job>
export const monthMs = 120000
export const prices = [45, 75, 60, 85, 90, 65, 65, 60, 45, 60, 95, 40]
export const staffing = [2, 6, 1, 4, 10, 3, 5, 4, 3, 3, 6, 2]
export const qualified = [0, 1, 0, 1, 2, 1, 3, 2, 0, 1, 4, 0]
export const watts = [1, 6, 3, 0, 7, 3, 4, 4, 2, 4, 5, 1]
export const effects = [
  '+14 к привлекательности',
  '+160 еды',
  '+110 мест',
  '+55 МВт',
  '+18 партий или 10 млн в долине',
  '+10 партий экспорта и грузовой маршрут',
  '+10 к привлекательности',
  '+5 специалистов в месяц',
  '−20% расхода еды',
  '+180 воды',
  '+8 науки в месяц',
  '+600 мест для еды',
]
export const projectCosts = [250, 550, 1100, 2100, 3900, 6200]
export const founding = [0, 400, 650, 1000, 1500, 2100]
export const targets = [200, 240, 280, 320, 360, 400]
export const sitePrices = [55, 75, 95]
export const siteEffects = [
  '+60 мест · доступная аренда',
  '+15 к привлекательности · туризм +6 млн',
  '+35% выпуска · −1 природы в месяц',
]
export const starter = [3, 9, 1, 2, 4, 10]
const vacant = (): City => ({
  floors: 0,
  rooms: Array(56).fill(null),
  sites: [false, false, false],
  workers: 0,
  experts: 0,
  rent: 1,
  admit: true,
  food: 0,
  science: 0,
  produced: 0,
  studied: [],
  nature: 15,
  stable: 0,
  certified: false,
  monument: false,
  grain: 35,
  product: 40,
  send: -1,
  job: null,
})
export function start(now = Date.now()): Campaign {
  return {
    version: 2,
    time: now,
    paused: false,
    month: 0,
    part: 0,
    cash: 1000,
    debt: 0,
    term: 0,
    cities: [vacant()],
    current: 0,
    log: [],
    won: false,
  }
}
export function note(g: Campaign, msg: string) {
  g.log.unshift('М' + (g.month + 1) + ' · ' + msg)
  g.log.length = Math.min(60, g.log.length)
}
export function local(g: Campaign, i: number) {
  const c = g.cities[i],
    n = c.workers + c.experts
  const bonus = (r: number) => (g.cities[r]?.studied.includes(3) ? 1.1 : 1)
  const t = (k: number) => c.studied.includes(k)
  const qty = Array<number>(12).fill(0)
  let workers = 0,
    experts = 0,
    load = 0,
    units = 0
  for (const r of c.rooms)
    if (r?.on) {
      const k = r.kind,
        l = 1 + (r.level - 1) * 0.6
      const scale = (1 + (r.level - 1) * 0.25) * (t(2) ? 0.75 : 1)
      workers += (staffing[k] - qualified[k]) * scale
      experts += qualified[k] * scale
      load += watts[k] * l
      qty[k] += l
      units += l
    }
  workers = Math.ceil(workers)
  experts = Math.ceil(experts)
  const active = c.floors > 0
  const efficiency = active
    ? Math.min(
        1,
        c.workers / Math.max(1, workers),
        c.experts / Math.max(1, experts),
      )
    : 0
  const capacity = active
    ? 50 + Math.floor(qty[2] * 110) + Number(c.sites[0]) * 60
    : 0
  const saving = t(1) ? 0.75 : 1
  const power = Math.floor(
    qty[3] * 55 * efficiency * (i === 3 ? 1.6 : 1) * bonus(3),
  )
  load = Math.ceil((load + n * 0.035) * saving * (i === 4 ? 1.4 : 1))
  const water = Math.floor(
    qty[9] * 180 * efficiency * (i === 1 ? 1.5 : i === 3 ? 0.7 : 1) * bonus(1),
  )
  const thirst = Math.ceil((n + qty[1] * 10) * saving)
  const demand = Math.ceil(n / (1 + 0.25 * qty[8]))
  const production =
    efficiency * (power < load ? 0.7 : 1) * (water < thirst ? 0.75 : 1)
  const regional = (t(0) ? 1.3 : 1) * (c.sites[2] ? 1.35 : 1)
  const food = Math.floor(
    qty[1] * 160 * production * (i === 0 ? 1.25 * regional : 1) * bonus(0),
  )
  const research = qty[10] * 8 * production * (i === 5 ? 1.5 : 1) * bonus(4)
  const output =
    i === 0
      ? food / 5
      : qty[4] * 18 * production * (i === 2 ? 1.35 : 1) * regional * bonus(2)
  const appeal = Math.min(
    100,
    Math.floor(
      (30 +
        qty[0] * 14 +
        qty[6] * 10 +
        c.nature * 0.35 +
        Number(c.sites[1]) * 15) *
        bonus(5),
    ),
  )
  const rent =
    c.rent === 0 ? 25 : c.rent === 2 ? 75 : Math.round(20 + appeal * 0.55)
  const arrivals =
    active &&
    c.admit &&
    power >= load &&
    water >= thirst &&
    food + c.food >= demand
  const dw = arrivals
    ? Math.round(
        24 *
          (1 + appeal / 100) *
          Math.min(1, 35 / (c.sites[0] ? 25 : rent)) ** 2,
      )
    : 0
  const ds = arrivals
    ? Math.round(2 + 14 * (appeal / 100) ** 2 + 5 * qty[7])
    : 0
  const share = Math.min(1, (capacity - n) / Math.max(1, dw + ds))
  const incoming = Math.round(dw * share),
    talent = Math.min(capacity - n - incoming, Math.round(ds * share))
  const upkeep = active
    ? 8 + c.floors * 2 + units * 0.9 + workers * 0.06 + experts * 0.12
    : 0
  const income =
    n * (0.06 + rent * 0.0008) +
    (i === 0 ? qty[4] * 10 * production * bonus(2) : 0) +
    Number(c.sites[1]) * 6
  const utility =
    Math.max(0, load - power) * 0.65 + Math.max(0, thirst - water) * 0.12
  return {
    n,
    qty,
    capacity,
    workers,
    experts,
    power,
    load,
    water,
    thirst,
    demand,
    food,
    output,
    appeal,
    rent,
    incoming,
    talent,
    research,
    efficiency,
    income,
    upkeep,
    utility,
    storage: 600 + Math.round(qty[11] * 600),
    freight: 40 + Math.floor(qty[5] * 10),
    balance: food - demand,
    received: 0,
    sent: 0,
  }
}
export function network(g: Campaign) {
  const rows = g.cities.map((_, i) => local(g, i))
  rows.forEach((s, i) => {
    const to = rows[g.cities[i].send]
    if (!to || !s.qty[5] || !to.qty[5]) return
    const q = Math.max(0, Math.min(s.balance, -to.balance, 100 * s.qty[5]))
    s.sent = q
    s.balance -= q
    to.balance += q
    to.received += q
  })
  const volume = Array<number>(6).fill(0)
  const trades = rows.map((s, i) => {
    const c = g.cities[i]
    const grain = Math.min(
      c.grain,
      s.freight,
      Math.floor(Math.max(0, s.balance) / 5),
    )
    const product = i
      ? Math.min(c.product, s.freight - grain, Math.floor(s.output))
      : 0
    volume[0] += grain
    volume[i] += product
    return { grain, product }
  })
  const prices = volume.map((v, i) => quote(i, v))
  const cities = rows.map((s, i) => {
    const { grain, product } = trades[i],
      c = g.cities[i]
    const exports =
      grain * (prices[0] - cost(0)) + product * (prices[i] - cost(i))
    const imports = Math.max(0, -s.balance - c.food)
    const net =
      s.income + exports - s.upkeep - s.utility - imports * 0.2 - s.sent * 0.01
    return { ...s, grain, product, exports, imports, net }
  })
  const loan = repayment(g.debt, g.term)
  const net =
    cities.reduce((a, b) => a + b.net, 0) - loan.interest - loan.principal
  return { cities, net, loan, prices, volume }
}
export function conditions(g: Campaign, i: number, s = network(g).cities[i]) {
  const c = g.cities[i]
  return [
    [s.n >= targets[i], 'Жители · ' + s.n + ' / ' + targets[i]],
    [
      s.power >= s.load && s.water >= s.thirst && s.food >= s.demand,
      'Свои энергия, вода и еда',
    ],
    [s.net > 0, 'Положительный баланс города'],
    [c.studied.length >= 1, 'Первая местная технология'],
    [c.nature >= 35, 'Природа · ' + c.nature + ' / 35'],
    [c.sites.some(Boolean), 'Освоить участок в округе'],
  ] as const
}
export const specialties = [11, 9, 5, 3, 8, 0]
export function projectGate(g: Campaign) {
  const i = g.current,
    c = g.cities[i]
  if (!c.certified) return 'Подтвердите автономность'
  if (c.studied.length < 4) return 'Изучите все технологии'
  if (c.floors < i + 2) return 'Этажи · ' + c.floors + ' / ' + (i + 2)
  const kind = specialties[i]
  if (!c.rooms.some((v) => v?.on && v.kind === kind && v.level >= 2))
    return names[kind] + ' · нужен уровень 2'
  return ''
}
export function nextCost(c: City) {
  return c.floors ? Math.round(110 * 1.45 ** (c.floors - 1)) : 60
}
export function order(g: Campaign, type: Job['type'], id = 0, kind = 0) {
  const c = g.cities[g.current]
  if (c.job) return 'Бригада занята'
  if (!c.floors && type !== 'floor') return 'Сначала возведите первый этаж'
  let price = 0,
    seconds = 0
  if (type === 'floor') {
    if (c.floors >= 7) return 'Предел этажей'
    price = nextCost(c)
    seconds = 8 + 4 * c.floors
  } else if (type === 'room') {
    if (id < 0 || id >= 8 * c.floors || !prices[kind]) return 'Нет площадки'
    const r = c.rooms[id]
    if (r && (r.kind !== kind || r.level >= 3)) return 'Место занято'
    price = prices[kind] * (r?.level ?? 1)
    seconds = 5 + 4 * (r?.level ?? 0)
  } else if (type === 'site') {
    if (c.sites[id] !== false) return 'Участок занят'
    price = sitePrices[id]
    seconds = 10
  } else {
    if (c.monument) return 'Уже построен'
    const why = projectGate(g)
    if (why) return why
    price = projectCosts[g.current]
    seconds = 30
  }
  if (g.cash < price) return 'Нужно ещё ' + Math.ceil(price - g.cash) + ' млн'
  g.cash -= price
  c.job = {
    type,
    id,
    kind,
    duration: seconds * 1000,
    left: seconds * 1000,
    price,
  }
  return ''
}
export function finish(g: Campaign, i: number) {
  const c = g.cities[i],
    j = c.job
  if (!j) return
  const { id, kind, type } = j
  let label = ''
  if (type === 'floor') {
    c.floors++
    label = 'Этаж ' + c.floors
    if (c.floors === 1) {
      c.workers = 40
      c.experts = 10
      c.food = 300
    }
  } else if (type === 'room') {
    c.rooms[id] = { kind, level: (c.rooms[id]?.level ?? 0) + 1, on: true }
    label = names[kind]
  } else if (type === 'site') {
    c.sites[id] = true
    label = regions[i].project[id]
  } else {
    c.monument = true
    label = monuments[i]
  }
  c.job = null
  note(g, regions[i].name + ' · ' + label)
  if (
    !g.won &&
    g.cities.length === regions.length &&
    g.cities.every((c) => c.monument)
  ) {
    g.won = true
    note(g, 'Континент объединён · все шесть мегапроектов работают')
  }
}
export function rearrange(
  g: Campaign,
  id: number,
  to: number | 'toggle' | 'remove',
) {
  const c = g.cities[g.current],
    r = c.rooms[id]
  if (!r || c.job) return 'Дождитесь свободной бригады'
  if (to === 'toggle') {
    if (r.kind === 2) return 'Жильё нельзя отключить'
    r.on = !r.on
  } else if (to === 'remove') {
    c.rooms[id] = null
    const s = local(g, g.current)
    if (s.capacity < s.n) {
      c.rooms[id] = r
      return 'Сначала переселите жителей'
    }
    g.cash += Math.floor(prices[r.kind] * [0, 1, 2, 4][r.level] * 0.7)
  } else {
    if (c.rooms[to] !== null || to >= c.floors * 8)
      return 'Нужно свободное место'
    c.rooms[to] = r
    c.rooms[id] = null
  }
  return ''
}
export function study(g: Campaign, k: number) {
  const i = g.current,
    c = g.cities[i]
  const why = prerequisite(i, k, c.studied, c.science, c.produced)
  if (why) return why
  c.science -= discoveries[i][k].science
  c.studied.push(k)
  note(g, regions[i].name + ' · ' + discoveries[i][k].name)
  return ''
}
export function settle(g: Campaign) {
  const i = g.cities.length
  if (i >= 6 || !g.cities[i - 1].certified)
    return 'Подтвердите автономность предыдущего города'
  if (g.cash < founding[i]) return 'Накопите ' + founding[i] + ' млн'
  g.cash -= founding[i]
  g.cities.push({ ...vacant(), grain: 0 })
  g.current = i
  note(g, 'Основан Ковчег «' + regions[i].name + '»')
  return ''
}
function closeMonth(g: Campaign) {
  const report = network(g)
  g.cities.forEach((c, i) => {
    if (!c.floors) return
    const s = report.cities[i]
    c.food = Math.max(
      0,
      Math.min(Math.max(c.food, s.storage), c.food + s.balance - 5 * s.grain),
    )
    c.produced += s.output
    c.science += s.research
    c.workers += s.incoming
    c.experts += s.talent
    c.nature = Math.max(
      0,
      Math.min(
        100,
        c.nature +
          Math.floor(s.qty[0] * 5) +
          Number(c.sites[1]) * 2 -
          Number(c.sites[2]),
      ),
    )
    if (!c.certified) {
      c.stable = conditions(g, i, s).every(([ok]) => ok) ? c.stable + 1 : 0
      if (c.stable === 3) {
        c.certified = true
        note(g, regions[i].name + ' · достигнута автономность')
      }
    }
  })
  const operating = report.net + report.loan.interest + report.loan.principal
  g.cash = Math.max(0, g.cash + operating)
  if (g.term) {
    const due = report.loan.interest + report.loan.principal
    if (g.cash >= due) {
      g.cash -= due
      g.term--
      g.debt = g.term ? g.debt - report.loan.principal : 0
    } else if (!g.log[0]?.includes('Отсрочка'))
      note(g, 'Отсрочка платежа · недостаточно денег')
  }
  g.month++
}
export function advance(g: Campaign, ms: number) {
  while (ms > 0) {
    const dt = Math.min(
      ms,
      monthMs - g.part,
      ...g.cities.map((c) => c.job?.left ?? Infinity),
    )
    g.cities.forEach((c, i) => {
      if (c.job) {
        c.job.left -= dt
        if (c.job.left === 0) finish(g, i)
      }
    })
    ms -= dt
    g.part += dt
    if (g.part === monthMs) {
      g.part = 0
      closeMonth(g)
    }
  }
}
export function syncCampaign(g: Campaign, now: number, speed = 1) {
  const elapsed = Math.max(0, Math.min(7 * 86400000, now - g.time))
  g.time = Math.max(g.time, now)
  if (!g.paused) advance(g, elapsed * speed)
}
export function restoreCampaign(raw: string) {
  const g = schema.parse(JSON.parse(raw))
  if (
    g.won !== (g.cities.length === 6 && g.cities.every((c) => c.monument)) ||
    !g.cities[g.current] ||
    !!g.debt !== !!g.term
  )
    throw Error('Кампания повреждена')
  g.cities.forEach((c, i) => {
    const j = c.job
    if (j) {
      const check: Campaign = {
        ...g,
        current: i,
        cash: 1e12,
        cities: g.cities.map((v) => ({ ...v, job: null })),
      }
      if (
        order(check, j.type, j.id, j.kind) ||
        check.cities[i].job?.duration !== j.duration ||
        check.cities[i].job?.price !== j.price
      )
        throw Error('Повреждён заказ')
    }
    if (
      (c.monument && (!c.certified || c.studied.length !== 4)) ||
      c.certified !== (c.stable === 3) ||
      c.rooms.some(
        (r, id) => r && (id >= c.floors * 8 || (r.kind === 2 && !r.on)),
      ) ||
      c.send === i ||
      c.send >= g.cities.length ||
      new Set(c.studied).size !== c.studied.length ||
      c.studied.some((k) =>
        discoveries[i][k].parents.some((p) => !c.studied.includes(p)),
      ) ||
      c.workers + c.experts > local(g, i).capacity ||
      (j &&
        (j.left > j.duration ||
          (j.type === 'floor' && c.floors >= 7) ||
          (j.type === 'site' && j.id >= 3) ||
          (j.type === 'room' &&
            (j.id >= 8 * c.floors ||
              (c.rooms[j.id] && c.rooms[j.id]?.kind !== j.kind) ||
              (c.rooms[j.id]?.level ?? 0) >= 3))))
    )
      throw Error('Город повреждён')
  })
  return g
}
export function borrow(g: Campaign) {
  if (g.term) return 'Сначала погасите действующий кредит'
  g.debt = 300
  g.term = 60
  g.cash += 300
  note(g, 'Кредит · 300 млн на 60 месяцев')
  return ''
}
export function provision(g: Campaign) {
  const c = g.cities[g.current]
  if (g.cash < 100 || !c.floors) return 'Нужны город и 100 млн'
  c.food += 12 * local(g, g.current).demand
  g.cash -= 100
  return ''
}
export function resettle(g: Campaign, experts: boolean) {
  const c = g.cities[g.current],
    key = experts ? 'experts' : 'workers'
  if (c[key] < 10 + (experts ? 10 : 40)) return 'Остаётся основная смена'
  c[key] -= 10
  return ''
}

// A stalled city can refinance essential works even after taking its first loan.
export function relief(g: Campaign) {
  if (g.cash >= 50 || !g.term)
    return 'Аванс доступен при остатке меньше 50 млн и открытом кредите'
  g.cash += 150
  g.debt += 150
  g.term = 60
  note(g, 'Антикризисный аванс · долг увеличен на 150 млн, срок 60 месяцев')
  return ''
}
