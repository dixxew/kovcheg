export const rules = {
  day: 240000,
  year: 360,
  absence: 7 * 86400000,
  build: 48000,
  fast: 1200,
  people: 5000,
  capacity: 5000,
  power: 60,
  load: 48,
  food: 30,
  stock: 300,
  field: 8,
  forest: 270,
  growth: 10,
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
type Entry = { day: number; text: string; site: number; root: number }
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
  const count = (i: number) =>
    w.slots.filter((k) => k === i).length + Number(w.upgrades.includes(i))
  const extra = (w.people - rules.people) / 100
  const capacity = rules.capacity + 600 * count(2),
    power = rules.power + 18 * count(3)
  const load =
    rules.load -
    (w.club === 2 ? 3 : 0) +
    extra +
    5 * count(0) +
    9 * count(1) -
    7 * count(4) +
    2 * count(5)
  const food = rules.food + 12 * count(1),
    need = w.people / 100,
    imports = Math.max(0, need - food)
  const fields = Math.ceil(imports / rules.field)
  const happy = Math.min(
    100,
    72 +
      12 * count(0) +
      7 * count(5) +
      (capacity > w.people ? 6 : 0) +
      (w.club === 1 ? 4 : 0) +
      (w.route === 1 ? 3 : 0) -
      (load > power ? 10 : 0),
  )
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
  if (w.job) return 'Бригада занята до окончания текущей стройки.'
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
export function build(w: World, site: number, kind: number) {
  if (reason(w, site, kind)) return
  const root = note(
    w,
    (site < 6 ? 'Модернизация · ' : 'Начата стройка · ') + projects[kind][0],
    site,
  )
  w.job = { kind, site, left: rules.build, root }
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
]
export function pending(w: World) {
  if (w.flood === 0 && w.land[0] >= 0) return 0
  if (w.club === 0 && w.day >= 7 && w.slots.length) return 1
  if (w.route === 0 && w.day >= 30 && w.slots.length) return 2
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
  note(w, choices[id][value], [9, 4, 5][id], id === 0 ? w.roots[0] : 1)
}
function once(w: World, key: string, text: string, site: number, root = 1) {
  if (!w.flags.includes(key)) {
    w.flags.push(key)
    note(w, text, site, root)
  }
}
function landUse(w: World, root: number) {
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
        places[i] + ' · С ростом населения снова нужны посевы.',
        9 + i,
        root,
      )
    }
  }
}
function nextDay(w: World) {
  w.day++
  const s = stats(w)
  w.stock = Math.round((w.stock + Math.max(0, s.food - s.need)) * 10) / 10
  if (
    w.people < s.capacity &&
    s.power >= s.load &&
    s.imports <= 3 * rules.field - rules.growth / 100
  ) {
    w.people += rules.growth
    const root = w.housingRoot
    landUse(w, Math.max(0, root))
    once(
      w,
      'arrival',
      'Лев встретил первые семьи на станции. Потребление растёт.',
      2,
      root,
    )
  }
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
  if (w.slots.length && w.day - w.log[1].day === 15)
    note(
      w,
      w.seed % 2
        ? 'Лев: «Вечером замедляю поезд у новой террасы. Все смотрят в окна».'
        : 'Ия: «На новой террасе мы встретили рассвет».',
      6,
      1,
    )
}
export function advance(w: World, ms: number) {
  while (ms > 0) {
    const dt = Math.min(ms, rules.day - w.part, w.job?.left ?? Infinity)
    w.part += dt
    ms -= dt
    if (w.job) {
      const j = w.job
      j.left -= dt
      if (!j.left) {
        if (j.site < 6) w.upgrades.push(j.kind)
        else w.slots.push(j.kind)
        if (j.kind === 2) w.housingRoot = j.root
        w.job = null
        note(
          w,
          projects[j.kind][0] + ' · Работы завершены. ' + projects[j.kind][2],
          j.site,
          j.root,
        )
        landUse(w, j.root)
      }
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
