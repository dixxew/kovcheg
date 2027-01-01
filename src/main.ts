import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-700.css'
import '@fontsource/manrope/latin-700.css'
import './style.css'
import './hud.css'
import {
  hud,
  symbols,
  resourceHTML,
  resourceNames,
  hudIcons,
  warningHTML,
  alertsHTML,
  workersHTML,
  productionHTML,
  storageHTML,
  floorStrip,
  badge,
  icon,
} from './hud'
import {
  createIcons,
  Coins,
  LockKeyhole,
  Flame,
  Check,
  ChevronsUp,
  EyeOff,
  Eye,
  Settings,
  Scan,
  Pause,
  Play,
  CalendarPlus,
  Trees,
  Layers,
  BookOpen,
  X,
  Users,
  Zap,
  Heart,
  Rotate3d,
  Hammer,
  Building2,
  SlidersHorizontal,
  Tags,
  Droplets,
  Minus,
  Plus,
  MessagesSquare,
} from 'lucide'
import {
  advance,
  buyScience,
  rush,
  base,
  build,
  choices,
  date,
  decide,
  fresh,
  pending,
  places,
  projects,
  purpose,
  reason,
  rules,
  stage,
  stages,
  stats,
  sync,
} from './world'

import {
  floorOf,
  floorNames,
  floorForSector,
  toggleFloor,
  type Mode,
} from './cutaway'
import { restore } from './save'
import { createEngine } from './engine'
import {
  system,
  output,
  indexOfSite,
  kinds,
  names,
  terraceIds,
  floorSite,
} from './economy'
import './north.css'
import { profile, tree, treasury, builder, byService } from './city'
import { adopt } from './research'
import { manage, sectorHTML, economyHTML } from './management'
const $ = (id: string) => document.getElementById(id)!
const panel = document.querySelector('section')!,
  main = document.querySelector('main')!

const canvas = document.querySelector('canvas')!
const key = 'kovcheg.v1'
let w = fresh(),
  speed = 1,
  quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
let finished = -1,
  completedRoom = -1,
  summary = '',
  canSave = true,
  view = '',
  selected = 0
let mode: Mode = 'city',
  floor = 0,
  room = -1
const hidden = new Set<number>()
let labels = true,
  researchNode = 0,
  services = false,
  industry = 1
const icons = () =>
  createIcons({
    icons: {
      ...hudIcons,
      Coins,
      LockKeyhole,
      Flame,
      Check,
      ChevronsUp,
      EyeOff,
      Eye,
      Settings,
      Scan,
      Pause,
      Play,
      CalendarPlus,
      Trees,
      Layers,
      BookOpen,
      X,
      Users,
      Zap,
      Heart,
      Rotate3d,
      Hammer,
      Building2,
      SlidersHorizontal,
      Tags,
      Droplets,
      Minus,
      Plus,
      MessagesSquare,
    },
  })
function save() {
  if (canSave)
    try {
      localStorage.setItem(key, JSON.stringify(w))
    } catch {
      canSave = false
      alert('Не удалось сохранить мир. Сделайте экспорт в настройках.')
    }
}
function resume() {
  const before = w.day,
    n = w.log.length,
    p = w.people,
    f = w.stock
  sync(w, Date.now())
  const changes = [
    w.day - before + ' дн.',
    w.people !== p ? 'жители +' + (w.people - p) : '',
    w.stock !== f ? 'еда +' + fmt(w.stock - f) + ' т' : '',
    w.log.length !== n ? w.log.length - n + ' записей' : '',
  ].filter(Boolean)
  if (w.day !== before || w.log.length !== n)
    summary = 'За время отсутствия · ' + changes.join(' · ')
  save()
}
const fmt = (n: number) =>
  n.toLocaleString('ru-RU', { maximumFractionDigits: 1 })
try {
  const raw = localStorage.getItem(key)
  if (raw) {
    w = restore(raw)
    if (!document.hidden) resume()
  }
} catch {
  canSave = false
  alert(
    'Не удалось загрузить сохранение. Автосохранение отключено до импорта или сброса.',
  )
}

const engine = canvas.getContext('webgl2', {
  alpha: true,
  antialias: true,
  powerPreference: 'high-performance',
})
  ? createEngine(canvas, (hit) => {
      if (main.hidden) return
      if (!panel.hidden) return close()
      if (hit.land !== undefined) return site(hit.land + 9)
      if (hit.floor === undefined) return
      if (mode === 'city' || mode === 'valley') return change('cut')
      if (mode === 'cut') return inspect(hit.floor)
      if (hit.sector !== undefined)
        return showRoom((floor - 1) * 8 + hit.sector)
      roomList()
    })
  : null
function resize() {
  engine?.resize()
  layout()
}
function layout() {
  if (main.hidden) return engine?.bounds(8, 8)
  const mobile = innerWidth <= 980,
    short = mobile && innerHeight <= 520 && innerWidth > innerHeight
  const box = panel.getBoundingClientRect()
  const top = short
    ? 60
    : !panel.hidden
      ? innerHeight >= 640
        ? $('stats').getBoundingClientRect().bottom
        : 12
      : Math.max(
          $('stats').getBoundingClientRect().bottom,
          document.querySelector('header')!.getBoundingClientRect().bottom,
          $('layers').getBoundingClientRect().bottom,
          $('alerts').getBoundingClientRect().bottom,
        )
  const bottom = panel.hidden
    ? innerHeight - $('dock').getBoundingClientRect().top
    : mobile
      ? box.height + 16
      : 32
  engine?.bounds(
    top + 5,
    bottom + 5,
    0,
    !panel.hidden && !mobile ? box.width + 24 : 0,
  )
}
function change(next: Mode, n = 0) {
  mode = next
  floor = n
  room = -1
  close()
  engine?.home()
}
function inspect(n: number) {
  change('floor', n)
}
function manageFloors() {
  open(
    'manage',
    'Этажи',
    '<small>Выберите этаж для осмотра. Глаз скрывает ярус в разрезе.</small>' +
      [7, 6, 5, 4, 3, 2, 1]
        .map(
          (n) =>
            '<div class="layerRow">' +
            btn(
              'floor' + n,
              '<b>' +
                n +
                ' · ' +
                floorNames[n - 1] +
                '</b>' +
                floorStrip(w, n, false),
              'floorEntry',
            ) +
            '<button data-action="eye' +
            n +
            '" aria-label="' +
            (hidden.has(n) ? 'Показать' : 'Скрыть') +
            ' этаж ' +
            n +
            '" aria-pressed="' +
            !hidden.has(n) +
            '"><i data-lucide="' +
            (hidden.has(n) ? 'eye-off' : 'eye') +
            '"></i></button></div>',
        )
        .join('') +
      btn('apply', 'Открыть разрез', 'primary') +
      (hidden.size ? btn('all', 'Показать все этажи') : ''),
  )
  icons()
}
function titleFor(id: number) {
  const kind = kinds(w)[id]
  if (w.works?.id === id) return 'Стройка · ' + names[w.works.kind]
  const t = terraceIds.indexOf(id)
  if (t >= 0 && kind >= 0) return projects[kind][0]
  return names[kind] ?? 'Свободная терраса'
}
function roomList() {
  const { staff } = system(w)
  const types = kinds(w)
  open(
    'rooms',
    floor + ' этаж · ' + floorNames[floor - 1],
    '<small>Коснитесь комнаты на модели или выберите сектор здесь.</small>' +
      w.sectors
        .slice((floor - 1) * 8, floor * 8)
        .map((s, i) => {
          const id = (floor - 1) * 8 + i
          return btn(
            'sector' + id,
            badge(types[id]) +
              '<span>' +
              (i + 1) +
              ' · ' +
              titleFor(id) +
              (staff.jobs[id]
                ? '<small>На смене ' +
                  staff.assigned[id] +
                  ' / ' +
                  staff.jobs[id] +
                  '</small>'
                : '') +
              '</span>' +
              (s.kind >= 0 ? '<em>Ур. ' + s.level + '</em>' : ''),
            'line',
          )
        })
        .join('') +
      btn('back' + floorSite(floor), 'Проект этажа'),
  )
}
function showRoom(id: number, focus = true) {
  mode = 'floor'
  floor = floorForSector(id)
  room = id
  completedRoom = -1
  update()
  open('sector', titleFor(id), sectorHTML(w, id))
  if (focus) engine?.focusRoom(id, innerWidth <= 980)
}
function update() {
  document.body.dataset.mode = mode
  const inside = mode === 'cut' || mode === 'floor'
  $('camera').classList.toggle('active', mode !== 'city')
  $('manage').hidden = !inside
  $('cut').classList.toggle('active', inside)
  $('layers').hidden = !inside
  $('tags').hidden = mode !== 'floor' && mode !== 'valley'
  $('tags').classList.toggle('active', labels)
  $('tags').setAttribute('aria-pressed', String(labels))
  const types = kinds(w)
  const pins = $('pins')
  const html = !labels
    ? ''
    : mode === 'floor'
      ? Array.from({ length: 8 }, (_, i) => {
          const id = (floor - 1) * 8 + i
          const title = titleFor(id)
          const k = types[id],
            s = w.sectors[id]
          const busy =
            w.works?.id === id ||
            (w.job && w.job.site < 9 && indexOfSite(w.job.site) === id)
          return (
            '<button aria-label="' +
            title +
            '" data-action="sector' +
            id +
            '" class="mapLabel ' +
            (room === id ? 'chosen' : s.mode === 3 ? 'off' : '') +
            '">' +
            icon(
              busy
                ? 'hard-hat'
                : s.mode === 3
                  ? 'pause'
                  : (symbols[k] ?? 'plus'),
            ) +
            (s.kind >= 0 ? '<b>' + s.level + '</b>' : '') +
            '</button>'
          )
        }).join('')
      : mode === 'valley'
        ? places
            .map(
              (name, i) =>
                '<button class="mapLabel" aria-label="' +
                name +
                '" data-action="back' +
                (9 + i) +
                '">' +
                icon(
                  w.farms.includes(i)
                    ? 'check'
                    : w.job?.site === 9 + i
                      ? 'hard-hat'
                      : 'sprout',
                ) +
                '</button>',
            )
            .join('')
        : ''
  if (pins.dataset.key !== html) {
    pins.innerHTML = html
    pins.dataset.key = html
  }
  $('layers').innerHTML = inside
    ? Array.from({ length: 7 }, (_, i) =>
        btn(
          'floor' + (i + 1),
          String(i + 1),
          floor === i + 1 ? 'active' : hidden.has(i + 1) ? 'off' : '',
        ),
      ).join('') + btn('all', floor ? 'Разрез' : 'Все')
    : ''
  $('details').hidden = !floor
  $('details').innerHTML = floor
    ? '<div>' +
      btn('prev', '−') +
      '<b>' +
      floor +
      ' · ' +
      floorNames[floor - 1] +
      '</b>' +
      btn('rooms', 'Секторы', 'roomlist') +
      btn('next', '+') +
      '</div>'
    : ''
  const s = system(w)
  $('date').textContent = date(w.day)
    .replace(' день', '')
    .replace(' год', ' г.')
  $('stats').innerHTML = hud(w, s)
  $('builders').innerHTML =
    icon('hard-hat') + Number(!!(w.job || w.works)) + '/1'
  $('goal').hidden = mode !== 'city'
  $('goal').innerHTML = btn(
    'foodGoal',
    '<span>' +
      icon('sprout') +
      (s.food >= s.need ? 'Еды хватает' : 'Накормить город') +
      '</span><b>' +
      fmt(s.food) +
      '/' +
      fmt(s.need) +
      '</b><progress max="' +
      s.need +
      '" value="' +
      s.food +
      '"></progress>',
  )

  $('fast').textContent = speed + '×'
  $('pause').innerHTML = icon(w.paused ? 'play' : 'pause')
  $('pause').setAttribute('aria-label', w.paused ? 'Продолжить' : 'Пауза')
  $('staff').classList.toggle('short', s.staff.required > s.staff.available)
  $('residents').innerHTML = icon('users') + fmt(w.people)
  $('alerts').innerHTML = warningHTML(w, s)
  $('alerts').hidden = !$('alerts').innerHTML
  for (const [id, on] of Object.entries({
    pause: w.paused,

    fast: !w.paused && speed > 1,
    valley: mode === 'valley',
    city: mode === 'city',
    cut: inside,
  }))
    $(id).classList.toggle('active', on)
  const j = w.job,
    b = w.works,
    id = pending(w)
  const wait = (ms: number) =>
    Math.ceil(ms / 1000 / speed) + ' с' + (w.paused ? ' · пауза' : '')
  let a = '',
    label = '',
    noticeIcon = 'hammer'
  if (summary) {
    a = 'log'
    label = summary
    noticeIcon = 'book-open'
  } else if (j) {
    a = 'job'
    label = (j.site >= 9 ? 'Ферма' : projects[j.kind][0]) + ' · ' + wait(j.left)
  } else if (b) {
    a = 'sector' + b.id
    label = names[b.kind] + ' · ' + wait(b.left)
  } else if (completedRoom >= 0) {
    a = 'sector' + completedRoom
    label = 'Готово · ' + titleFor(completedRoom)
  } else if (finished >= 0) {
    a = 'back' + finished
    label = finished >= 9 ? 'Ферма открыта · +4 т' : 'Готово · Отзыв жителя'
  } else if (id >= 0) {
    a = 'choice'
    label = 'Предложение жителей'
    noticeIcon = 'messages-square'
  } else if (mode === 'city') {
    a = 'projects'
    label =
      w.slots.length === 0
        ? 'Свободная терраса'
        : w.slots.length < 3
          ? 'Новый проект'
          : 'Развитие города'
  } else if (mode === 'valley') {
    a = 'plots'
    label = 'Участки долины'
    noticeIcon = 'trees'
  } else if (mode === 'cut') {
    a = 'manage'
    label = 'Выбрать этаж'
    noticeIcon = 'layers'
  }
  $('notice').innerHTML = a
    ? btn(
        a,
        '<i data-lucide="' +
          noticeIcon +
          '"></i>' +
          label +
          '<i data-lucide="chevron-right"></i>',
        a === 'manage' || a === 'plots' ? 'secondary' : '',
      )
    : ''
  icons()
  engine?.sync(w, { mode, floor, hidden, selected: room }, quiet)
  layout()
}
function btn(action: string, title: string, cls = '') {
  return (
    '<button class="' +
    cls +
    '" data-action="' +
    action +
    '">' +
    title +
    '</button>'
  )
}
function options(site: number) {
  const kinds =
    site < 6 ? [site] : w.slots.length ? [0, 1, 2, 3, 4, 5] : [0, 1, 2]
  return kinds
    .map((k) =>
      btn(
        'confirm' + k,
        badge(k) +
          '<span>' +
          projects[k][0] +
          '<small>' +
          projects[k][1] +
          '</small></span>',
        'option',
      ),
    )
    .join('')
}

function close() {
  if (room >= 0 && mode === 'floor') engine?.home()
  view = ''
  panel.hidden = true
  room = -1
  update()
}
function open(name: string, title: string, content: string) {
  if (name !== 'sector' && room >= 0) {
    room = -1
    engine?.home()
    engine?.sync(w, { mode, floor, hidden, selected: -1 }, quiet)
  }
  view = name
  panel.dataset.view = name
  panel.hidden = false
  $('body').innerHTML = '<h2>' + title + '</h2>' + content
  panel.scrollTop = 0
  icons()
  layout()
}
function focus(i: number) {
  if (i >= 9) {
    change('valley')
    engine?.focusLand(i - 9)
  } else {
    inspect(floorOf(i))
    if (i >= 6) engine?.focusRoom(terraceIds[i - 6], true)
  }
}
function site(i: number) {
  finished = -1
  selected = i
  if (w.job?.site === i) {
    action('job')
    return
  }
  if (i >= 9) {
    const k = i - 9
    open(
      'land',
      places[k],
      '<p>' +
        stages[stage(w, k)] +
        (w.land[k] < 0
          ? ' · до 8 т еды в день'
          : ' · свободно ' + (w.day - w.land[k]) + ' дн.') +
        '</p>' +
        (k === 0 && w.flood === 1
          ? '<p>Русло открыто. ' +
            (w.day - w.land[0] >= 180
              ? 'В заводи кормятся цапли.'
              : 'Ждём возвращения птиц.') +
            '</p>'
          : '') +
        (pending(w) === 0 && !k
          ? btn('choice', 'Решить судьбу поймы', 'primary')
          : '') +
        (w.farms.includes(k)
          ? '<strong>Ферма · +4 еды</strong>'
          : w.job || w.works
            ? btn('crew', 'Бригада занята')
            : w.cash < rules.farmPrice
              ? btn(
                  'treasury',
                  'Не хватает монет · ' + (rules.farmPrice - w.cash),
                )
              : btn(
                  'farm' + k,
                  icon('sprout') +
                    ' Ферма +4 · ' +
                    icon('coins') +
                    rules.farmPrice,
                  'primary',
                )) +
        btn('zoom', 'Приблизить'),
    )
    return
  }
  if (i >= 6 + w.slots.length && i !== 6 + w.slots.length) {
    open(
      'projects',
      'Терраса пока закрыта',
      btn('projects', 'К доступной террасе', 'primary'),
    )
    return
  }
  if (i >= 6 + w.slots.length) {
    open(
      'projects',
      'Свободная терраса',
      '<small>Выберите проект · 48 секунд на скорости 1×</small>' + options(i),
    )
    return
  }
  const k = i < 6 ? i : w.slots[i - 6]
  const why = reason(w, i, k)
  const farmId = i >= 6 && k === 1 ? terraceIds[i - 6] : -1
  const farm =
    farmId >= 0
      ? output(w.sectors[farmId], farmId, system(w).staff.efficiency[farmId])
      : null
  open(
    'site',
    i < 6 ? base[i] : projects[k][0],
    '<p>' +
      (i < 6
        ? purpose[i] +
          ' · ' +
          (w.upgrades.includes(i) ? 'модернизировано' : 'работает')
        : farm
          ? 'Урожай ' +
            fmt(farm.food) +
            ' т/д · расход ' +
            fmt(farm.load) +
            ' МВт и ' +
            fmt(farm.thirst) +
            ' м³/д'
          : projects[k][1]) +
      '</p>' +
      (i >= 6 || w.upgrades.includes(i)
        ? '<p>' + projects[k][2] + '</p>'
        : '') +
      (farm
        ? btn(
            'sector' + farmId,
            icon('sprout') +
              'Управлять фермой · Ур. ' +
              w.sectors[farmId].level,
            'primary',
          )
        : '') +
      btn('zoom', 'Приблизить') +
      (i < 6
        ? why
          ? '<p>' + why + '</p>'
          : options(i)
        : btn('log', 'Открыть хронику')),
  )
}
function historyList(root?: number) {
  const list = w.log
    .map((e, i) => ({ e, i }))
    .filter(({ e }) => root === undefined || e.root === root)
  open(
    'log',
    root === undefined ? 'Хроника' : 'Цепочка событий',
    (summary ? '<p>' + summary + '</p>' : '') +
      (root === undefined ? '' : btn('log', '← Вся хроника')) +
      list
        .reverse()
        .map(
          ({ e, i }) =>
            '<p><strong>' +
            date(e.day) +
            '</strong><br><span id="entry' +
            i +
            '"></span></p>' +
            btn(
              e.sector === undefined ? 'goto' + e.site : 'sector' + e.sector,
              'К месту события ↗',
            ) +
            (root === undefined &&
            w.log.some((v, j) => j !== i && v.root === e.root)
              ? btn('chain' + e.root, 'Проследить цепочку')
              : ''),
        )
        .join(''),
  )
  for (const { e, i } of list) $('entry' + i).textContent = e.text
  summary = ''
}
function action(a: string): void {
  const s = stats(w),
    j = w.job,
    id = pending(w)

  if (a.startsWith('chart')) {
    const i = Number(a.slice(5))
    return open(a, resourceNames[i], resourceHTML(w, i))
  }
  if (a === 'foodGoal')
    return open(
      a,
      'Местная еда',
      '<strong>' +
        fmt(s.food) +
        ' / ' +
        fmt(s.need) +
        ' т в день</strong><small>' +
        (s.food < s.need
          ? 'Ввозим ' + fmt(s.need - s.food) + ' т в день'
          : 'Город обходится без ввоза еды') +
        '</small>' +
        btn('projects', icon('hammer') + ' Проекты города') +
        btn('outdoors', icon('trees') + ' Фермы в долине') +
        btn('produce1', icon('sprout') + ' Теплицы') +
        btn('node2', icon('flask-conical') + ' Северные сорта'),
    )
  if (a === 'outdoors') return change('valley')
  if (a === 'crew') return open(a, 'Строители', builder(w, speed))
  if (a === 'treasury') return open(a, 'Казна', treasury(w))
  if (a === 'rush' || a === 'buyScience' || a.startsWith('farm')) {
    sync(w, Date.now(), speed)
    if (a === 'buyScience') buyScience(w)
    else if (a === 'rush') {
      const site = w.job?.site,
        sector = w.works?.id
      if (rush(w)) {
        finished = site ?? -1
        completedRoom = sector ?? -1
      }
    } else build(w, 9 + Number(a.slice(4)), 1)
    save()
    update()
    return action(a === 'buyScience' ? 'treasury' : 'crew')
  }
  if (a === 'servicesView' || a === 'floorsView')
    services = a === 'servicesView'
  if (['staff', 'servicesView', 'floorsView'].includes(a))
    return open('staff', 'Смены', workersHTML(w, services ? byService(w) : ''))
  if (a === 'report') return open('report', 'Городские правила', economyHTML(w))
  if (a === 'alerts') return open('alerts', 'Состояние города', alertsHTML(w))
  if (a === 'storage') return open('storage', 'Склад', storageHTML(w))
  if (a === 'production' || a.startsWith('produce')) {
    if (a !== 'production') industry = Number(a.slice(7))
    return open('production', 'Производство', productionHTML(w, industry))
  }
  if (a.startsWith('node')) researchNode = Number(a.slice(4))
  if (a === 'research' || a.startsWith('node'))
    return open('research', 'Исследования', tree(w, researchNode))
  if (a.startsWith('adopt')) {
    sync(w, Date.now(), speed)
    adopt(w, Number(a.slice(5)))
    save()
    update()
    refresh()
    return
  }
  if (a.startsWith('sector')) return showRoom(+a.slice(6))
  if (a.startsWith('econ-')) {
    sync(w, Date.now(), speed)
    const id = manage(w, a)
    save()
    update()
    if (id < 0) return view === 'report' ? refresh() : action('economy')
    return showRoom(id, false)
  }
  if (a.startsWith('land')) {
    focus(9 + Number(a.slice(4)))
    return
  }
  if (a === 'plots')
    return open(
      'plots',
      'Земля долины',
      places
        .map((v, i) => btn('back' + (9 + i), v + ' · ' + stages[stage(w, i)]))
        .join(''),
    )
  if (a === 'rooms') return roomList()
  if (a.startsWith('floor')) return inspect(+a.slice(5))
  if (a.startsWith('eye')) {
    const n = +a.slice(3)
    if (!toggleFloor(hidden, n)) {
      $('body').querySelector('small')!.textContent =
        'Оставьте видимым хотя бы один этаж.'
      return
    }
    const y = panel.scrollTop
    mode = 'cut'
    floor = 0
    room = -1
    update()
    manageFloors()
    panel.scrollTop = y
    return
  }
  if (a === 'prev' || a === 'next')
    return inspect(((floor + (a === 'next' ? 0 : 5)) % 7) + 1)
  if (a === 'apply') return change('cut')
  if (a === 'manage') return manageFloors()
  if (a === 'all') {
    if (!floor || view === 'manage') hidden.clear()
    return change('cut')
  }
  if (a === 'tags') {
    labels = !labels
    update()
    return
  }
  if (a === 'turn') {
    engine?.turn()
    return
  }
  if (a.startsWith('chain')) return historyList(+a.slice(5))
  if (a.startsWith('goto')) return focus(+a.slice(4))
  if (a.startsWith('confirm')) {
    const k = +a.slice(7),
      why = reason(w, selected, k)
    open(
      'confirm',
      projects[k][0],
      '<p>' +
        projects[k][1] +
        '</p>' +
        (why
          ? '<p>' + why + '</p>'
          : btn(
              'build' + k,
              (selected < 6 ? 'Модернизировать' : 'Начать стройку') + ' · 48 с',
              'primary',
            )) +
        btn('back', 'Назад'),
    )
    return
  }
  if (a.startsWith('build')) {
    sync(w, Date.now(), speed)
    build(w, selected, +a.slice(5))
    save()
    focus(selected)
    return
  }
  if (a.startsWith('pick')) {
    sync(w, Date.now(), speed)
    decide(w, +a[4], +a[5])
    save()

    close()
    return
  }
  switch (a) {
    case 'back':
      site(selected)
      break
    case 'zoom':
      focus(selected)
      break
    case 'choice':
      if (id >= 0)
        open(
          a,
          choices[id][0],
          (id === 0
            ? '<p>Спрос на привозную еду снизился до ' +
              fmt(s.imports) +
              ' т/день. В заводь могут вернуться цапли, на сухой земле вырастут сосны.</p>'
            : '') +
            btn('pick' + id + 1, choices[id][1], 'primary') +
            btn('pick' + id + 2, choices[id][2]),
        )
      break
    case 'job':
      if (j) {
        selected = j.site
        if (j.site >= 9) return action('crew')
        open(
          a,
          projects[j.kind][0],
          '<p>' +
            projects[j.kind][1] +
            '</p><p>Бригада на месте. Осталось ' +
            Math.ceil(j.left / 1000) +
            ' с на скорости 1×.</p>' +
            btn('speed', 'Ускорить до 20×', 'primary') +
            btn('zoom', 'К стройке'),
        )
      }
      break
    case 'speed':
      sync(w, Date.now(), speed)
      speed = rules.fast
      w.paused = false
      save()
      close()
      break
    case 'sections':
      open(
        a,
        'Разрез',
        base
          .concat(w.slots.map((k) => projects[k][0]))
          .map((v, i) => btn('back' + i, v))
          .join(''),
      )
      break
    case 'projects':
      if (w.slots.length < 3) site(6 + w.slots.length)
      else action('sections')
      break

    case 'economy':
      return open('economy', 'Ковчег', profile(w))
    case 'log':
      historyList()
      break
    case 'campaign':
      location.search = ''
      return
    case 'settings':
      open(
        a,
        'Настройки',
        '<p>Ведите пальцем, чтобы вращать город и менять наклон. Сведите или разведите два пальца для масштаба, сдвиньте оба для переноса. На компьютере используйте колесо и Shift с перетаскиванием.</p><p>1 день здесь длится 4 минуты. За сутки пройдёт год. Вдали от города время идёт на 1× до семи суток. Пауза сохраняется.</p>' +
          btn('motion', 'Меньше движения · ' + (quiet ? 'да' : 'нет')) +
          btn('campaign', 'Кампания · Континент') +
          btn('export', 'Экспорт JSON') +
          btn('import', 'Импорт JSON') +
          btn('reset', 'Сбросить город'),
      )
      break
    case 'motion':
      quiet = !quiet
      update()
      action('settings')
      break
    case 'export': {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(w)], { type: 'application/json' }),
      )
      link.download = 'kovcheg.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      break
    }
    case 'import':
      $('file').click()
      break
    case 'reset':
      if (confirm('Удалить этот город и начать заново?')) replace(fresh())
      break
    default:
      if (a.startsWith('back')) site(+a.slice(4))
  }
}
function replace(next: typeof w) {
  finished = -1
  completedRoom = -1
  hidden.clear()
  w = next
  canSave = true
  summary = ''
  speed = 1
  resume()
  change('city')
}
const file = $('file') as HTMLInputElement
file.onchange = async () => {
  const f = file.files?.[0]
  if (!f) return
  try {
    if (f.size > 2000000) throw Error()
    const next = restore(await f.text())
    if (confirm('Заменить город из файла?')) replace(next)
  } catch {
    alert('Файл не подходит. Текущий город сохранён.')
  }
  file.value = ''
}

main.onclick = (e) => {
  const b = (e.target as Element).closest('button')
  if (!b) return
  const id = b.id
  if (id === 'camera') {
    $('tools').classList.toggle('expanded')
    b.setAttribute(
      'aria-expanded',
      String($('tools').classList.contains('expanded')),
    )
    return
  }
  if (!['plus', 'minus', 'turn'].includes(id)) {
    $('tools').classList.remove('expanded')
    $('camera').setAttribute('aria-expanded', 'false')
  }
  if (b.dataset.action) return action(b.dataset.action)
  if (['pause', 'fast', 'skip', 'day'].includes(id)) {
    const previous = w.job,
      work = w.works
    sync(w, Date.now(), speed)
    if (id === 'skip' || id === 'day') {
      finished = -1
      completedRoom = -1
      advance(w, rules.day * (id === 'day' ? 1 : 30))
    } else {
      if (id === 'pause') w.paused = !w.paused
      else {
        w.paused = false
        speed = speed === 1 ? 5 : speed === 5 ? rules.fast : 1
      }
    }
    if (previous && !w.job) finished = previous.site
    if (work && !w.works) completedRoom = work.id
    save()
    update()
    return
  }
  if (id === 'cut' || id === 'city' || id === 'valley') return change(id)
  if (id === 'hide') {
    main.hidden = true
    $('show').hidden = false
    engine?.bounds(8, 8)
    return
  }
  if (id === 'close') return close()
  if (id === 'home') return engine?.home()
  if (id === 'plus' || id === 'minus')
    return engine?.magnify(id === 'plus' ? 1.3 : 1 / 1.3)
  action(id)
}
$('show').onclick = () => {
  main.hidden = false
  $('show').hidden = true
  layout()
}
window.onresize = resize
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (!panel.hidden) close()
    else if (main.hidden) $('show').click()
    else if (floor) change('cut')
    else change('city')
  }
}
function leave() {
  sync(w, Date.now(), speed)
  speed = 1
  save()
}
document.onvisibilitychange = () => {
  if (document.hidden) leave()
  else {
    resume()
    close()
  }
}
window.onpagehide = leave
function refresh() {
  const scroll = panel.scrollTop
  const opened = Array.from(panel.querySelectorAll('details'), (d) => d.open)
  if (
    view.startsWith('chart') ||
    [
      'economy',
      'report',
      'foodGoal',
      'treasury',
      'crew',
      'production',
      'staff',
      'storage',
      'alerts',
    ].includes(view)
  )
    action(view)
  else if (view === 'research') action('research')
  else if (view === 'sector') showRoom(room, false)
  else if (view === 'job') {
    if (w.job) action('job')
    else site(selected)
  } else return
  panel.querySelectorAll('details').forEach((d, i) => {
    if (i < opened.length) d.open = opened[i]
  })
  panel.scrollTop = scroll
}
setInterval(() => {
  if (document.hidden || w.paused) return
  const job = w.job,
    work = w.works,
    day = w.day,
    n = w.log.length,
    seconds = Math.ceil((job?.left ?? work?.left ?? 0) / 1000)
  sync(w, Date.now(), speed)
  if (job && !w.job) finished = job.site
  if (work && !w.works) completedRoom = work.id
  if (
    day !== w.day ||
    w.log.length !== n ||
    seconds !== Math.ceil((w.job?.left ?? w.works?.left ?? 0) / 1000)
  ) {
    save()
    update()
    refresh()
  }
}, 200)
update()
resize()
if (!engine)
  open(
    'webgl',
    'Нужен WebGL 2',
    '<p>Для объёмной модели откройте игру в браузере с аппаратным ускорением. Управление городом доступно через «Выпуск» и профиль города.</p>',
  )
