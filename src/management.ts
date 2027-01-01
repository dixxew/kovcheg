import './management.css'
import { badge, icon } from './hud'
import {
  cancelWorks,
  redistribute,
  commission,
  places,
  projects,
  setMode,
  setPolicy,
  stage,
  stages,
  stats,
  type World,
} from './world'
import {
  balance,
  policies,
  floorSite,
  names,
  output,
  project,
  round,
  sectorLabel,
  system,
  terraceIds,
  type Sector,
} from './economy'

const format = (n: number) => round(n).toLocaleString('ru-RU')
const signed = (n: number) => (n > 0 ? '+' : '') + format(n)
const button = (action: string, title: string, cls = '') =>
  `<button class="${cls}" data-action="${action}">${title}</button>`
const hint = (text: string) => '<small>' + text + '</small>'
const wrap = (body: string) => '<div class="economy">' + body + '</div>'
const meter = (title: string, value: string, warn = false) =>
  `<div class="metric"><span>${title}</span><b class="${warn ? 'deficit' : ''}">${value}</b></div>`
const descriptions = [
  'Общественный сад для прогулок. Больше зелени требует больше воды.',
  'Гидропоника сокращает поставки и освобождает землю в долине.',
  'Свободные квартиры принимают новых жителей. От режима зависит комфорт, число мест неизменно.',
  'Генерация поддерживает город, в том числе насосы, свет и мастерские.',
  'Выпускает материалы для стройки. При нехватке энергии выпуск падает вдвое.',
  'Доставляет еду. Если поездов не хватает, столовые расходуют резерв.',
  'Врачи принимают жителей. Очереди снижают благополучие.',
  'Обучение жителей ускоряет исследования и повышает благополучие.',
  'Горячие обеды для соседей. Общая кухня повышает благополучие.',
  'Возвращает воду в оборот. Пока очистка не справляется, заселение приостановлено.',
  'Исследования нужны для третьего уровня секторов. Отдача зависит от школ и электричества.',
  'Вмещает стройматериалы. Излишки сохраняются, но до освобождения места выпуск останавливается.',
]
function summary(sector: Sector, id: number, efficiency = 1) {
  const v = output(sector, id, efficiency)
  const benefits = [
    format(v.happiness) + ' п. комфорта',
    format(v.food) + ' ' + icon('sprout'),
    format(v.capacity) + ' мест, ' + format(v.happiness) + ' п. комфорта',
    format(v.power) + ' МВт',
    format(v.materials) + ' мат./день',
    format(v.trains) + ' т грузов/день',
    format(v.health) + ' пациентов',
    format(v.school) + ' учеников',
    format(v.meals) + ' обедов',
    format(v.water) + ' м³/день',
    format(v.research) + ' иссл./день',
    format(v.storage) + ' мест на складе',
  ]
  return benefits[sector.kind]
}
function resources(w: World) {
  return `<div class="funds"><span>Материалы <b>${format(w.materials)}</b></span><span>Исследования <b>${format(w.science)}</b></span></div>`
}
function jobHTML(w: World, id = -1) {
  const j = w.works
  if (!j)
    return w.job
      ? button(
          'back' + w.job.site,
          'Бригада занята · ' +
            (w.job.site >= 9 ? 'Ферма' : projects[w.job.kind][0]) +
            ' →',
        )
      : ''
  const title = names[j.kind] + ' · ' + Math.ceil(j.left / 1000) + ' с на 1×'
  if (id !== j.id) return button('sector' + j.id, 'Бригада · ' + title + ' →')
  return (
    `<p>Идут работы · ${title}</p><progress value="${j.duration - j.left}" max="${j.duration}"></progress>` +
    hint(
      'До открытия действует прежний режим. При отмене все затраты вернутся.',
    ) +
    button('econ-cancel-' + j.id, 'Отменить работы')
  )
}
function forecast(w: World, id: number, kind: number) {
  const p = project(w, id, kind)
  const current = system(w)
  const proposed = {
    ...w,
    practice: w.practice.map((n, i) => (i === id && !p.upgrade ? 0 : n)),
    sectors: w.sectors.map((s, i) => (i === id ? p.target : s)),
  }
  redistribute(proposed, current.staff.assigned)
  const next = system(proposed)
  const changes = [
    [next.power - next.load - current.power + current.load, icon('zap')],
    [
      next.water - next.thirst - current.water + current.thirst,
      icon('droplets'),
    ],
    [next.happy - current.happy, 'п. благополучия'],
    [next.staff.required - current.staff.required, icon('users-round')],
    [next.production - current.production, 'мат./день'],
    [next.research - current.research, 'иссл./день'],
    [next.imports - current.imports, icon('truck')],
    [
      Math.min(3, Math.ceil(next.imports / balance.field)) -
        Math.min(3, Math.ceil(current.imports / balance.field)),
      'полей под ввоз',
    ],
  ] as const
  const impact = changes
    .filter(([n]) => round(n) !== 0)
    .map(([v, u]) => signed(v) + ' ' + u)
  const price =
    (p.price ? p.price + ' монет · ' : '') +
    p.cost +
    ' мат.' +
    (p.science ? ' и ' + p.science + ' иссл.' : '') +
    ' · ' +
    p.duration / 1000 +
    ' с'
  return (
    '<details class="estimate"' +
    (p.upgrade ? ' open' : '') +
    '><summary>' +
    badge(kind) +
    (p.upgrade ? 'Повысить до ' + p.target.level + ' уровня' : names[kind]) +
    hint(price) +
    '</summary>' +
    (p.upgrade ? '' : hint(descriptions[kind])) +
    '<p>' +
    summary(p.target, id, next.staff.efficiency[id]) +
    (impact.length ? ' · ' + impact.join(' · ') : '') +
    '</p>' +
    (p.why
      ? '<small class="deficit">' + p.why + '</small>'
      : button(
          'econ-build-' + id + '-' + kind,
          p.upgrade ? 'Улучшить сектор' : 'Сменить назначение',
          'primary',
        )) +
    '</details>'
  )
}
export function sectorHTML(w: World, id: number): string {
  const s = w.sectors[id]
  if (!s) return ''
  const terrace = terraceIds.indexOf(id)
  if (terrace >= 0 && s.kind !== 1) {
    const k = w.slots[terrace]
    const site = 6 + Math.min(terrace, w.slots.length)
    return wrap(
      hint(sectorLabel(id)) +
        (k !== undefined
          ? '<p>' + projects[k][1] + '</p>'
          : terrace > w.slots.length
            ? '<p>Сначала освойте предыдущую террасу.</p>'
            : '') +
        jobHTML(w) +
        button(
          'back' + site,
          k !== undefined
            ? 'Прочитать отзыв жителя'
            : terrace > w.slots.length
              ? 'К предыдущей террасе'
              : 'Выбрать проект',
          'primary',
        ),
    )
  }
  const city = system(w),
    staff = city.staff
  const v = output(s, id, staff.efficiency[id])
  const off = s.mode === 3
  const metrics = [
    [city.happy, 100],
    [city.food, city.need],
    [city.capacity, w.people],
    [city.power, city.load],
    [w.materials, city.storage],
    [city.logistics, city.imports],
    [city.health, 100],
    [city.education, 100],
    [city.meals, 100],
    [city.water, city.thirst],
    [w.science, 500],
    [w.materials, city.storage],
  ]
  const [total, goal] = metrics[s.kind]
  const low = [4, 10, 11].includes(s.kind) ? total >= goal : total < goal
  const locked = w.works?.id === id
  let body =
    '<div class="unitHead">' +
    badge(s.kind) +
    '<span>' +
    sectorLabel(id) +
    ' · <strong>Ур. ' +
    s.level +
    '</strong></span>' +
    (s.kind === 2 || locked
      ? ''
      : '<button class="toggle" aria-label="' +
        (off ? 'Включить' : 'Остановить') +
        '" data-action="econ-mode-' +
        id +
        '-' +
        (off ? 1 : 3) +
        '">' +
        icon(off ? 'play' : 'pause') +
        '</button>') +
    '</div>' +
    '<div class="figures"><div><small>Выпуск</small><strong class="' +
    (off ? 'danger' : '') +
    '">' +
    (off ? 'Пауза' : summary(s, id, staff.efficiency[id])) +
    '</strong></div><div><small>Город</small><strong class="' +
    (low ? 'danger' : '') +
    '">' +
    format(total) +
    ' / ' +
    format(goal) +
    '</strong></div></div>' +
    '<progress class="' +
    (low ? 'low' : '') +
    '" max="' +
    Math.max(1, goal) +
    '" value="' +
    total +
    '"></progress>'
  if (locked) return wrap(body + jobHTML(w, id) + button('crew', 'К бригаде'))
  if (w.job || w.works)
    body += button('crew', icon('hard-hat') + ' Бригада занята')
  else if (s.level < 3 && !off) {
    const p = project(w, id, s.kind)
    body += p.why
      ? button(
          w.cash < p.price || w.science < p.science ? 'treasury' : 'storage',
          p.why + ' →',
        )
      : button(
          'econ-build-' + id + '-' + s.kind,
          icon('chevrons-up') +
            (s.kind === 1
              ? ' Улучшить до ' +
                format(output(p.target, id, staff.efficiency[id]).food) +
                ' т'
              : ' Улучшить · ' + p.target.level) +
            ' · ' +
            icon('coins') +
            p.price +
            ' ' +
            icon('warehouse') +
            p.cost +
            (p.science ? ' ' + icon('flask-conical') + p.science : ''),
          'primary',
        )
  }
  body +=
    '<details><summary>Подробнее</summary>' +
    meter('Смена', staff.assigned[id] + '/' + staff.jobs[id]) +
    meter('Эффективность', Math.round(staff.efficiency[id] * 100) + '%') +
    meter(
      'Расход',
      icon('zap') + format(v.load) + ' ' + icon('droplets') + format(v.thirst),
    ) +
    resources(w) +
    (s.level < 3 && !off ? forecast(w, id, s.kind) : '')
  if (terrace >= 0)
    return wrap(
      body +
        button('back' + (6 + terrace), 'Отзыв жителя') +
        button('produce1', 'Все фермы') +
        '</details>',
    )
  body +=
    '<details><summary>Перепланировка</summary>' +
    hint('Новый сектор · ур. 1') +
    names.map((_, k) => (k === s.kind ? '' : forecast(w, id, k))).join('') +
    '</details>'
  const site = floorSite(Math.floor(id / 8) + 1)
  return wrap(
    body +
      button('produce' + s.kind, icon('factory') + 'Все объекты службы') +
      (site < 6 ? button('back' + site, 'Проект всего этажа →') : '') +
      button('econ-summary', 'Баланс города →') +
      '</details>',
  )
}

export function economyHTML(w: World): string {
  const s = system(w)
  const alerts: string[] = []
  function link(k: number, text: string) {
    let id = w.sectors.findIndex((v) => v.kind === k && v.mode === 3)
    if (id < 0) id = w.sectors.findIndex((v) => v.kind === k)
    if (id < 0) {
      id = w.sectors.findIndex(
        (s, i) => s.kind >= 0 && s.kind !== 2 && w.works?.id !== i,
      )
      text = 'Открыть через перепланировку · ' + names[k]
    }
    if (id >= 0) alerts.push(button('sector' + id, text + ' →', 'advice'))
  }
  if (s.load > s.power) link(3, 'Экономия света · добавить генерацию')
  if (s.water < s.thirst) link(9, 'Нужно больше чистой воды')
  if (s.imports > s.logistics) link(5, 'Добавить грузовые рейсы')
  if (s.imports > 0) link(1, 'Сократить ввоз еды')
  if (s.capacity === w.people) link(2, 'Дома заполнены · добавить места')
  if (s.health < 100) link(6, 'Очереди в клиниках')
  if (s.meals < 100) link(8, 'Столовые переполнены')
  if (s.education < 100) link(7, 'Увеличить набор в школу')
  const priorities = policies
    .map(
      (policy, id) =>
        '<p>' +
        policy.name +
        '</p><div class="shifts">' +
        policy.options
          .map(
            (name, i) =>
              `<button data-action="econ-policy-${id}-${i}" aria-pressed="${w.policies[id] === i}">${name}</button>`,
          )
          .join('') +
        '</div>' +
        hint(policy.hint),
    )
    .join('')
  const balance =
    meter('Жители', format(w.people) + ' / ' + format(s.capacity)) +
    meter(
      'Заселение',
      s.growth
        ? '+' + s.growth + ' чел./день'
        : w.people === s.capacity
          ? 'Нет мест'
          : w.policies[0] === 0
            ? 'Пауза'
            : 'Приостановлено',
    ) +
    meter('Благополучие', s.happy + '%', s.happy < 40) +
    meter(
      'Электричество',
      format(s.power) + ' / ' + format(s.load) + ' МВт',
      s.power < s.load,
    ) +
    meter(
      'Чистая вода',
      format(s.water) + ' / ' + format(s.thirst) + ' м³/день',
      s.water < s.thirst,
    ) +
    meter(
      'Еда',
      format(s.food) + ' / ' + format(s.need) + ' т/день',
      s.imports > 0,
    ) +
    meter(
      'Грузовые рейсы',
      format(s.logistics) + ' / ' + format(s.imports) + ' т/день',
      s.emergency > 0,
    ) +
    meter(
      'Запас еды',
      format(w.stock) + ' т · ' + signed(s.dailyFood) + ' т/день',
      s.dailyFood < 0,
    ) +
    (s.shortage
      ? hint(
          'Срочные поставки · ' +
            format(s.shortage) +
            ' т/день. Расширьте станцию или добавьте теплицы.',
        )
      : '')
  const growth =
    meter('Материалы', format(w.materials) + ' / ' + s.storage + ' ед.') +
    meter(
      'Выпуск',
      w.materials >= s.storage
        ? 'Склад заполнен'
        : '+' + format(s.production) + ' ед./день',
    ) +
    meter('Исследования', format(w.science) + ' / 500 ед.') +
    meter(
      'Темп науки',
      w.science >= 500
        ? 'Архив заполнен'
        : '+' + format(s.research) + ' ед./день',
    ) +
    hint(
      'При нехватке мощности мастерские и лаборатории работают вполсилы. Внешние поставки дают 1 материал в день.',
    )
  const sectors = names
    .map((name, k) => {
      const ids = w.sectors.flatMap((v, i) => (v.kind === k ? [i] : []))
      return ids.length
        ? '<details><summary>' +
            name +
            ' · ' +
            ids.length +
            '</summary>' +
            ids
              .map((i) =>
                button(
                  'sector' + i,
                  sectorLabel(i) + ' · Ур. ' + w.sectors[i].level,
                ),
              )
              .join('') +
            '</details>'
        : ''
    })
    .join('')
  return wrap(
    jobHTML(w) +
      hint('Выработка / спрос за день') +
      balance +
      '<details><summary>Городские правила</summary>' +
      priorities +
      '</details>' +
      '<details><summary>Строительство и наука</summary>' +
      growth +
      '</details>' +
      '<details><summary>Доступность услуг</summary>' +
      meter('Медицина', s.health + '%') +
      meter('Образование', s.education + '%') +
      meter('Столовые', s.meals + '%') +
      '</details>' +
      '<details><summary>Земля · ' +
      stats(w).fields +
      ' из 3 полей занято</summary>' +
      places
        .map((v, i) => button('land' + i, v + ' · ' + stages[stage(w, i)]))
        .join('') +
      '</details>' +
      (alerts.length
        ? '<details><summary>Предложения служб</summary>' +
          alerts.join('') +
          '</details>'
        : '') +
      '<details><summary>Все службы города</summary>' +
      sectors +
      '</details>',
  )
}

export function manage(w: World, a: string): number {
  const [, command, sector, value] = a.split('-')
  const id = Number(sector)
  if (command === 'policy') {
    setPolicy(w, id, Number(value))
    return -1
  }
  if (!Number.isInteger(id) || !w.sectors[id]) return -1
  if (command === 'build') commission(w, id, Number(value))
  if (command === 'mode') setMode(w, id, Number(value))
  if (command === 'cancel' && w.works?.id === id) cancelWorks(w)
  return id
}
