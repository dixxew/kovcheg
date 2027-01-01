import {
  advance,
  finish,
  local,
  monthMs,
  network,
  start,
  type Campaign,
} from './continent'
import { regions } from './regions'

const layout = [
  [3, 9, 1, 2, 4, 0, 10, 5],
  [2, 3, 1, 2, 9, 8, 7, 6],
  [3, 9, 1, 4, 11, 0, 5, 10],
  [3, 4, 2, 1, 9, 6, 0, 8],
  [7, 2, 9, 3, 1, 10, 4, 11],
  [5, 3, 4, 6, 9, 1, 2, 8],
  [0, 10, 3, 7, 1, 2, 9, 0],
]

function populate(g: Campaign, i: number) {
  const c = g.cities[i]
  const { capacity, n } = local(g, i)
  const experts = Math.min(
    capacity - n,
    Math.max(0, Math.ceil(capacity / 4) - c.experts),
  )
  c.experts += experts
  c.workers += capacity - n - experts
}

function previewCity(g: Campaign, i: number, floors: number) {
  const c = g.cities[i]
  c.job = null
  c.floors = floors
  c.rooms = c.rooms.map((_, id) =>
    id >= floors * 8
      ? null
      : {
          kind: layout[Math.floor(id / 8)][(id + i) % 8],
          level: 1,
          on: true,
        },
  )
  c.sites.fill(true)
  c.workers = c.experts = 0
  c.studied = [0, 1, 2, 3]
  c.nature = 100
  c.produced = Math.max(100, c.produced)
  c.food = local(g, i).storage
  c.stable = 3
  c.certified = true
  if (i) c.grain = 0
  populate(g, i)
}

export function debug(g: Campaign, command: string): void {
  const c = g.cities[g.current]
  switch (command) {
    case 'month':
      advance(g, monthMs)
      break
    case 'year':
      advance(g, 12 * monthMs)
      break
    case 'finish':
      finish(g, g.current)
      break
    case 'cash':
      g.cash = Math.min(1e14, g.cash + 10000)
      break
    case 'science':
      c.science = Math.min(1e14, c.science + 100)
      break
    case 'nature':
      c.nature = 100
      break
    case 'fill':
      populate(g, g.current)
      break
    case 'tower':
      previewCity(g, g.current, 7)
      break
    case 'all':
      while (g.cities.length < regions.length) g.cities.push(start().cities[0])
      g.cities.forEach((city, i) =>
        previewCity(g, i, Math.max(city.floors, 3 + (i % 5))),
      )
      break
  }
}

export function lab(g: Campaign): string {
  const c = g.cities[g.current],
    s = network(g).cities[g.current]
  const button = (cmd: string, label: string, disabled = false) =>
    `<button data-a="dev:${cmd}"${disabled ? ' disabled' : ''}>${label}</button>`
  return `<div class="strip"><b>${regions[g.current].name} · месяц ${g.month + 1}</b>
    <small>Этажи ${c.floors}/7 · сектора ${c.rooms.filter(Boolean).length}/56 · жители ${s.n}/${s.capacity}</small>
    <small>Энергия ${s.power - s.load} · вода ${s.water - s.thirst} · еда ${s.balance} · доход ${s.net.toFixed(1)} млн</small>
    <small>Наука ${Math.floor(c.science)} · природа ${c.nature}% · ${c.job ? 'стройка ' + Math.ceil(c.job.left / 1000) + ' с' : 'бригада свободна'}</small></div>
    <div class="tiles">${button('month', '+1 месяц')}${button('year', '+1 год')}${button('finish', 'Завершить стройку', !c.job)}
    ${button('cash', '+10 000 млн')}${button('science', '+100 науки')}${button('nature', 'Природа 100%')}</div>
    ${button('fill', 'Заселить свободные места', s.n >= s.capacity)}
    <small>Эти команды заменят застройку и завершат исследования в тестовой копии.</small>
    <div class="split">${button('tower', 'Построить 7 этажей')}${button('all', 'Открыть все города')}</div>`
}
