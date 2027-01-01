import {
  Anvil,
  Factory,
  BriefcaseBusiness,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  House,
  Leaf,
  Sprout,
  TrainFront,
  TriangleAlert,
  Warehouse,
  Utensils,
  UsersRound,
  HardHat,
  Truck,
  Map,
  Orbit,
} from 'lucide'
import { floorNames } from './cutaway'
import {
  system,
  workforce,
  kinds,
  names,
  round,
  output,
  sectorLabel,
  terraceIds,
  indexOfSite,
} from './economy'
import { sample, type World } from './world'

export const hudIcons = {
  Anvil,
  Factory,
  BriefcaseBusiness,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  House,
  Leaf,
  Sprout,
  TrainFront,
  TriangleAlert,
  Warehouse,
  Utensils,
  UsersRound,
  HardHat,
  Truck,
  Map,
  Orbit,
}
export const symbols = [
  'leaf',
  'sprout',
  'house',
  'zap',
  'anvil',
  'train-front',
  'heart-pulse',
  'graduation-cap',
  'utensils',
  'droplets',
  'flask-conical',
  'warehouse',
]
const palette = [
  '#91df82',
  '#bbe56d',
  '#ffc598',
  '#ffd054',
  '#edaf80',
  '#95c9ff',
  '#ff9392',
  '#c6abff',
  '#ffc978',
  '#64d9ff',
  '#dabbff',
  '#ebb57a',
]
const format = (v: number) => round(v).toLocaleString('ru-RU')
const delta = (v: number) => (round(v) > 0 ? '+' : '') + format(v)
export const icon = (name: string) => '<i data-lucide="' + name + '"></i>'
export function badge(k: number) {
  return (
    '<span class="emblem" style="--ink:' +
    (palette[k] ?? '#fbd38b') +
    '">' +
    icon(symbols[k] ?? 'hammer') +
    '</span>'
  )
}
const link = (a: string, html: string, cls = '') =>
  '<button class="' + cls + '" data-action="' + a + '">' + html + '</button>'
const bar = (n: number, total: number) =>
  '<span class="gauge"><i style="width:' +
  Math.min(100, total ? (n * 100) / total : 0) +
  '%"></i></span>'
type Overview = ReturnType<typeof system>
export function issues(w: World, s: Overview) {
  const list: { text: string; go: string; help: string; critical: boolean }[] =
    []
  function add(text: string, go: string, help: string, critical = true) {
    list.push({ text, go, help, critical })
  }
  if (s.power < s.load)
    add(
      'Не хватает ' + format(s.load - s.power) + ' МВт',
      'produce3',
      'Усилить генерацию',
    )
  if (s.water < s.thirst)
    add(
      'Дефицит воды · ' + format(s.thirst - s.water) + ' м³/д',
      'produce9',
      'Настроить очистку',
    )
  if (s.shortage > 0)
    add(
      'Срочный ввоз · ' + format(s.shortage) + ' т/д',
      'produce1',
      'Увеличить урожай',
    )
  if (s.dailyFood < 0)
    add(
      'Еды на ' + Math.ceil(w.stock / -s.dailyFood) + ' дн.',
      'produce5',
      'Увеличить поставки',
    )
  if (s.staff.required > s.staff.available)
    add(
      'Не хватает ' +
        format(s.staff.required - s.staff.available) +
        ' работников',
      'staff',
      'Снизить нагрузку смен',
    )
  for (const [k, v, title] of [
    [6, s.health, 'Медицина'],
    [7, s.education, 'Школы'],
    [8, s.meals, 'Столовые'],
  ] as const)
    if (v < 100)
      add(title + ' · охват ' + v + '%', 'produce' + k, 'Расширить службу')
  if (s.imports > 0)
    add(
      'Ввоз еды · ' + format(s.imports) + ' т/д',
      'produce1',
      'Открыть фермы',
      false,
    )
  if (w.people === s.capacity)
    add('Все квартиры заняты', 'produce2', 'Добавить жильё', false)
  if (w.materials >= s.storage)
    add('Склад материалов заполнен', 'storage', 'Расширить склад', false)
  return list
}
export const resourceNames = [
  'Энергия',
  'Вода',
  'Еда',
  'Склад',
  'Наука',
  'Работники',
]
const resourceKinds = [3, 9, 1, 11, 10, 4]
const short = (v: number) =>
  v >= 10000 ? (v / 1000).toFixed(1) + 'к' : String(Math.round(v))
export function hud(w: World, s: Overview) {
  const numbers = sample(w, s)
  return (
    resourceKinds
      .slice(0, 3)
      .map((k, i) => {
        const a = numbers[i * 2],
          b = numbers[i * 2 + 1]
        const warn = a > b
        return (
          '<button aria-label="' +
          resourceNames[i] +
          ' ' +
          format(b) +
          ' при спросе ' +
          format(a) +
          '" data-action="chart' +
          i +
          '" style="--ink:' +
          palette[k] +
          '" class="stat ' +
          (warn ? 'low' : '') +
          '">' +
          icon(symbols[k]) +
          '<b>' +
          (i === 2 ? format(b) : short(b)) +
          '/' +
          (i === 2 ? format(a) : short(a)) +
          '</b></button>'
        )
      })
      .join('') + link('treasury', icon('coins') + short(w.cash), 'stat gold')
  )
}
export function resourceHTML(w: World, i: number) {
  const s = system(w),
    values = sample(w, s),
    j = i * 2
  const legend =
    i === 5
      ? ['Нужно', 'Доступно']
      : i > 2
        ? ['Запас', 'Лимит']
        : ['Выработка', 'Расход']
  const order = i < 3 ? [1, 0] : [0, 1]
  const rows = [...w.history, values]
  const peak = Math.max(1, ...rows.flatMap((row) => [row[j], row[j + 1]]))
  const graph = order
    .map((n, index) => {
      const points = rows.map((row, t) => [
        6 + (288 * t) / Math.max(1, rows.length - 1),
        96 - (90 * row[j + n]) / peak,
      ])
      const end = points.at(-1)!
      return (
        '<g stroke="' +
        (index ? '#b54b14' : '#127461') +
        '"><polyline stroke-width="3" fill="none" points="' +
        points.join(' ') +
        '"/><circle cx="' +
        end[0] +
        '" cy="' +
        end[1] +
        '" r="3"/></g>'
      )
    })
    .join('')
  return (
    '<div class="chartHead">' +
    legend
      .map(
        (name, n) =>
          '<span>' +
          name +
          ' <b>' +
          format(values[j + order[n]]) +
          '</b></span>',
      )
      .join('') +
    '</div>' +
    (w.history.length
      ? '<svg class="trend" viewBox="0 0 300 102">' +
        graph +
        '</svg><small>' +
        w.history.length +
        ' дн. назад → сейчас</small>'
      : '<div class="compare">' +
        order
          .map(
            (n) =>
              '<i style="width:' + (values[j + n] * 100) / peak + '%"></i>',
          )
          .join('') +
        '</div>') +
    '<h3>' +
    [
      'Резерв ' + delta(s.power - s.load),
      'Резерв ' + delta(s.water - s.thirst),
      'Запас ' + format(w.stock) + ' · ввоз ' + format(s.imports),
      'Выпуск +' + format(s.production),
      'Выпуск +' + format(s.research),
      'Свободно ' + format(s.staff.available - s.staff.employed),
    ][i] +
    '</h3>' +
    link(
      ['produce3', 'produce9', 'produce1', 'storage', 'research', 'staff'][i],
      badge(resourceKinds[i]) +
        ['Генерация', 'Очистка', 'Фермы', 'Склады', 'Программы', 'Смены'][i] +
        icon('chevron-right'),
      'line',
    )
  )
}
export function warningHTML(w: World, s: Overview) {
  const alerts = issues(w, s).filter((a) => a.critical)
  return alerts.length
    ? link('alerts', icon('triangle-alert') + alerts.length, 'danger')
    : ''
}
export function alertsHTML(w: World) {
  const list = issues(w, system(w))
  return (
    list
      .map((a) =>
        link(
          a.go,
          icon(a.critical ? 'triangle-alert' : 'clipboard-list') +
            '<span>' +
            a.text +
            '<small>' +
            a.help +
            '</small></span>' +
            icon('chevron-right'),
          'line' + (a.critical ? ' danger' : ''),
        ),
      )
      .join('') || '<p>Все потребности обеспечены.</p>'
  )
}
export function floorSummary(w: World, n: number) {
  const start = (n - 1) * 8
  const types = kinds(w).slice(start, start + 8)
  const busy =
    w.works?.id ?? (w.job && w.job.site < 9 ? indexOfSite(w.job.site) : -1)
  const { assigned, jobs } = workforce(w)
  const total = (a: number[]) =>
    a.slice(start, start + 8).reduce((x, y) => x + y, 0)
  const filled = types.filter((k, i) => k >= 0 || i + start === busy).length
  const staff = total(assigned),
    need = total(jobs)
  return { types, start, busy, filled, staff, need }
}
export function floorStrip(w: World, n: number, interactive = true) {
  const { types, start, busy, filled, staff, need } = floorSummary(w, n)
  const cells = types
    .map((k, i) => {
      const id = start + i,
        working = busy === id
      const off = w.sectors[id].mode === 3
      const label = working ? 'Стройка' : (names[k] ?? 'Площадка')
      const level =
        w.sectors[id].kind >= 0 && !working ? w.sectors[id].level : 0
      const body =
        (working ? icon('hard-hat') : k < 0 ? icon('plus') : icon(symbols[k])) +
        (level ? '<b>' + level + '</b>' : '')
      const attrs =
        ' class="slot ' +
        (working ? 'building' : k < 0 ? 'empty' : off ? 'disabled' : '') +
        '" style="--ink:' +
        (palette[k] ?? '#ffbd60') +
        '" title="' +
        label +
        '" aria-label="' +
        label +
        (off ? ', отключено' : '') +
        ', сектор ' +
        (i + 1) +
        (level ? ', уровень ' + level : '') +
        '"'
      return interactive
        ? '<button data-action="sector' +
            id +
            '"' +
            attrs +
            '>' +
            body +
            '</button>'
        : '<span' + attrs + '>' + body + '</span>'
    })
    .join('')
  return (
    '<span class="occupancy"><b>' +
    filled +
    '/8 мест</b><span class="' +
    (staff < need ? 'danger' : '') +
    '">' +
    icon('users-round') +
    staff +
    '/' +
    need +
    '</span></span><span class="slots">' +
    cells +
    '</span>'
  )
}
export function workersHTML(w: World, services = '') {
  const { staff: s } = system(w)
  return (
    '<div class="summaryBlock">' +
    icon('briefcase-business') +
    '<b>' +
    format(s.employed) +
    ' из ' +
    format(s.available) +
    ' работают</b>' +
    bar(s.employed, s.available) +
    '</div><small>Автосмены · ' +
    (s.required > s.available
      ? 'не хватает ' + format(s.required - s.available)
      : 'свободно ' + format(s.available - s.employed)) +
    '</small>' +
    '<div class="split">' +
    link('floorsView', 'По этажам', services ? '' : 'active') +
    link('servicesView', 'По службам', services ? 'active' : '') +
    '</div>' +
    (services ||
      [7, 6, 5, 4, 3, 2, 1]
        .map(
          (n) =>
            '<div class="deck"><strong>' +
            n +
            ' · ' +
            floorNames[n - 1] +
            '</strong>' +
            floorStrip(w, n) +
            '</div>',
        )
        .join(''))
  )
}
export function storageHTML(w: World) {
  const s = system(w)
  const stock = (
    k: number,
    title: string,
    val: string,
    explain: string,
    action: string,
    ratio = '',
  ) =>
    link(
      action,
      badge(k) +
        '<span>' +
        title +
        ' · ' +
        val +
        ratio +
        '<small>' +
        explain +
        '</small></span>' +
        icon('chevron-right'),
      'line',
    )
  return (
    stock(
      1,
      'Продукты',
      format(w.stock),
      format(s.food) +
        ' / ' +
        format(s.need) +
        ' · ввоз ' +
        format(s.imports) +
        ' · ' +
        delta(s.dailyFood) +
        '/д',
      'produce1',
    ) +
    stock(
      11,
      'Материалы',
      format(w.materials) + ' / ' + s.storage,
      w.materials >= s.storage ? 'Заполнен' : '+' + format(s.production) + '/д',
      'produce4',
      bar(w.materials, s.storage),
    ) +
    stock(
      10,
      'Исследования',
      format(w.science) + ' / 500',
      '+' + format(s.research) + '/д',
      'research',
      bar(w.science, 500),
    ) +
    '<h3>Склады</h3>' +
    units(w, 11)
  )
}
function units(w: World, k: number) {
  const data = system(w),
    list = kinds(w)
  return (
    w.sectors
      .map((sector, id) => {
        const kind = sector.kind < 0 ? list[id] : sector.kind
        if (kind !== k) return ''
        const v = output(sector, id, data.staff.efficiency[id])
        const yieldText = [
          format(v.happiness) + ' комф.',
          format(v.food) + ' т/д',
          format(v.capacity) + ' мест',
          format(v.power) + ' МВт',
          format(v.materials) + ' ед./д',
          format(v.trains) + ' т/д',
          format(v.health) + ' чел.',
          format(v.school) + ' мест',
          format(v.meals) + ' порций',
          format(v.water) + ' м³/д',
          format(v.research) + ' ед./д',
          format(v.storage) + ' мест',
        ]
        const terrace = terraceIds.indexOf(id) >= 0
        const status =
          w.works?.id === id
            ? 'Идут работы'
            : (sector.kind < 0
                ? 'Терраса'
                : sector.mode === 3
                  ? 'Пауза'
                  : 'Работает') +
              ' · ' +
              data.staff.assigned[id] +
              '/' +
              data.staff.jobs[id] +
              ' чел.'
        const terraceYield = [
          '+12 комф.',
          '',
          '600 мест',
          '18 МВт',
          '2 ед./д',
          '6 т/д',
        ]
        return link(
          'sector' + id,
          badge(k) +
            '<span>' +
            (terrace ? 'Терраса · ' : '') +
            sectorLabel(id) +
            (sector.kind >= 0 ? ' <em>Ур. ' + sector.level + '</em>' : '') +
            '<small>' +
            status +
            '</small></span><b>' +
            (sector.kind < 0 ? terraceYield[k] : yieldText[k]) +
            '</b>',
          'line',
        )
      })
      .join('') ||
    '<p>Нет действующих секторов. Выберите помещение для перепланировки.</p>' +
      link('staff', 'К помещениям')
  )
}
export function productionHTML(w: World, k: number) {
  const s = system(w)
  const labels = [
    'Парк',
    'Фермы',
    'Жильё',
    'Энергия',
    'Цеха',
    'Транспорт',
    'Медицина',
    'Школы',
    'Столовые',
    'Вода',
    'Наука',
    'Склады',
  ]
  const tabs = [1, 3, 9, 4, 10, 5, 2, 6, 7, 8, 0, 11]
    .map((i) =>
      link('produce' + i, badge(i) + labels[i], i === k ? 'chosen' : ''),
    )
    .join('')
  const info = [
    'Благополучие ' + s.happy + '%',
    'Расход ' +
      format(s.need) +
      ' · урожай ' +
      format(s.food) +
      ' · ввоз ' +
      format(s.imports),
    'Жильё ' + format(w.people) + ' / ' + format(s.capacity),
    'Выработка ' + format(s.power) + ' МВт · расход ' + format(s.load) + ' МВт',
    'Выпуск ' +
      format(s.production) +
      ' ед./д · склад ' +
      format(w.materials) +
      ' / ' +
      s.storage,
    'Перевозка ' + format(s.logistics) + ' т/д · нужно ' + format(s.imports),
    'Медицина · охват ' + s.health + '%',
    'Образование · охват ' + s.education + '%',
    'Горячие обеды · охват ' + s.meals + '%',
    'Очистка ' +
      format(s.water) +
      ' м³/д · расход ' +
      format(s.thirst) +
      ' м³/д',
    'Исследования +' + format(s.research) + ' ед./д',
    'Склад ' + format(w.materials) + ' / ' + s.storage,
  ]
  return (
    '<div class="industries">' +
    tabs +
    '</div><h3>' +
    info[k] +
    '</h3>' +
    (k === 1
      ? ''
      : k === 4 || k === 10
        ? '<small>В секторах указана базовая отдача до распределения инженеров и учёта дефицитов.</small>'
        : '') +
    units(w, k)
  )
}
