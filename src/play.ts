import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-700.css'
import '@fontsource/manrope/latin-700.css'
import './style.css'
import './hud.css'
import './north.css'
import './play.css'
import {
  createIcons,
  Users,
  Coins,
  Hammer,
  Plus,
  Minus,
  Check,
  Pause,
  Play,
  Zap,
  Droplets,
  Settings,
  X,
  Layers,
  Trees,
  Building2,
  Sun,
  Waves,
  Mountain,
  Snowflake,
  LockKeyhole,
  MapPin,
  Move,
  Trash2,
  ArrowUp,
  CircleHelp,
  Landmark,
  ChartNoAxesCombined,
  Globe,
  ScrollText,
  Eye,
  EyeOff,
  Rotate3d,
  Scan,
} from 'lucide'
import { hudIcons, icon, symbols, badge } from './hud'
import { names } from './economy'
import { createEngine } from './engine'
import { fresh } from './world'
import type { Mode } from './cutaway'
import { atlas } from './atlas'
import { regions, monuments } from './regions'
import { goods, cost } from './exchange'
import { discoveries, prerequisite } from './discoveries'
import { lab, debug } from './lab'
import {
  relief,
  local,
  start,
  restoreCampaign,
  network,
  syncCampaign,
  conditions,
  study,
  projectGate,
  targets,
  projectCosts,
  founding,
  nextCost,
  sitePrices,
  siteEffects,
  prices,
  effects,
  staffing,
  qualified,
  watts,
  starter,
  settle,
  order,
  rearrange,
  borrow,
  provision,
  resettle,
  type Campaign,
} from './continent'

const $ = (id: string) => document.getElementById(id)!
const main = document.querySelector('main')!,
  canvas = document.querySelector('canvas')!,
  panel = document.querySelector('section')!
const key = 'kovcheg.continent.2'
let g = start(),
  safe = true,
  backup: Campaign | undefined,
  quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
let mode: Mode = 'city',
  floor = 0,
  view = '',
  selected = -1,
  moving = -1,
  speed = 1,
  info = '',
  tags = true
const fmt = (n: number) =>
  n.toLocaleString('ru-RU', { maximumFractionDigits: 1 })
const sign = (n: number) => (n > 0 ? '+' : '') + fmt(n)
const btn = (a: string, label: string, cls = '') =>
  '<button data-a="' + a + '" class="' + cls + '">' + label + '</button>'
const row = (label: string, value: string, bad = false) =>
  '<div class="pair"><span>' +
  label +
  '</span><b class="' +
  (bad ? 'danger' : '') +
  '">' +
  value +
  '</b></div>'
const cash = (n: number) => icon('coins') + ' ' + fmt(n)
const note = (s: string) => '<div class="strip">' + s + '</div>'
const glyphs = {
  ...hudIcons,
  Users,
  Coins,
  Hammer,
  Plus,
  Minus,
  Check,
  Pause,
  Play,
  Zap,
  Droplets,
  Settings,
  X,
  Layers,
  Trees,
  Building2,
  Sun,
  Waves,
  Mountain,
  Snowflake,
  LockKeyhole,
  MapPin,
  Move,
  Trash2,
  ArrowUp,
  CircleHelp,
  Landmark,
  ChartNoAxesCombined,
  Globe,
  ScrollText,
  Eye,
  EyeOff,
  Rotate3d,
  Scan,
}
function save() {
  if (backup || !safe) return
  try {
    localStorage.setItem(key, JSON.stringify(g))
  } catch {
    safe = false
    alert('Не удалось записать город. Сохраните JSON в настройках.')
  }
}
try {
  const raw = localStorage.getItem(key)
  if (raw) {
    g = restoreCampaign(raw)
    const old = g.month,
      before = g.cash
    syncCampaign(g, Date.now())
    if (g.month > old)
      info =
        'Прошло месяцев · ' +
        (g.month - old) +
        ' · ' +
        sign(g.cash - before) +
        ' млн'
  }
} catch {
  safe = false
  alert(
    'Сохранение не читается. Защита от перезаписи включена до импорта или сброса.',
  )
}
const model = fresh()
const engine = canvas.getContext('webgl2', { alpha: true, antialias: true })
  ? createEngine(canvas, (hit) => {
      if (hit.land !== undefined) return act('land:' + hit.land)
      if (!g.cities[g.current].floors) return act('build')
      if (hit.sector !== undefined)
        return act('room:' + ((floor - 1) * 8 + hit.sector))
      if (hit.floor) return act('floor:' + hit.floor)
    })
  : null
main.className = 'campaign'
main.querySelector('header')!.innerHTML = ''
$('tools').remove()
$('details').remove()
$('actions').innerHTML = ''
document.querySelector('footer')!.innerHTML = ''
$('close').dataset.a = 'close'
$('show').onclick = () => {
  main.hidden = false
  $('show').hidden = true
  render()
}
function layout() {
  if (!engine) return
  if (main.hidden) return engine.bounds(0, 0)
  const wide = innerWidth > 980
  const top = view
    ? $('stats').getBoundingClientRect().bottom + 4
    : Math.max(
        $('layers').getBoundingClientRect().bottom,
        main.querySelector('header')!.getBoundingClientRect().bottom,
      ) + 6
  engine.bounds(
    top,
    view
      ? wide
        ? 15
        : panel.offsetHeight + 16
      : innerHeight - $('dock').getBoundingClientRect().top + 5,
    0,
    view && wide ? panel.offsetWidth + 32 : 0,
  )
}
function change(m: Mode, n = 0) {
  mode = m
  floor = n
  view = ''
  selected = -1
  moving = -1
}
function recommendation(s: ReturnType<typeof network>['cities'][number]) {
  const c = g.cities[g.current]
  if (c.job)
    return [
      'build',
      icon('hard-hat') +
        ' ' +
        jobName() +
        ' · ' +
        Math.ceil(c.job.left / 1000 / speed) +
        (g.paused ? ' с · пауза' : ' с'),
    ]
  if (!c.floors) return ['build', icon('hammer') + ' Возвести первый этаж']
  const missing = starter.find((k) => !s.qty[k])
  if (missing !== undefined)
    return ['build', icon(symbols[missing]) + ' ' + names[missing]]
  if (!c.sites.some(Boolean))
    return [
      mode === 'valley' ? 'plots' : 'valley',
      icon('trees') + ' Освоить округ',
    ]
  if (!c.studied.length)
    return ['science', icon('flask-conical') + ' Первое открытие']
  if (!c.certified && s.capacity < targets[g.current])
    return ['build', icon('house') + ' Расширить жильё']
  if (!c.certified && s.water <= s.thirst)
    return ['build', icon('droplets') + ' Увеличить очистку']
  if (!c.certified && s.food <= s.demand)
    return ['build', icon('sprout') + ' Расширить теплицы']
  if (!c.certified && s.power < s.load)
    return ['build', icon('zap') + ' Добавить мощность']
  if (!c.certified && c.nature < 35 && !s.qty[0] && !c.sites[1])
    return ['build', icon('leaf') + ' Разбить парк']
  if (!c.certified)
    return ['goals', icon('check') + ' Автономность · ' + c.stable + '/3']
  if (g.current === g.cities.length - 1 && g.current < 5)
    return ['visit:' + (g.current + 1), icon('map') + ' Новый регион']
  if (c.studied.length < 4)
    return ['science', icon('flask-conical') + ' Исследования']
  return [
    'goals',
    icon('globe') +
      ' ' +
      (g.won ? 'Континент объединён' : monuments[g.current]),
  ]
}
function jobName() {
  const j = g.cities[g.current].job
  return !j
    ? 'Свободна'
    : j.type === 'floor'
      ? 'Новый этаж'
      : j.type === 'room'
        ? names[j.kind]
        : j.type === 'site'
          ? regions[g.current].project[j.id]
          : monuments[g.current]
}
function render(reset = false) {
  const i = g.current,
    c = g.cities[i],
    r = regions[i],
    report = network(g),
    s = report.cities[i]
  const inside = mode === 'floor' || mode === 'cut'
  document.body.dataset.mode = mode
  main.classList.toggle('sandbox', !!backup)
  const stat = (a: string, k: string, text: string, low = false) =>
    btn(a, icon(k) + '<b>' + text + '</b>', 'stat ' + (low ? 'low' : ''))
  $('stats').innerHTML =
    stat('supply', 'zap', s.power + '/' + s.load, s.power < s.load) +
    stat('supply', 'droplets', s.water + '/' + s.thirst, s.water < s.thirst) +
    stat('supply', 'sprout', s.food + '/' + s.demand, s.food < s.demand) +
    stat(
      'bank',
      'coins',
      g.cash >= 10000 ? fmt(g.cash / 1000) + 'к' : fmt(Math.floor(g.cash)),
      report.net < 0,
    )
  main.querySelector('header')!.innerHTML =
    btn('atlas', icon(r.icon) + r.name) +
    btn('people', icon('users') + s.n) +
    btn('build', icon('hard-hat') + Number(!!c.job) + '/1') +
    btn(backup ? 'lab' : 'settings', backup ? 'DEV' : icon('settings'))
  $('layers').hidden = !inside
  $('layers').innerHTML = inside
    ? Array.from({ length: c.floors }, (_, j) =>
        btn('floor:' + (j + 1), '' + (j + 1), floor === j + 1 ? 'active' : ''),
      ).join('') + btn('build', '+')
    : ''
  const pins = $('pins')
  const html = !tags
    ? ''
    : mode === 'floor'
      ? Array.from({ length: 8 }, (_, j) => {
          const id = (floor - 1) * 8 + j,
            v = c.rooms[id],
            busy = c.job?.type === 'room' && c.job.id === id
          return btn(
            'room:' + id,
            icon(
              busy
                ? 'hard-hat'
                : !v
                  ? 'plus'
                  : v.on
                    ? symbols[v.kind]
                    : 'pause',
            ) + (v ? '<b>' + v.level + '</b>' : ''),
            'mapLabel ' +
              (selected === id ? 'chosen' : v && !v.on ? 'off' : ''),
          )
        }).join('')
      : mode === 'valley'
        ? r.project
            .map((_, j) =>
              btn(
                'land:' + j,
                icon(c.sites[j] ? 'check' : ['house', 'trees', 'anvil'][j]),
                'mapLabel',
              ),
            )
            .join('')
        : ''
  if (pins.dataset.key !== html) {
    pins.innerHTML = html
    pins.dataset.key = html
  }
  const [action, text] = recommendation(s)
  $('goal').innerHTML =
    moving >= 0
      ? btn('cancelMove', 'Выберите пустое место · Отмена')
      : info
        ? btn('log', info)
        : ''
  $('goal').hidden = !$('goal').innerHTML
  $('actions').innerHTML =
    btn('camera', icon('orbit')) +
    btn(action, text, 'call') +
    btn('goals', icon('clipboard-list'))
  document.querySelector('footer')!.innerHTML =
    '<div id="time">' +
    btn('pause', icon(g.paused ? 'play' : 'pause')) +
    btn('speed', speed + '×<small>М' + (g.month + 1) + '</small>') +
    '</div><nav>' +
    [
      ['city', 'building-2', 'Город'],
      ['valley', 'trees', 'Округ'],
      ['trade', 'chart-no-axes-combined', 'Биржа'],
      ['science', 'flask-conical', 'Наука'],
      ['atlas', 'map', 'Карта'],
    ]
      .map(([a, k, t]) => btn(a, icon(k) + t, mode === a ? 'active' : ''))
      .join('') +
    '</nav>'
  const scroll = panel.scrollTop
  const detailsOpen = panel.querySelector('details')?.open
  panel.hidden = !view
  panel.dataset.view = view.startsWith('room:') ? 'sector' : view
  if (view) {
    const [title, content] = sheet(view, report)
    $('body').innerHTML = '<h2>' + title + '</h2>' + content
    if (!reset && detailsOpen)
      panel.querySelector('details')?.setAttribute('open', '')
    panel.scrollTop = reset ? 0 : scroll
  }
  createIcons({ icons: glyphs })
  for (const b of main.querySelectorAll<HTMLButtonElement>('button[data-a]')) {
    const a = b.dataset.a!,
      [key, n] = a.split(':')
    if (key === 'room')
      b.setAttribute(
        'aria-label',
        'Сектор ' +
          ((+n % 8) + 1) +
          ' · ' +
          (names[c.rooms[+n]?.kind ?? -1] ?? 'Свободно'),
      )
    else if (key === 'land') b.setAttribute('aria-label', r.project[+n])
    else if (!b.textContent)
      b.setAttribute(
        'aria-label',
        (
          {
            goals: 'Цели',
            camera: 'Камера',
            settings: 'Настройки',
            pause: 'Пауза или продолжение',
          } as Record<string, string>
        )[a] ?? a,
      )
  }
  model.sectors = c.rooms.map((v) => ({
    kind: v?.kind ?? -1,
    level: v?.level ?? 1,
    mode: v?.on ? 1 : 3,
  }))
  model.day = (g.month % 12) * 30
  model.paused = g.paused
  engine?.sync(
    model,
    {
      mode,
      floor,
      hidden: new Set(),
      selected,
      district: {
        region: i,
        monument: c.monument,
        count: c.floors,
        building: c.job?.type === 'floor',
        sites: c.sites,
        nature: c.nature,
        work: c.job?.type === 'room' ? c.job.id : -1,
      },
    },
    quiet,
  )
  layout()
}
function sheet(
  page: string,
  net: ReturnType<typeof network>,
): [string, string] {
  const [name, arg] = page.split(':'),
    k = Number(arg),
    i = g.current,
    c = g.cities[i],
    r = regions[i],
    s = net.cities[i],
    j = c.job
  const home = btn('goals', icon('check') + ' Автономность')
  const cluster = (kind: number, level = 1) => {
    const label =
      kind === 4
        ? i === 0
          ? '+10 млн от переработки'
          : '+18 партий · ' + goods[i]
        : effects[kind]
    return label + (level === 1 ? '' : ' · ×' + fmt(1 + 0.6 * (level - 1)))
  }
  const supply = [
    ['Энергия', s.power, s.load],
    ['Вода', s.water, s.thirst],
    ['Еда', s.food, s.demand],
  ] as const
  const building = j
    ? note(
        jobName() +
          ' · ' +
          Math.ceil(j.left / 1000) +
          ' с на 1×<progress value="' +
          (j.duration - j.left) +
          '" max="' +
          j.duration +
          '"></progress>',
      ) + btn('cancel', 'Отменить · вернуть ' + cash(j.price))
    : ''
  switch (name) {
    case 'atlas':
      return [
        'Континент',
        atlas(g) + btn('log', icon('scroll-text') + ' Хроника'),
      ]
    case 'visit': {
      const region = regions[k]
      return [
        region.name,
        note(
          region.terrain +
            ' · ' +
            goods[k] +
            '<small>' +
            region.focus +
            '</small>',
        ) +
          row('Автономность', targets[k] + ' жителей') +
          row('Мегапроект', monuments[k]) +
          (k === g.cities.length && g.cities[k - 1].certified
            ? btn('settle', 'Основать · ' + cash(founding[k]), 'primary')
            : btn(
                'visit:' + (k - 1),
                'Сначала автономность · ' + regions[k - 1].name,
              )) +
          btn('atlas', 'К карте'),
      ]
    }
    case 'goals':
      return [
        g.won ? 'Континент объединён' : r.name + ' · цели',
        note(r.focus) +
          conditions(g, i, s)
            .map(([ok, t], n) =>
              btn(
                ['people', 'supply', 'bank', 'science', 'valley', 'valley'][n],
                icon(ok ? 'check' : 'circle-help') + t,
                ok ? 'complete' : '',
              ),
            )
            .join('') +
          note(
            c.certified
              ? 'Автономность подтверждена'
              : 'Выполняйте условия 3 месяца подряд · ' + c.stable + '/3',
          ) +
          (c.certified
            ? btn('atlas', icon('map') + ' Карта континента', 'primary')
            : '') +
          (c.monument
            ? note('✓ ' + monuments[i])
            : c.studied.length < 4
              ? btn(
                  'science',
                  monuments[i] + ' · наука ' + c.studied.length + '/4',
                )
              : projectGate(g)
                ? btn('build', monuments[i] + ' · ' + projectGate(g))
                : btn(
                    'monument',
                    monuments[i] + ' · ' + cash(projectCosts[i]),
                    'primary',
                  )) +
          btn('log', 'Хроника'),
      ]
    case 'supply':
      return [
        'Снабжение',
        '<small>Выработка / спрос за месяц</small>' +
          supply
            .map(([label, value, need]) =>
              row(label, value + ' / ' + need, value < need),
            )
            .join('') +
          row('Еда на складе', fmt(c.food)) +
          row('Доставка по сети', '+' + s.received + ' / −' + s.sent) +
          row('Аварийный импорт', fmt(s.imports), s.imports > 0) +
          btn('provision', 'Запас на год · ' + cash(100), 'primary') +
          btn('build', 'Добавить сектор') +
          btn('trade', 'Биржа и маршруты'),
      ]
    case 'build': {
      const missing =
        starter.find((x) => !s.qty[x]) ??
        (s.capacity < targets[i]
          ? 2
          : s.water <= s.thirst
            ? 9
            : s.food <= s.demand
              ? 1
              : s.power < s.load
                ? 3
                : !s.qty[0]
                  ? 0
                  : undefined)
      const empty = c.rooms.findIndex((v, id) => !v && id < c.floors * 8)
      return [
        'Строительство',
        building ||
          (!c.floors
            ? note(
                r.terrain +
                  ' · ' +
                  r.name +
                  '<small>Откройте первые 8 участков и примите 50 поселенцев.</small>',
              )
            : row(
                'Свободные сектора',
                String(c.floors * 8 - c.rooms.filter(Boolean).length),
              )) +
            (empty < 0 &&
            missing !== undefined &&
            c.rooms.some((v) => v?.kind === missing && v.level < 3)
              ? btn(
                  'inspect:' +
                    c.rooms.findIndex(
                      (v) => v?.kind === missing && v.level < 3,
                    ),
                  badge(missing) + ' Улучшить · ' + names[missing],
                  'primary',
                )
              : '') +
            (empty >= 0 && missing !== undefined
              ? btn(
                  'new:' + empty + ':' + missing,
                  badge(missing) +
                    names[missing] +
                    ' · ' +
                    cash(prices[missing]),
                  'primary',
                ) + note(cluster(missing))
              : '') +
            (empty >= 0 ? btn('room:' + empty, 'Выбрать сектор') : '') +
            (c.floors < 7
              ? btn(
                  'raise',
                  'Этаж ' + (c.floors + 1) + ' · ' + cash(nextCost(c)),
                  empty < 0 ? 'primary' : '',
                )
              : '') +
            (c.floors
              ? btn('floors', icon('layers') + ' Этажи и смены') +
                btn('valley', 'Участки в округе')
              : '') +
            btn('bank', 'Доступно · ' + cash(g.cash)),
      ]
    }
    case 'floors':
      return [
        'Этажи и смены',
        Array.from({ length: c.floors }, (_, n) => {
          const rooms = c.rooms.slice(n * 8, n * 8 + 8)
          return (
            '<div class="deck"><b>' +
            (n + 1) +
            ' · занято ' +
            rooms.filter(Boolean).length +
            '/8 · смена ' +
            rooms.reduce(
              (sum, v) =>
                sum +
                (v?.on
                  ? Math.ceil(
                      staffing[v.kind] *
                        (1 + 0.25 * (v.level - 1)) *
                        (c.studied.includes(2) ? 0.75 : 1),
                    )
                  : 0),
              0,
            ) +
            '</b><div class="rooms">' +
            rooms
              .map((v, id) =>
                btn(
                  'inspect:' + (n * 8 + id),
                  v ? badge(v.kind) : icon('plus'),
                  v && !v.on ? 'off' : '',
                ),
              )
              .join('') +
            '</div></div>'
          )
        }).join('') + btn('build', 'Строительство'),
      ]
    case 'room': {
      const v = c.rooms[k],
        loc = 'Этаж ' + (1 + Math.floor(k / 8)) + ' · сектор ' + ((k % 8) + 1)
      if (!v)
        return [
          loc,
          building ||
            '<div class="catalog">' +
              names
                .map((label, n) =>
                  btn(
                    'plan:' + k + ':' + n,
                    badge(n) +
                      '<span>' +
                      label +
                      '<small>' +
                      prices[n] +
                      ' млн</small></span>',
                  ),
                )
                .join('') +
              '</div>',
        ]
      const h = v.kind,
        eff =
          h === 1
            ? s.food
            : h === 3
              ? s.power
              : h === 9
                ? s.water
                : h === 2
                  ? s.capacity
                  : null,
        need = h === 1 ? s.demand : h === 3 ? s.load : h === 9 ? s.thirst : s.n
      const without = local(
        {
          ...g,
          cities: g.cities.map((city, n) =>
            i !== n
              ? city
              : {
                  ...city,
                  rooms: c.rooms.map((room, id) => (id === k ? null : room)),
                },
          ),
        },
        i,
      )
      const result =
        h === 1
          ? s.food - without.food
          : h === 2
            ? s.capacity - without.capacity
            : h === 3
              ? s.power - without.power
              : h === 9
                ? s.water - without.water
                : null
      return [
        names[h] + ' · ' + v.level,
        '<small>' +
          loc +
          '</small>' +
          note(
            v.on
              ? result === null
                ? cluster(h, v.level)
                : 'Вклад в город · ' + sign(result)
              : 'Приостановлено',
          ) +
          (eff !== null
            ? row('Город', eff + ' / ' + need, eff < need)
            : row('Смена', fmt(s.efficiency * 100) + '%')) +
          (j
            ? building
            : (v.level < 3
                ? btn(
                    'new:' + k + ':' + h,
                    icon('arrow-up') +
                      ' Улучшить · ' +
                      cash(prices[h] * v.level),
                    'primary',
                  )
                : '') +
              '<div class="split">' +
              (h === 2
                ? ''
                : btn(
                    'toggle:' + k,
                    icon(v.on ? 'pause' : 'play') + (v.on ? 'Стоп' : 'Пуск'),
                  )) +
              btn('move:' + k, icon('move') + ' Перенести') +
              btn('remove:' + k, icon('trash-2')) +
              '</div>'),
      ]
    }
    case 'plan': {
      const h = Number(page.split(':')[2])
      return [
        names[h],
        note(cluster(h)) +
          row('Потребление', watts[h] + ' МВт') +
          row(
            'Рабочие / специалисты',
            staffing[h] - qualified[h] + ' / ' + qualified[h],
          ) +
          btn(
            'new:' + k + ':' + h,
            'Построить · ' + cash(prices[h]),
            'primary',
          ) +
          btn('room:' + k, 'Назад'),
      ]
    }
    case 'plots':
      return [
        r.terrain,
        r.project
          .map((label, n) =>
            btn('land:' + n, icon(c.sites[n] ? 'check' : 'map-pin') + label),
          )
          .join(''),
      ]
    case 'land':
      return [
        r.project[k],
        note(siteEffects[k]) +
          row('Природа', c.nature + '%') +
          (c.sites[k]
            ? note('✓ Объект работает')
            : building ||
              btn('site:' + k, 'Освоить · ' + cash(sitePrices[k]), 'primary')) +
          btn('zoom:' + k, icon('scan') + ' Приблизить'),
      ]
    case 'people':
      return [
        'Жители · ' + s.n + ' / ' + s.capacity,
        row(
          'Рабочие / нужно',
          c.workers + ' / ' + s.workers,
          c.workers < s.workers,
        ) +
          row(
            'Специалисты / нужно',
            c.experts + ' / ' + s.experts,
            c.experts < s.experts,
          ) +
          row('Привлекательность', s.appeal + '/100') +
          row('Аренда', s.rent + ' тыс.') +
          row(
            'Прибудут за месяц',
            '+' + s.incoming + ' раб. · +' + s.talent + ' спец.',
          ) +
          '<div class="split">' +
          ['Льготы', 'Рынок', 'Люкс']
            .map((l, n) => btn('rent:' + n, l, c.rent === n ? 'active' : ''))
            .join('') +
          '</div>' +
          (!s.incoming && !s.talent && c.admit
            ? note(
                s.n >= s.capacity
                  ? 'Добавьте жильё'
                  : 'Проверьте еду, воду и энергию',
              )
            : '') +
          btn(
            'admit',
            icon(c.admit ? 'pause' : 'play') +
              (c.admit ? 'Закрыть въезд' : 'Открыть въезд'),
          ) +
          btn('leave:0', 'Помочь выехать 10 рабочим') +
          btn('leave:1', 'Помочь выехать 10 специалистам') +
          btn('floors', 'Этажи и смены') +
          home,
      ]
    case 'bank':
      return [
        'Казна · ' + fmt(g.cash) + ' млн',
        (g.cash < 50 && g.term
          ? btn('relief', 'Антикризисный аванс · 150 млн в долг', 'primary')
          : '') +
          row('Сеть за месяц', sign(net.net), net.net < 0) +
          note(r.name + ' · ' + sign(s.net) + ' млн/мес.') +
          row('Поступления', sign(s.income)) +
          row('Экспорт после затрат', sign(s.exports), s.exports < 0) +
          row('Содержание', '−' + fmt(s.upkeep)) +
          row(
            'Импорт и доставка',
            '−' + fmt(s.utility + s.imports * 0.2 + s.sent * 0.01),
          ) +
          btn('trade', icon('chart-no-axes-combined') + ' Биржа') +
          (g.debt
            ? note(
                'Долг ' +
                  fmt(g.debt) +
                  ' млн · ' +
                  g.term +
                  ' мес.<small>Ближайший платёж ' +
                  fmt(net.loan.principal + net.loan.interest) +
                  ' млн</small>',
              ) + btn('repay', 'Погасить досрочно')
            : btn(
                'borrow',
                icon('landmark') + ' Кредит 300 млн · 12% годовых',
              ) + '<small>60 месяцев · первый платёж 8 млн</small>') +
          btn('supply', 'Резерв еды'),
      ]
    case 'trade': {
      const limit = (n: number) => {
        const q = n ? s.product : s.grain,
          max = n ? c.product : c.grain

        const field = n ? 'product' : 'grain'
        const after = network({
          ...g,
          cities: g.cities.map((city, j) =>
            j === i ? { ...city, [field]: Math.min(200, max + 10) } : city,
          ),
        })
        const diff = after.net - net.net
        return note(
          '<b>' +
            goods[n] +
            ' · ' +
            q +
            ' партий</b>' +
            row(
              'Рынок / затраты',
              fmt(net.prices[n]) + ' / ' + fmt(cost(n)),
              net.prices[n] < cost(n),
            ) +
            row('Если лимит +10 · сеть', sign(diff), diff < 0) +
            '<div class="split">' +
            btn('limit:' + n + ':-10', '−10') +
            '<b>Лимит ' +
            max +
            '</b>' +
            btn('limit:' + n + ':10', '+10') +
            '</div>',
        )
      }
      return [
        'Биржа · млн/мес.',
        row('Места в поездах', s.grain + s.product + ' / ' + s.freight) +
          limit(0) +
          (i ? limit(i) : '') +
          btn('supply', 'Купить еду на год') +
          btn('route', icon('train-front') + ' Грузовой маршрут') +
          '<details><summary>Весь рынок</summary>' +
          goods
            .map((l, n) =>
              row(l, net.volume[n] + ' шт. × ' + fmt(net.prices[n])),
            )
            .join('') +
          '</details>',
      ]
    }
    case 'route':
      return [
        'Поставки еды',
        note(
          'Нужны станции в обоих городах. Отправляем избыток до 100 единиц на станцию за 0,01 млн/ед.',
        ) +
          row('Отправлено за месяц', fmt(s.sent)) +
          btn('send:-1', 'Без маршрута', c.send < 0 ? 'active' : '') +
          g.cities
            .map((dest, n) =>
              i === n
                ? ''
                : btn(
                    'send:' + n,
                    regions[n].name +
                      ' · ' +
                      (net.cities[n].qty[5] ? 'станция' : 'нет станции'),
                    c.send === n ? 'active' : '',
                  ),
            )
            .join(''),
      ]
    case 'science':
      return [
        'Наука · ' + r.name,
        row(
          'Лаборатории',
          fmt(c.science) + ' · +' + fmt(s.research) + '/мес.',
        ) +
          row(goods[i], fmt(c.produced) + ' партий') +
          '<div class="tech">' +
          discoveries[i]
            .map((d, n) =>
              btn(
                'tech:' + n,
                icon(
                  c.studied.includes(n)
                    ? 'check'
                    : d.parents.some((p) => !c.studied.includes(p))
                      ? 'lock-keyhole'
                      : ['sprout', 'zap', 'users', 'globe'][n],
                ) + d.name,
                c.studied.includes(n) ? 'active' : '',
              ),
            )
            .join('') +
          '</div>' +
          btn('build', 'Строительство'),
      ]
    case 'tech': {
      const d = discoveries[i][k],
        why = prerequisite(i, k, c.studied, c.science, c.produced)
      return [
        d.name,
        note(d.effect) +
          row('Наука', fmt(c.science) + ' / ' + d.science) +
          row(goods[i], fmt(c.produced) + ' / ' + d.requirement) +
          (why ? note(why) : btn('study:' + k, 'Изучить', 'primary')) +
          btn('science', 'К дереву'),
      ]
    }
    case 'camera':
      return [
        'Вид города',
        '<div class="tiles">' +
          [
            ['city', 'building-2', 'Город'],
            ['cut', 'layers', 'Разрез'],
            ['valley', 'trees', 'Округ'],
            ['plus', 'plus', 'Ближе'],
            ['minus', 'minus', 'Дальше'],
            ['home', 'scan', 'Сброс'],
            ['turn', 'rotate-3d', 'Поворот'],
            ['tags', 'map-pin', 'Метки'],
            ['hide', 'eye-off', 'Скрыть'],
          ]
            .map(([a, b, l]) => btn(a, icon(b) + l))
            .join('') +
          '</div>' +
          btn('settings', 'Настройки'),
      ]
    case 'log':
      return [
        'Хроника',
        g.log
          .map(
            (t) =>
              '<p>' +
              t.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
              '</p>',
          )
          .join('') || note('Заложен фундамент'),
      ]
    case 'lab':
      return [
        'Песочница',
        lab(g) + btn('exit', 'Вернуться в кампанию', 'primary'),
      ]
    default:
      return [
        'Настройки',
        note(
          'Месяц за 2 минуты на 1×. Вне игры до 7 суток. Коснитесь башни для разреза.',
        ) +
          btn('motion', 'Меньше движения · ' + (quiet ? 'да' : 'нет')) +
          btn('lab', 'Инструменты разработчика') +
          btn('export', 'Экспорт JSON') +
          btn('import', 'Импорт JSON') +
          btn('classic', 'Открыть прежний город') +
          btn('reset', 'Новая кампания'),
      ]
  }
}
const file = $('file') as HTMLInputElement
function replace(next: Campaign) {
  g = next
  g.time = Date.now()
  safe = true
  speed = 1
  change('city')
  save()
  render(true)
}
file.onchange = async () => {
  const f = file.files?.[0]
  if (!f) return
  file.value = ''
  try {
    const next = restoreCampaign(await f.text())
    if (confirm('Заменить текущую кампанию?')) replace(next)
  } catch {
    alert('Файл повреждён. Город сохранён.')
  }
}
function act(a: string) {
  syncCampaign(g, Date.now(), speed)
  const [cmd, arg, value] = a.split(':'),
    k = Number(arg),
    v = Number(value)
  const c = g.cities[g.current]
  let error = ''
  info = ''
  switch (cmd) {
    case 'close':
      view = ''
      selected = -1
      break
    case 'city':
    case 'valley':
    case 'cut':
      if (cmd === 'valley' && mode === 'valley' && !view) view = 'plots'
      else if (cmd === 'cut' && !c.floors) view = 'build'
      else if (cmd === 'city' && mode === 'city' && c.floors && !view)
        change('cut')
      else change(cmd)
      break
    case 'floor':
      if (k > c.floors) return
      mode = 'floor'
      floor = k
      selected = -1
      view = ''
      break
    case 'inspect':
      change('floor', 1 + Math.floor(k / 8))
      selected = k
      view = 'room:' + k
      break
    case 'room':
      if (moving >= 0) {
        error = rearrange(g, moving, k)
        if (!error) moving = -1
      } else {
        selected = k
        view = a
      }
      break
    case 'cancelMove':
      moving = -1
      break
    case 'move':
      moving = k
      tags = true
      view = ''
      selected = -1
      break
    case 'remove':
      if (confirm('Снести сектор и вернуть 70% вложений?')) {
        error = rearrange(g, k, 'remove')
        if (!error) {
          view = ''
          selected = -1
        }
      }
      break
    case 'toggle':
      error = rearrange(g, k, 'toggle')
      break
    case 'raise':
    case 'new':
    case 'site':
    case 'monument':
      error =
        cmd === 'raise'
          ? order(g, 'floor')
          : cmd === 'site'
            ? order(g, 'site', k)
            : cmd === 'new'
              ? order(g, 'room', k, v)
              : order(g, 'monument')
      if (!error) {
        if (cmd === 'new') change('floor', 1 + Math.floor(k / 8))
        else change(cmd === 'site' ? 'valley' : 'city')
      }
      break
    case 'cancel':
      if (c.job) {
        g.cash += c.job.price
        c.job = null
      }
      view = ''
      selected = -1
      break
    case 'study':
      error = study(g, k)
      view = 'science'
      break
    case 'limit': {
      const key = k ? 'product' : 'grain'
      c[key] = Math.max(0, Math.min(200, c[key] + v))
      break
    }
    case 'send':
      c.send = k
      break
    case 'rent':
      c.rent = k
      break
    case 'admit':
      c.admit = !c.admit
      break
    case 'leave':
      error = resettle(g, !!k)
      break
    case 'provision':
      error = provision(g)
      break
    case 'relief':
      error = relief(g)
      break
    case 'borrow':
      if (confirm('Взять 300 млн на 60 месяцев под 12% годовых?'))
        error = borrow(g)
      break
    case 'repay':
      if (g.cash < g.debt) error = 'Не хватает денег'
      else {
        g.cash -= g.debt
        g.debt = g.term = 0
      }
      break
    case 'visit':
      if (g.cities[k]) {
        g.current = k
        change('city')
        engine?.home()
      } else view = a
      break
    case 'settle':
      error = settle(g)
      if (!error) change('city')
      break
    case 'speed':
      speed = speed === 1 ? 5 : speed === 5 ? 20 : 1
      g.paused = false
      break
    case 'pause':
      g.paused = !g.paused
      break
    case 'motion':
      quiet = !quiet
      break
    case 'plus':
    case 'minus':
      engine?.magnify(cmd === 'plus' ? 1.25 : 0.8)
      view = ''
      break
    case 'turn':
      engine?.turn()
      view = ''
      break
    case 'zoom':
      engine?.focusLand(k)
      view = ''
      break
    case 'home':
      engine?.home()
      view = ''
      break
    case 'tags':
      tags = !tags
      view = ''
      break
    case 'hide':
      view = ''
      main.hidden = true
      $('show').hidden = false
      break
    case 'export': {
      const el = document.createElement('a')
      el.href = URL.createObjectURL(
        new Blob([JSON.stringify(g)], { type: 'application/json' }),
      )
      el.download = 'kovcheg-continent.json'
      el.click()
      setTimeout(() => URL.revokeObjectURL(el.href), 5000)
      break
    }
    case 'import':
      file.click()
      break
    case 'reset':
      if (confirm('Удалить все города этой кампании?')) return replace(start())
      break
    case 'classic':
      save()
      location.search = '?classic'
      return
    case 'lab':
      if (!backup) {
        save()
        backup = g
        g = structuredClone(g)
      }
      view = 'lab'
      break
    case 'dev':
      if (backup) {
        debug(g, arg)
        view = 'lab'
        if (floor > c.floors) {
          mode = 'city'
          floor = 0
        }
      }
      break
    case 'exit':
      if (backup) {
        g = backup
        backup = undefined
        syncCampaign(g, Date.now())
        speed = 1
        change('city')
      }
      break
    default:
      view = a
  }
  if (view && moving >= 0) moving = -1
  if (!view.startsWith('room:') && !view.startsWith('plan:')) selected = -1
  save()
  render(true)
  if (error) alert(error)
}
main.onclick = (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-a]')
  if (b) act(b.dataset.a!)
}
window.onkeydown = (e) => {
  if (e.key === 'Escape') act(view ? 'close' : 'city')
}
window.onresize = () => {
  engine?.resize()
  layout()
}
function tick() {
  if (document.hidden) return
  const before = g.month,
    won = g.won,
    job = g.cities[g.current].job,
    sec = Math.ceil((job?.left ?? 0) / 1000),
    log = g.log[0]
  syncCampaign(g, Date.now(), speed)
  if (
    g.month !== before ||
    g.log[0] !== log ||
    sec !== Math.ceil((g.cities[g.current].job?.left ?? 0) / 1000)
  ) {
    if (!won && g.won) info = 'Континент объединён · хроника'
    if (
      job &&
      !g.cities[g.current].job &&
      job.type === 'floor' &&
      !view &&
      mode === 'city'
    )
      change('floor', g.cities[g.current].floors)
    save()
    render()
  }
}
function leave() {
  syncCampaign(g, Date.now(), document.hidden ? 1 : speed)
  save()
}
window.onpagehide = leave
document.onvisibilitychange = () => {
  if (document.hidden) leave()
  else {
    syncCampaign(g, Date.now())
    save()
    render()
  }
}
window.onpageshow = (e) => {
  if (e.persisted) {
    syncCampaign(g, Date.now())
    render()
  }
}
setInterval(tick, 250)
if (!engine) {
  tags = false
  info = 'Для 3D нужен WebGL 2 · меню доступно'
}
render()
save()
