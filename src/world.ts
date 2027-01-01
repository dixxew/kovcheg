import {
  balance,
  workforce,
  policies,
  floorSite,
  modes,
  names,
  original,
  project,
  round,
  sectorLabel,
  system,
  terraceIds,
  type Works,
} from './economy'
export const rules = {
  day: 240000,
  year: 360,
  absence: 7 * 86400000,
  build: 48000,
  fast: 20,
  farmPrice: 120,
  rushPrice: 60,
  sciencePrice: 80,
  ...balance,
  stock: 300,
  forest: 270,
}
export const projects = [
  [
    'Зимний сад',
    'Общий парк под стеклом. Благополучие +12, расход +5 МВт.',
    'Ия, садовница: «Поставили скамью под лимонами. По вечерам здесь читают вслух».',
  ],
  [
    'Теплицы',
    'Еда +12 т/день, расход +9 МВт. Меньше земли под полями.',
    'Ия, садовница: «Первый салат уже в школьной столовой. А что теперь посеем на берегу?»',
  ],
  [
    'Жилой квартал',
    'Ещё 600 мест, благополучие +6 до заполнения. Каждые 100 новосёлов потребуют 1 МВт и 1 т еды в день.',
    'Лев, машинист: «Сын переехал наверх. Впервые у него есть своя комната».',
  ],
  [
    'Ветряки',
    'Выработка +18 МВт. Запас для новых теплиц.',
    'Мира, инженер: «Лопасти слышно только на крыше».',
  ],
  [
    'Мастерские',
    'Утепление зданий экономит 7 МВт.',
    'Мира, инженер: «Старые рамы пошли на второй слой остекления».',
  ],
  [
    'Станция',
    'Быстрые пересадки. Благополучие +7, расход +2 МВт.',
    'Лев, машинист: «Теперь успеваю отвезти сына на музыку между сменами».',
  ],
]
export const base = [
  'Парк',
  'Агроблок',
  'Жилые секции',
  'Энергоцентр',
  'Мастерские',
  'Транспорт',
]
export const purpose = [
  'Прогулки и отдых',
  'Урожай для столовых',
  'Дома и школы',
  'Снабжение города током',
  'Ремонт и утепление',
  'Связь с долиной',
]
export const stages = [
  'Поле поставщиков',
  'Пустырь',
  'Луговые травы',
  'Молодые сосны',
  'Зрелый лес',
]
export const places = ['Пойма', 'Старая дорога', 'Дальний склон']
export const seasons = ['Весна', 'Лето', 'Осень', 'Зима']
export function date(day: number) {
  return `${seasons[Math.floor((day % 360) / 90)]} · ${(day % 90) + 1} день · ${Math.floor(day / rules.year) + 1} год`
}
type Entry = {
  day: number
  text: string
  site: number
  root: number
  sector?: number
}
type Job = { kind: number; site: number; left: number; root: number }
export function fresh(now = Date.now()) {
  return {
    version: 1,
    stamp: now,
    paused: false,
    seed: 137,
    day: 0,
    part: 0,
    people: rules.people,
    stock: rules.stock,
    cash: 320,
    spent: 0,
    farms: [] as number[],
    practice: Array<number>(56).fill(0),
    history: [] as number[][],
    sectors: original(),
    policies: [1, 1, 1],
    works: null as Works | null,
    materials: 160,
    science: 20,
    slots: [] as number[],
    upgrades: [] as number[],
    job: null as Job | null,
    land: [-1, -1, -1],
    roots: [-1, -1, -1],
    flood: 0,
    club: 0,
    route: 0,
    clubDay: -1,
    routeDay: -1,
    housingRoot: 0,
    flags: [] as string[],
    log: [
      {
        day: 0,
        text: 'Пять тысяч жителей обживают Ковчег. На трёх полях выращивают еду для города.',
        site: 2,
        root: 0,
      },
    ] as Entry[],
  }
}
export type World = ReturnType<typeof fresh>
export function stats(w: World) {
  const { capacity, power, load, food, need, imports, happy } = system(w)
  const fields = Math.min(3, Math.ceil(imports / rules.field))
  return { capacity, power, load, food, need, imports, fields, happy }
}
export function stage(w: World, i: number) {
  const age = w.day - w.land[i]
  return w.land[i] < 0
    ? 0
    : i === 0 && !w.flood
      ? 1
      : age >= rules.forest
        ? 4
        : age >= 90
          ? 3
          : age >= 30
            ? 2
            : 1
}
function note(w: World, text: string, site: number, root = w.log.length) {
  w.log.push({ day: w.day, text, site, root })
  return root
}
export function reason(w: World, site: number, kind: number) {
  if (w.job || w.works) return 'Бригада занята до окончания текущей стройки.'
  if (site >= 9) {
    if (!Number.isInteger(site) || site > 11 || kind !== 1)
      return 'Нет площадки.'
    if (w.farms.includes(site - 9)) return 'Ферма уже работает.'
    return w.cash < rules.farmPrice
      ? 'Не хватает монет · ' + (rules.farmPrice - w.cash)
      : ''
  }
  if (site < 6 && w.upgrades.includes(site))
    return 'Секция уже модернизирована.'
  if (!w.slots.length && (site !== 6 || kind > 2))
    return 'Сначала обустройте первую террасу.'
  if (site >= 9 || (site >= 6 && site !== 6 + w.slots.length))
    return 'Нет свободной площадки.'
  if (site < 0 || (site < 6 && site !== kind) || !projects[kind])
    return 'Проект здесь недоступен.'
  return ''
}
export function budget(w: World) {
  const taxes = Math.floor((w.people * 36) / 5000),
    upkeep = 12
  return { taxes, upkeep, income: taxes - upkeep }
}
function charge(w: World, amount: number) {
  w.cash -= amount
  w.spent += amount
}
export function buyScience(w: World) {
  if (w.cash < rules.sciencePrice || w.science > 470) return false
  charge(w, rules.sciencePrice)
  w.science = round(w.science + 30)
  return true
}
export function build(w: World, site: number, kind: number) {
  if (reason(w, site, kind)) return
  if (site >= 9) charge(w, rules.farmPrice)
  const root = note(
    w,
    site >= 9
      ? 'Ферма · ' + places[site - 9]
      : (site < 6 ? 'Модернизация · ' : 'Начата стройка · ') +
          projects[kind][0],
    site,
  )
  w.job = { kind, site, left: rules.build, root }
}
function sectorNote(w: World, id: number, text: string, root = w.log.length) {
  const site = floorSite(Math.floor(id / 8) + 1)
  note(w, sectorLabel(id) + ' · ' + text, site, root)
  w.log[w.log.length - 1].sector = id
  return root
}
export function setPolicy(w: World, id: number, value: number) {
  const policy = policies[id]
  if (!policy?.options[value] || w.policies[id] === value) return
  w.policies[id] = value
  note(w, policy.name + ' · ' + policy.options[value], [2, 3, 4][id])
}
// Only a changed crew loses experience, and keeps at least half the bonus.
export function redistribute(w: World, before: number[]) {
  const after = workforce(w).assigned
  after.forEach((n, i) => {
    const change = Math.abs(n - before[i])
    if (change)
      w.practice[i] = Math.round(
        w.practice[i] * (1 - (0.5 * change) / Math.max(n, before[i])),
      )
  })
}
export function setMode(w: World, id: number, mode: number) {
  const s = w.sectors[id]
  if (
    !s ||
    s.kind < 0 ||
    w.works?.id === id ||
    modes[mode] === undefined ||
    (mode === 3 && s.kind === 2) ||
    mode === s.mode
  )
    return
  const before = workforce(w).assigned
  s.mode = mode
  redistribute(w, before)
  const root = sectorNote(
    w,
    id,
    names[s.kind] + ' · ' + modes[mode].toLowerCase() + ' режим.',
  )
  landUse(w, root)
}
export function commission(w: World, id: number, kind: number) {
  if (!w.sectors[id] || names[kind] === undefined) return
  const { why, cost, science, duration, upgrade, price } = project(w, id, kind)
  if (why) return
  const root = sectorNote(
    w,
    id,
    (upgrade ? 'Расширяем сектор · ' : 'Перепланировка · ') + names[kind],
  )
  w.materials = round(w.materials - cost)
  w.science = round(w.science - science)
  charge(w, price)
  w.works = {
    id,
    kind,
    left: duration,
    duration,
    cost,
    science,
    root,
    paid: price,
  }
}
export function cancelWorks(w: World) {
  const j = w.works
  if (!j) return
  w.cash += j.paid ?? 0
  w.spent -= j.paid ?? 0
  w.materials = round(w.materials + j.cost)
  w.science = round(w.science + j.science)
  sectorNote(w, j.id, 'Проект отменён. Материалы вернулись на склад.', j.root)
  w.works = null
}
function finishWorks(w: World, j: Works) {
  const { target } = project(w, j.id, j.kind)
  const before = workforce(w).assigned
  if (w.sectors[j.id].kind !== target.kind) w.practice[j.id] = 0
  w.sectors[j.id] = target
  redistribute(w, before)
  w.works = null
  if (j.kind === 2) w.housingRoot = j.root
  sectorNote(
    w,
    j.id,
    names[j.kind] + ' · Уровень ' + target.level + '. Сектор открыт.',
    j.root,
  )
  landUse(w, j.root)
}
export const choices = [
  ['Что вернём реке?', 'Восстановить пойму', 'Оставить сухой луг'],
  [
    'Кому отдать вечернюю смену мастерской?',
    'Открыть клуб соседей · +4 к благополучию',
    'Утеплить окна · экономия 3 МВт',
  ],
  [
    'Куда пустить утренний поезд?',
    'К школе · +3 к благополучию',
    'К складам · +50 т в запас',
  ],
  [
    'У лаборатории готова новая мембрана. Где её испытать?',
    'В парке · +3 к благополучию',
    'На заводе · +60 материалов',
  ],
  [
    'Студенты собрали архив города. Что открыть?',
    'Публичную библиотеку · +4 к благополучию',
    'Исследовательское бюро · +60 исследований',
  ],
  [
    'Остался лишний урожай. Кому его передать?',
    'Обменять 100 т на 80 материалов',
    'Оставить еду в резерве',
  ],
  [
    'Пойма стала частью леса. Как будем за ней наблюдать?',
    'Станция наблюдений · +40 исследований',
    'Маршрут для экскурсий · +30 материалов',
  ],
]
const council = ['membrane', 'archive', 'harvest', 'wildlife']
export function pending(w: World) {
  if (w.flood === 0 && w.land[0] >= 0) return 0
  if (w.club === 0 && w.day >= 7 && w.slots.length) return 1
  if (w.route === 0 && w.day >= 30 && w.slots.length) return 2
  if (w.science >= 60 && w.day >= 20 && !w.flags.includes('membrane')) return 3
  if (
    w.day >= 90 &&
    w.sectors.some((s) => s.kind === 7) &&
    !w.flags.includes('archive')
  )
    return 4
  if (w.stock >= 400 && !w.flags.includes('harvest')) return 5
  if (w.flood === 1 && stage(w, 0) === 4 && !w.flags.includes('wildlife'))
    return 6
  return -1
}
export function decide(w: World, id: number, value: number) {
  if (id < 0 || pending(w) !== id || ![1, 2].includes(value)) return
  if (id === 0) {
    w.flood = value
    w.land[0] = w.day
  }
  if (id === 1) {
    w.club = value
    w.clubDay = w.day
  }
  if (id === 2) {
    w.route = value
    w.routeDay = w.day
    if (value === 2) w.stock += 50
  }
  if (id >= 3) {
    w.flags.push(council[id - 3])
    if (id === 3) {
      if (value === 1) w.flags.push('waterGarden')
      else w.materials = round(w.materials + 60)
    }
    if (id === 4) {
      if (value === 1) w.flags.push('openLibrary')
      else w.science = round(w.science + 60)
    }
    if (id === 5 && value === 1) {
      w.stock = round(w.stock - 100)
      w.materials = round(w.materials + 80)
    }
    if (id === 6) {
      if (value === 1) w.science = round(w.science + 40)
      else w.materials = round(w.materials + 30)
    }
  }
  note(
    w,
    choices[id][value],
    [9, 4, 5, 0, 2, 1, 9][id],
    id === 0 || id === 6 ? w.roots[0] : w.log.length,
  )
}
function once(
  w: World,
  key: string,
  text: string,
  site: number,
  root = w.log.length,
) {
  if (!w.flags.includes(key)) {
    w.flags.push(key)
    note(w, text, site, root)
  }
}
export function landUse(w: World, root: number) {
  const { fields } = stats(w)
  for (let i = 0; i < 3; i++) {
    if (i < 3 - fields && w.land[i] < 0) {
      w.land[i] = w.day
      w.roots[i] = root
      note(
        w,
        places[i] +
          ' · Поставок нужно меньше. Поле свободно.' +
          (i === 0 ? ' Ия предлагает вернуть реке старое русло.' : ''),
        9 + i,
        root,
      )
    } else if (i >= 3 - fields && w.land[i] >= 0) {
      w.land[i] = -1
      if (i === 0) w.flood = 0
      note(
        w,
        places[i] + ' · Городу вновь нужны поставки. Землю засеяли.',
        9 + i,
        root,
      )
    }
  }
}
export function sample(w: World, s = system(w)) {
  return [
    s.load,
    s.power,
    s.thirst,
    s.water,
    s.need,
    s.food,
    w.materials,
    s.storage,
    w.science,
    500,
    s.staff.required,
    s.staff.available,
  ]
}
function nextDay(w: World) {
  w.day++
  w.cash += budget(w).income
  const s = system(w)
  w.stock = round(w.stock + s.dailyFood)
  w.materials = round(
    Math.max(w.materials, Math.min(s.storage, w.materials + s.production)),
  )
  w.science = round(Math.max(w.science, Math.min(500, w.science + s.research)))
  const root = w.log.at(-1)!.root
  if (s.water < s.thirst)
    once(
      w,
      'water',
      'Ия: «Водозабор не справляется. Прежде чем заселять новые квартиры, расширим очистку».',
      1,
      root,
    )
  if (s.emergency > 0)
    once(
      w,
      'supply',
      'Лев: «На станции очередь. Пока разгружаем вагоны, столовые берут еду из запаса».',
      5,
      root,
    )
  if (s.shortage > 0)
    once(
      w,
      'backup',
      'Склад опустел. Подключены срочные поставки до восстановления производства и транспорта.',
      5,
      root,
    )
  if (s.imports === 0)
    once(
      w,
      'independent',
      'Ия: «Впервые на всех хватило своей еды. На дальнем склоне можно больше не пахать».',
      1,
      root,
    )
  if (s.health < 80)
    once(
      w,
      'health',
      'В клиниках выросла очередь. Врачи предлагают усилить дежурную смену.',
      2,
      root,
    )
  w.history.push(sample(w, s))
  if (w.history.length > 30) w.history.shift()
  s.staff.assigned.forEach((n, i) => {
    if (n) w.practice[i] = Math.min(30, w.practice[i] + 1)
  })
  if (s.growth) {
    w.people += s.growth
    redistribute(w, s.staff.assigned)
    const root = w.housingRoot

    once(
      w,
      'arrival',
      'Лев встретил первые семьи на станции. Потребление растёт.',
      2,
      root,
    )
  }
  landUse(w, s.growth ? w.housingRoot : root)
  if (w.day >= 7 && w.slots.length)
    once(
      w,
      'club',
      'Мира освободила мастерскую по вечерам. Соседи собирают предложения.',
      4,
    )
  if (w.day >= 30 && w.slots.length)
    once(w, 'route', 'Лев нашёл окно в расписании для ещё одного рейса.', 5)
  if (w.club === 1 && w.day - w.clubDay >= 38)
    once(
      w,
      'play',
      'Мира: «В клубе сделали первую лодку. Спускали на воду всем домом!»',
      4,
    )
  if (w.route === 1 && w.day - w.routeDay >= 30)
    once(
      w,
      'school',
      'Лев: «Сын теперь сам ездит на занятия. Сегодня махал мне с платформы».',
      5,
    )
  if (s.load > s.power)
    once(
      w,
      'eco',
      'Мира приглушила свет в галереях. Рост остановлен до восстановления мощности.',
      3,
    )
  w.land.forEach((start, i) => {
    if (start < 0 || (!i && !w.flood)) return
    const age = w.day - start
    if (age === 30)
      note(w, places[i] + ' · Среди трав снова видны шмели.', 9 + i, w.roots[i])
    if (age === 90)
      note(w, places[i] + ' · На краю поля поднялись сосны.', 9 + i, w.roots[i])
    if (age === 180 && !i && w.flood === 1)
      note(
        w,
        'Ия: «В заводи две цапли! Помнишь наш первый урожай?»',
        9,
        w.roots[i],
      )
    if (age === 270)
      note(
        w,
        places[i] + ' · Кроны сомкнулись. Лес соединился с тайгой.',
        9 + i,
        w.roots[i],
      )
  })
  w.seed = (Math.imul(1664525, w.seed) + 1013904223) >>> 0
  const firstTerrace = w.slots.length
    ? w.log.findIndex((entry) => entry.site === 6 && entry.sector === undefined)
    : -1
  if (firstTerrace >= 0 && w.day - w.log[firstTerrace].day === 15)
    note(
      w,
      w.seed % 2
        ? 'Лев: «Вечером замедляю поезд у новой террасы. Все смотрят в окна».'
        : 'Ия: «На новой террасе мы встретили рассвет».',
      6,
      firstTerrace,
    )
}
function finishJob(w: World, j: Job) {
  if (j.site >= 9) w.farms.push(j.site - 9)
  else if (j.site < 6) w.upgrades.push(j.kind)
  else {
    const before = workforce(w).assigned
    w.slots.push(j.kind)
    if (j.kind === 1) w.sectors[terraceIds[j.site - 6]].kind = 1
    redistribute(w, before)
  }
  if (j.kind === 2) w.housingRoot = j.root
  w.job = null
  note(
    w,
    j.site >= 9
      ? places[j.site - 9] + ' · Ферма открыта. +4 еды в день.'
      : projects[j.kind][0] + ' · Работы завершены. ' + projects[j.kind][2],
    j.site,
    j.root,
  )
  landUse(w, j.root)
}
export function rush(w: World) {
  if (w.cash < rules.rushPrice || (!w.job && !w.works)) return false
  charge(w, rules.rushPrice)
  if (w.job) finishJob(w, w.job)
  else if (w.works) finishWorks(w, w.works)
  return true
}
export function advance(w: World, ms: number) {
  while (ms > 0) {
    const dt = Math.min(
      ms,
      rules.day - w.part,
      w.job?.left ?? w.works?.left ?? Infinity,
    )
    w.part += dt
    ms -= dt
    if (w.works) {
      w.works.left -= dt
      if (!w.works.left) finishWorks(w, w.works)
    }
    if (w.job) {
      const j = w.job
      j.left -= dt
      if (!j.left) finishJob(w, j)
    }
    if (w.part === rules.day) {
      w.part = 0
      nextDay(w)
    }
  }
}
export function sync(w: World, now: number, speed = 1) {
  const delta = Math.min(rules.absence, Math.max(0, now - w.stamp))
  w.stamp = Math.max(w.stamp, now)
  if (!w.paused) advance(w, delta * speed)
}

export function recordProgram(w: World, sector: number, text: string) {
  const root = sectorNote(w, sector, text)
  landUse(w, root)
}
