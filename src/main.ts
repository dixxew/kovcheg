import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/cyrillic-700.css'
import '@fontsource/manrope/latin-700.css'
import './style.css'
import {
  createIcons,
  MountainSnow,
  EyeOff,
  Eye,
  Settings,
  Scan,
  Pause,
  FastForward,
  CalendarPlus,
  Trees,
  Layers,
  BookOpen,
  X,
  Users,
  Zap,
  Wheat,
  Heart,
  Hammer,
} from 'lucide'
import {
  advance,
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
import { restore } from './save'
import { animate, landscape, sites } from './scene'
const $ = (id: string) => document.getElementById(id)!
const panel = document.querySelector('section')!,
  main = document.querySelector('main')!
const canvas = document.querySelector('canvas')!,
  c = canvas.getContext('2d')!
const cache = document.createElement('canvas'),
  ctx = cache.getContext('2d')!
const key = 'kovcheg.v1'
let w = fresh(),
  speed = 1,
  cut = false,
  quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
let finished = -1,
  summary = '',
  canSave = true,
  view = '',
  selected = 0,
  zoom = 1,
  cx = 0,
  cy = 0,
  scale = 1,
  ox = 0,
  oy = 0,
  dirty = true,
  lastFrame = -1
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
const icons = () =>
  createIcons({
    icons: {
      MountainSnow,
      EyeOff,
      Eye,
      Settings,
      Scan,
      Pause,
      FastForward,
      CalendarPlus,
      Trees,
      Layers,
      BookOpen,
      X,
      Users,
      Zap,
      Wheat,
      Heart,
      Hammer,
    },
  })
function camera() {
  const wide = innerWidth >= 850
  scale = Math.min(innerHeight / (wide ? 680 : 895), innerWidth / 420) * zoom
  ox = innerWidth / 2 - cx * scale
  oy = innerHeight * (wide ? 0.59 : 0.61) - cy * scale
  dirty = true
  pins()
}
function resize() {
  const d = Math.min(devicePixelRatio, 2)
  canvas.width = innerWidth * d
  canvas.height = innerHeight * d
  cache.width = Math.min(
    6600,
    Math.max(2600, Math.ceil((innerWidth / innerHeight) * 1900 + 1600)),
  )
  cache.height = 3000
  camera()
  paint()
}
function paint() {
  ctx.setTransform(2, 0, 0, 2, cache.width / 2, 1700)
  landscape(ctx, w, cut)
  dirty = true
}
function draw(time: number) {
  requestAnimationFrame(draw)
  if (
    document.hidden ||
    (!dirty && (quiet || w.paused || time - lastFrame < 40))
  )
    return
  lastFrame = time
  dirty = false
  const d = canvas.width / innerWidth
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.setTransform(d * scale, 0, 0, d * scale, d * ox, d * oy)
  c.drawImage(cache, -cache.width / 4, -850, cache.width / 2, 1500)
  animate(c, w, quiet ? 1 : w.paused ? frozen : time / 1000, cut)
}
let frozen = 0
function pins() {
  let html = ''
  function pin(i: number, title: string, gold = false) {
    const [x, y] = sites[i],
      px = ox + x * scale,
      py = oy + (y - 25) * scale
    if (px < 0 || px > innerWidth || py < 0 || py > innerHeight - 130) return
    html +=
      '<button class="pin ' +
      (gold ? 'gold' : '') +
      '" data-site="' +
      i +
      '" style="left:' +
      Math.max(100, Math.min(innerWidth - 100, px)) +
      'px;top:' +
      py +
      'px">' +
      (gold ? '<i data-lucide="hammer"></i>' : '') +
      title +
      '</button>'
  }
  if (
    !cut &&
    !w.job &&
    !w.slots.length &&
    zoom === 1 &&
    cx === 0 &&
    cy === 0 &&
    innerHeight >= 700
  )
    pin(w.slots.length + 6, 'Свободная терраса', true)

  $('pins').innerHTML = html
  icons()
}
function update() {
  const s = stats(w)
  $('date').textContent = date(w.day)
  $('stats').innerHTML = [
    ['users', fmt(w.people), 'Жители'],
    ['zap', fmt(s.power - s.load) + ' МВт', 'Запас мощности'],
    [
      'wheat',
      w.stock >= 10000 ? fmt(w.stock / 1000) + ' кт' : fmt(w.stock) + ' т',
      'Запас еды',
    ],
    ['heart', s.happy + '%', 'Благополучие'],
  ]
    .map(
      ([icon, n, title]) =>
        '<button aria-label="' +
        title +
        ' ' +
        n +
        '" data-action="balance"><i data-lucide="' +
        icon +
        '"></i>' +
        n +
        '</button>',
    )
    .join('')
  for (const [id, on] of Object.entries({
    pause: w.paused,
    normal: !w.paused && speed === 1,
    fast: !w.paused && speed > 1,
    valley: !cut,
    cut,
  }))
    $(id).classList.toggle('active', on)
  const id = pending(w),
    j = w.job
  const action = summary
    ? 'log'
    : j
      ? 'job'
      : finished >= 0
        ? 'back' + finished
        : id >= 0
          ? 'choice'
          : cut
            ? 'sections'
            : w.slots.length || innerHeight < 700 || zoom !== 1 || cx || cy
              ? 'projects'
              : ''
  $('notice').innerHTML = action
    ? btn(
        action,
        summary ||
          (j
            ? projects[j.kind][0] +
              ' · ' +
              Math.ceil(j.left / 1000 / speed) +
              ' с' +
              (w.paused ? ' · пауза' : '')
            : finished >= 0
              ? 'Готово · Отзыв жителя →'
              : id >= 0
                ? 'Предложение жителей →'
                : cut
                  ? 'Секции города →'
                  : w.slots.length === 3
                    ? 'Модернизация →'
                    : 'Новый проект →'),
        id >= 0 && !j && !summary ? 'primary' : '',
      )
    : ''
  pins()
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
        projects[k][0] + '<small>' + projects[k][1] + '</small>',
        'option',
      ),
    )
    .join('')
}
function close() {
  view = ''
  panel.hidden = true
  update()
}
function open(name: string, title: string, content: string) {
  view = name
  panel.hidden = false
  $('body').innerHTML = '<h2>' + title + '</h2>' + content
  panel.scrollTop = 0
}
function focus(i: number) {
  selected = i
  zoom = i >= 9 ? 1.9 : 1.55
  cx = sites[i][0]
  cy =
    sites[i][1] +
    (innerHeight * 0.16) /
      (Math.min(
        innerHeight / (innerWidth >= 850 ? 680 : 895),
        innerWidth / 420,
      ) *
        zoom)
  camera()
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
        btn('zoom', 'Приблизить'),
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
  open(
    'site',
    i < 6 ? base[i] : projects[k][0],
    '<p>' +
      (i < 6
        ? purpose[i] +
          ' · ' +
          (w.upgrades.includes(i) ? 'модернизировано' : 'работает')
        : projects[k][1]) +
      '</p>' +
      (i >= 6 || w.upgrades.includes(i)
        ? '<p>' + projects[k][2] + '</p>'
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
            btn('goto' + e.site, 'К месту события ↗') +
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
function action(a: string) {
  const s = stats(w),
    j = w.job,
    id = pending(w)
  if (a.startsWith('chain')) return historyList(+a.slice(5))
  if (a.startsWith('goto')) {
    const i = +a.slice(4)
    cut = i < 6
    paint()
    focus(i)
    close()
    return
  }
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
    resetCamera()
    close()
    paint()
    return
  }
  if (a.startsWith('pick')) {
    sync(w, Date.now(), speed)
    decide(w, +a[4], +a[5])
    save()
    paint()
    close()
    return
  }
  switch (a) {
    case 'back':
      site(selected)
      break
    case 'zoom':
      focus(selected)
      close()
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
        open(
          a,
          projects[j.kind][0],
          '<p>' +
            projects[j.kind][1] +
            '</p><p>Бригада на месте. Осталось ' +
            Math.ceil(j.left / 1000) +
            ' с на скорости 1×.</p>' +
            btn('speed', 'Ускорить до 1200×', 'primary') +
            btn('zoom', 'К стройке'),
        )
      }
      break
    case 'speed':
      $('fast').click()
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
    case 'balance':
      open(
        a,
        'Жизнь города',
        `<p>Жители · ${fmt(w.people)} из ${fmt(s.capacity)} мест. ${w.people === s.capacity ? 'Жильё заполнено.' : s.load > s.power || s.imports >= 24 ? 'Заселение приостановлено.' : 'Приезжает 10 человек в день.'}</p>
 <p>Энергия · ${s.power} МВт генерации, ${fmt(s.load)} МВт спроса. ${s.load > s.power ? 'Экономия света. Добавьте ветряки или утеплите здания.' : 'Резерв ' + fmt(s.power - s.load) + ' МВт.'}</p>
 <p>Запас · ${fmt(w.stock)} т (+${fmt(Math.max(0, s.food - s.need))} т/день). За день город производит ${s.food} т и расходует ${fmt(s.need)} т. Поставки покрывают разницу · ${fmt(s.imports)} т/день.</p>
 <p>Благополучие · ${s.happy}%. База 72%, растёт от зелени, свободного жилья и транспорта. Экономия света снижает его на 10 пунктов.</p>
 <strong>Под поставки занято ${s.fields} из 3 полей</strong>` +
          places
            .map((v, i) =>
              btn('back' + (9 + i), v + ' · ' + stages[stage(w, i)]),
            )
            .join(''),
      )
      break
    case 'log':
      historyList()
      break
    case 'settings':
      open(
        a,
        'Настройки',
        '<p>1 день здесь длится 4 минуты. За сутки пройдёт год. Вдали от города время идёт на 1× до семи суток. Пауза сохраняется.</p>' +
          btn('motion', 'Меньше движения · ' + (quiet ? 'да' : 'нет')) +
          btn('export', 'Экспорт JSON') +
          btn('import', 'Импорт JSON') +
          btn('reset', 'Сбросить город'),
      )
      break
    case 'motion':
      quiet = !quiet
      dirty = true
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
  w = next
  canSave = true
  summary = ''
  speed = 1
  resume()
  cut = false
  resetCamera()
  paint()
  close()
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
function resetCamera() {
  zoom = 1
  cx = cy = 0
  camera()
}
main.onclick = (e) => {
  const b = (e.target as Element).closest('button')
  if (!b) return
  if (b.dataset.action) return action(b.dataset.action)
  if (b.dataset.site) return site(+b.dataset.site)
  const id = b.id
  if (['pause', 'normal', 'fast', 'skip'].includes(id)) {
    sync(w, Date.now(), speed)
    if (id === 'skip') {
      finished = w.job?.site ?? -1
      advance(w, rules.day * 30)
    } else {
      w.paused = id === 'pause'
      frozen = performance.now() / 1000
      speed = id === 'fast' ? rules.fast : 1
    }
    save()
    paint()
    update()
    return
  }
  if (id === 'cut' || id === 'valley') {
    finished = -1
    cut = id === 'cut'
    resetCamera()
    paint()
    close()
    return
  }
  if (id === 'hide') {
    main.hidden = true
    $('show').hidden = false
    return
  }
  if (id === 'close') return close()
  if (id === 'home') {
    resetCamera()
    update()
    return
  }
  if (id === 'plus' || id === 'minus')
    return magnify(
      zoom * (id === 'plus' ? 1.35 : 1 / 1.35),
      innerWidth / 2,
      innerHeight / 2,
    )
  action(id)
}
$('show').onclick = () => {
  main.hidden = false
  $('show').hidden = true
}
function clamp() {
  cx = Math.max(-260, Math.min(260, cx))
  cy = Math.max(-260, Math.min(210, cy))
  camera()
}
function magnify(z: number, x: number, y: number) {
  const prior = zoom
  zoom = Math.min(3, Math.max(1, z))
  if (zoom === 1) {
    resetCamera()
    update()
    return
  }
  cx += ((x - innerWidth / 2) / scale) * (1 - prior / zoom)
  cy +=
    ((y - innerHeight * (innerWidth >= 850 ? 0.59 : 0.61)) / scale) *
    (1 - prior / zoom)
  clamp()
  update()
}
canvas.onwheel = (e) =>
  magnify(zoom * Math.exp(-e.deltaY * 0.001), e.clientX, e.clientY)
const touches = new Map<number, PointerEvent>()
let moved = false
function distance() {
  const [a, b] = [...touches.values()]
  return b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, e)
  moved = touches.size > 1
}
canvas.onpointermove = (e) => {
  const prev = touches.get(e.pointerId)
  if (!prev) return
  const dx = e.clientX - prev.clientX,
    dy = e.clientY - prev.clientY
  if (!moved && Math.hypot(dx, dy) < 6) return
  moved = true
  const d = distance()
  touches.set(e.pointerId, e)
  if (d) return magnify((zoom * distance()) / d, e.clientX, e.clientY)
  cx -= dx / scale
  cy -= dy / scale
  clamp()
}
canvas.onpointercancel = (e) => {
  touches.delete(e.pointerId)
}
canvas.onpointerup = (e) => {
  touches.delete(e.pointerId)
  if (moved) {
    update()
    return
  }
  if (main.hidden) return
  if (!panel.hidden) return close()
  const x = (e.clientX - ox) / scale,
    y = (e.clientY - oy) / scale
  const i = sites.findIndex(
    ([a, b, l], i) =>
      Math.abs(x - a) <= l / 2 + 3 && Math.abs(y - b) < (i < 9 ? 21 : 34),
  )
  if (i < 0 || (i < 9 && i > 6 + w.slots.length)) return
  if (i < 6 && !cut) {
    $('cut').click()
    return
  }
  site(i)
}
window.onresize = resize
function leave() {
  sync(w, Date.now(), document.hidden ? 1 : speed)
  speed = 1
  save()
}
document.onvisibilitychange = () => {
  if (document.hidden) leave()
  else {
    resume()
    paint()
    close()
  }
}
window.onpagehide = leave
setInterval(() => {
  if (document.hidden || w.paused) return
  const job = w.job,
    day = w.day,
    n = w.log.length,
    sec = Math.ceil((w.job?.left ?? 0) / 1000)
  sync(w, Date.now(), speed)
  if (job && !w.job) finished = job.site
  if (day !== w.day || w.log.length !== n) {
    save()
    if (Math.floor(day / 15) !== Math.floor(w.day / 15) || w.log.length !== n)
      paint()
    update()
    if (view === 'job' && !w.job) site(selected)
    else if (view === 'balance') {
      const y = panel.scrollTop
      action('balance')
      panel.scrollTop = y
    }
  } else if (sec !== Math.ceil((w.job?.left ?? 0) / 1000)) {
    dirty = true
    update()
    if (view === 'job') action('job')
  }
}, 200)
resize()
update()
requestAnimationFrame(draw)
