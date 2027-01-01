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
  modes,
} from './economy'
import type { World } from './world'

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
export function hud(w: World, s: Overview) {
  const cells: [number, string, string, string, string, boolean][] = [
    [
      3,
      'Энергия',
      format(s.power) + ' МВт',
      delta(s.power - s.load) + ' резерв',
      'produce3',
      s.load > s.power,
    ],
    [
      9,
      'Вода',
      format(s.water) + ' м³/д',
      delta(s.water - s.thirst) + ' остаток',
      'produce9',
      s.water < s.thirst,
    ],
    [
      1,
      'Еда',
      format(w.stock) + ' т',
      format(s.food) + ' из ' + format(s.need) + ' т/д',
      'produce1',
      s.dailyFood < 0 || s.shortage > 0,
    ],
    [
      11,
      'Склад',
      format(w.materials) + ' / ' + s.storage,
      w.materials >= s.storage
        ? 'Заполнен'
        : '+' +
          format(Math.min(s.production, s.storage - w.materials)) +
          ' мат./д',
      'storage',
      false,
    ],
    [
      10,
      'Наука',
      format(w.science) + ' / 500',
      w.science >= 500
        ? 'Архив полон'
        : '+' + format(Math.min(s.research, 500 - w.science)) + ' иссл./д',
      'research',
      false,
    ],
    [
      4,
      'Работают',
      format(s.staff.employed),
      s.staff.available >= s.staff.required
        ? format(s.staff.available - s.staff.employed) + ' свободно'
        : format(s.staff.required - s.staff.available) + ' вакансий',
      'staff',
      s.staff.available < s.staff.required,
    ],
  ]
  return cells
    .map(([k, label, value, hint, a, warn]) =>
      link(
        a,
        badge(k) +
          '<span><small>' +
          label +
          '</small><b>' +
          value +
          '</b><small>' +
          hint +
          '</small></span>',
        'resource' + (warn ? ' danger' : ''),
      ),
    )
    .join('')
}
export function warningHTML(w: World, s: Overview) {
  const alerts = issues(w, s)
  if (!alerts.length) return ''
  const first = alerts[0]
  return link(
    'alerts',
    icon(first.critical ? 'triangle-alert' : 'truck') +
      first.text +
      (alerts.length > 1 ? '<b>+' + (alerts.length - 1) + '</b>' : '') +
      icon('chevron-right'),
    first.critical ? 'danger' : '',
  )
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
  const busy = w.works?.id ?? (w.job ? indexOfSite(w.job.site) : -1)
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
      const label = working ? 'Стройка' : (names[k] ?? 'Площадка')
      const level =
        w.sectors[id].kind >= 0 && !working ? w.sectors[id].level : 0
      const body =
        (working ? icon('hard-hat') : k < 0 ? icon('plus') : icon(symbols[k])) +
        (level ? '<b>' + level + '</b>' : '')
      const attrs =
        ' class="slot ' +
        (working ? 'building' : k < 0 ? 'empty' : '') +
        '" style="--ink:' +
        (palette[k] ?? '#ffbd60') +
        '" title="' +
        label +
        '" aria-label="' +
        label +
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
export function workersHTML(w: World) {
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
    '</div><p>' +
    (s.required > s.available
      ? 'Не хватает ' +
        format(s.required - s.available) +
        ' человек. Цеха и лаборатории работают на ' +
        Math.round(s.staffing * 100) +
        '%. Снизьте режим в менее важных секторах.'
      : 'Свободно ' +
        format(s.available - s.employed) +
        ' работников. Для усиленных смен и улучшений нужно больше людей.') +
    '</p><small>Показаны занятые помещения и работники на смене из требуемых. Нажмите значок сектора для управления.</small>' +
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
      .join('')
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
      format(w.stock) + ' т',
      'Урожай за день ' +
        format(s.food) +
        ' т, расход ' +
        format(s.need) +
        ' т, обычный ввоз ' +
        format(s.imports - s.emergency) +
        ' т.' +
        (s.shortage ? ' Срочный ввоз ' + format(s.shortage) + ' т.' : '') +
        ' Изменение запаса ' +
        delta(s.dailyFood) +
        ' т/д.',
      'produce1',
    ) +
    stock(
      11,
      'Материалы',
      format(w.materials) + ' / ' + s.storage,
      'Выпуск ' +
        format(s.production) +
        ' ед./д. ' +
        (w.materials >= s.storage
          ? 'Приём остановлен. Расширьте склад или начните стройку.'
          : 'Свободно ' +
            format(Math.max(0, s.storage - w.materials)) +
            ' мест.'),
      'produce4',
      bar(w.materials, s.storage),
    ) +
    stock(
      10,
      'Исследования',
      format(w.science) + ' / 500',
      'Темп ' + format(s.research) + ' ед./д. Открыть программы города.',
      'research',
      bar(w.science, 500),
    ) +
    '<h3>Складские помещения</h3><small>В базовом хранилище 60 мест. Остальные дают склады.</small>' +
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
        const v = output(sector, id)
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
            : (sector.kind < 0 ? 'Проект террасы' : modes[sector.mode]) +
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
    'Урожай ' +
      format(s.food) +
      ' из ' +
      format(s.need) +
      ' т/д · ввоз ' +
      format(s.imports) +
      ' т/д',
    'Жильё ' + format(w.people) + ' / ' + format(s.capacity),
    'Выработка ' + format(s.power) + ' МВт · расход ' + format(s.load) + ' МВт',
    'Выпуск ' +
      format(s.production) +
      ' ед./д · склад ' +
      format(w.materials) +
      ' / ' +
      s.storage,
    'Перевозка ' +
      format(s.logistics) +
      ' т/д · нужно ' +
      format(s.imports) +
      ' т/д',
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
      ? '<small>Выберите ферму для улучшения или смены режима.</small>'
      : k === 4 || k === 10
        ? '<small>В секторах указана базовая отдача до распределения инженеров и учёта дефицитов.</small>'
        : '') +
    units(w, k)
  )
}
