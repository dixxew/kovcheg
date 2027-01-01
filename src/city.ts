import { budget, projects, rules, type World } from './world'
import { terraceIds, system, names, round } from './economy'
import { badge, icon } from './hud'
import { programs, unavailable } from './research'

const button = (a: string, t: string, c = '') =>
  `<button data-action="${a}" class="${c}">${t}</button>`
const stat = (label: string, value: string) =>
  `<div><small>${label}</small><strong>${value}</strong></div>`
const money = (n: number) => icon('coins') + ' ' + n.toLocaleString('ru-RU')
export function treasury(w: World) {
  const { taxes, upkeep, income } = budget(w)
  const why =
    w.science > 470
      ? 'Архив заполнен'
      : w.cash < rules.sciencePrice
        ? 'Не хватает монет'
        : ''
  return (
    `<div class="figures">${stat('В наличии', money(w.cash))}${stat('За день', '+' + income)}</div>
 <div class="strip">Налоги +${taxes} · Содержание −${upkeep}<small>Покупки за всё время −${w.spent}</small></div>` +
    (why
      ? `<small>${why}</small>`
      : button(
          'buyScience',
          icon('flask-conical') + ' +30 науки · ' + money(rules.sciencePrice),
          'primary',
        )) +
    button(
      'research',
      icon('flask-conical') + ' Исследования · ' + round(w.science),
    ) +
    button(
      'crew',
      icon('hard-hat') + ' Строители · ' + Number(!!(w.job || w.works)) + '/1',
    )
  )
}
export function builder(w: World, speed: number) {
  const job = w.job,
    work = w.works
  if (!job && !work)
    return (
      '<strong>Бригада свободна</strong>' +
      button('projects', icon('hammer') + ' Проекты города', 'primary') +
      button('floor5', icon('sprout') + ' Теплицы') +
      button('outdoors', icon('trees') + ' Фермы в долине')
    )
  const title = job
    ? job.site >= 9
      ? 'Ферма в долине'
      : projects[job.kind][0]
    : names[work!.kind]
  const duration = work?.duration ?? rules.build,
    left = (work ?? job)!.left
  return (
    `<div class="figures">${stat('Бригада 1/1', title)}${stat(w.paused ? 'Пауза' : speed + '×', Math.ceil(left / 1000 / speed) + ' с')}</div><progress max="${duration}" value="${duration - left}"></progress>` +
    (w.cash >= rules.rushPrice
      ? button('rush', 'Завершить · ' + money(rules.rushPrice), 'primary')
      : button('treasury', 'Не хватает ' + money(rules.rushPrice - w.cash))) +
    button('speed', icon('play') + ' Ускорить до 20×') +
    button(
      job ? 'goto' + job.site : 'sector' + work!.id,
      icon('scan') + ' К проекту',
    )
  )
}
export function profile(w: World) {
  const s = system(w)
  const links = [
    ['production', 'factory', 'Выпуск'],
    ['storage', 'warehouse', 'Склад'],
    ['staff', 'users', 'Смены'],
    ['report', 'sliders-horizontal', 'Правила'],
    ['sections', 'layers', 'Проекты'],
    ['log', 'book-open', 'Хроника'],
  ]
  return `<div class="figures">${stat('Жители', w.people + '/' + s.capacity)}${stat('Комфорт', s.happy + '%')}${stat('Рост', '+' + s.growth)}</div><div class="tiles">${links.map(([a, i, t]) => button(a, icon(i) + t)).join('')}</div>`
}
export function tree(w: World, selected: number) {
  const p = programs[selected],
    why = unavailable(w, selected)
  const labels = [
    'Тепло',
    'Сбор росы',
    'Северный сорт',
    'Экспресс',
    'Медпоезд',
    'Биосад',
  ]
  const branch = (ids: number[]) =>
    '<div class="branch">' +
    ids
      .map((i) => {
        const t = programs[i],
          done = w.flags.includes(t.key),
          locked = t.requires && !w.flags.includes(t.requires)
        return button(
          'node' + i,
          '<span>' +
            icon(
              done
                ? 'check'
                : locked
                  ? 'lock-keyhole'
                  : [
                      'flame',
                      'droplets',
                      'sprout',
                      'train-front',
                      'heart-pulse',
                      'trees',
                    ][i],
            ) +
            '</span>' +
            labels[i],
          (done ? 'done' : locked ? 'locked' : 'ready') +
            (selected === i ? ' chosen' : ''),
        )
      })
      .join('') +
    '</div>'
  return (
    '<div class="split">' +
    button('treasury', icon('flask-conical') + round(w.science) + ' +') +
    button('storage', icon('warehouse') + round(w.materials)) +
    '</div>' +
    branch([0, 3, 4]) +
    branch([1, 2, 5]) +
    `<div class="strip"><b>${p.title}</b><small>${p.effect}</small></div>` +
    (w.flags.includes(p.key)
      ? '<strong>✓ Изучено</strong>'
      : why
        ? button(
            p.requires && !w.flags.includes(p.requires)
              ? 'node' + programs.findIndex((t) => t.key === p.requires)
              : w.sectors.every((s) => s.kind !== p.kind)
                ? 'staff'
                : w.science < p.science
                  ? 'treasury'
                  : 'produce4',
            why + ' →',
          )
        : button(
            'adopt' + selected,
            'Изучить · ' +
              icon('flask-conical') +
              p.science +
              ' ' +
              icon('warehouse') +
              p.cost,
            'primary',
          ))
  )
}
export function byService(w: World) {
  const { staff } = system(w),
    types = w.sectors.map((sector, i) => {
      const slot = terraceIds.indexOf(i)
      return slot < 0 ? sector.kind : (w.slots[slot] ?? -1)
    })
  return names
    .map((name, k) => {
      const sum = (v: number[]) =>
        v.reduce((n, x, i) => n + (types[i] === k ? x : 0), 0)
      const need = sum(staff.jobs),
        n = sum(staff.assigned)
      return !types.includes(k)
        ? ''
        : button(
            'produce' + k,
            badge(k) + '<span>' + name + '</span><b>' + n + '/' + need + '</b>',
            'line ' + (n < need ? 'danger' : ''),
          )
    })
    .join('')
}
