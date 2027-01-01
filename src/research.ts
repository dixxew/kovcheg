import { type World, recordProgram } from './world'
import { names, round } from './economy'

export const programs = [
  {
    key: 'heat',
    title: 'Тепло из мастерских',
    kind: 4,
    science: 20,
    cost: 35,
    requires: '',
    effect: 'Тепло станков обогревает галереи. Спрос снижается на 5 МВт.',
    voice: 'Мира: «За окном снег, а мы в цеху впервые выключили обогреватели».',
  },
  {
    key: 'mist',
    title: 'Ловцы тумана',
    kind: 9,
    science: 40,
    cost: 40,
    requires: '',
    effect: 'Конденсат с купола даёт ещё 120 м³ воды в день.',
    voice:
      'Ия: «Вода с крыши идёт прямо в рассадники. Слышно, как капли стучат по стеклу».',
  },
  {
    key: 'seed',
    title: 'Северные сорта',
    kind: 1,
    science: 75,
    cost: 55,
    requires: 'mist',
    effect: 'Новая линия даёт 6 т еды в день. Нужно ещё 35 м³ воды и 2 МВт.',
    voice:
      'Ия: «Первый ящик помидоров передали в столовую. Ни одного зелёного!»',
  },
  {
    key: 'freight',
    title: 'Ночной экспресс',
    kind: 5,
    science: 60,
    cost: 65,
    requires: 'heat',
    effect: 'Грузовые рейсы перевозят ещё 8 т в день. Потребуется 1 МВт.',
    voice: 'Лев: «Первый ночной рейс. Пустая платформа и запах свежего хлеба».',
  },
  {
    key: 'care',
    title: 'Мобильная клиника',
    kind: 6,
    science: 100,
    cost: 60,
    requires: 'freight',
    effect: 'Врачи на электричке принимают ещё 1 800 жителей.',
    voice:
      'Лев: «Медики заняли последний вагон. Домой сегодня вернулись с ними».',
  },
  {
    key: 'canopy',
    title: 'Ботанический институт',
    kind: 0,
    science: 160,
    cost: 100,
    requires: 'seed',
    effect:
      'Сады открыты для школьников. +6 к благополучию и 2 исследования в день.',
    voice:
      'Ия: «Наши школьники подписали каждое дерево. Теперь у нас целый гербарий долины».',
  },
]
export function unavailable(w: World, i: number) {
  const p = programs[i]
  if (!p || w.flags.includes(p.key)) return 'Уже внедрено'
  if (p.requires && !w.flags.includes(p.requires))
    return (
      'Сначала нужна программа «' +
      programs.find((v) => v.key === p.requires)!.title +
      '»'
    )
  if (!w.sectors.some((s) => s.kind === p.kind))
    return 'Нужна служба «' + names[p.kind] + '»'
  if (w.science < p.science)
    return 'Нужно ещё исследований · ' + round(p.science - w.science)
  if (w.materials < p.cost)
    return 'Нужно ещё материалов · ' + round(p.cost - w.materials)
  return ''
}
export function adopt(w: World, i: number) {
  if (unavailable(w, i)) return
  const p = programs[i]
  w.science = round(w.science - p.science)
  w.materials = round(w.materials - p.cost)
  w.flags.push(p.key)
  recordProgram(
    w,
    w.sectors.findIndex((s) => s.kind === p.kind),
    p.title + ' · ' + p.voice,
  )
}
export function researchHTML(w: World) {
  return (
    '<div class="economy"><div class="funds"><span>Материалы <b>' +
    w.materials +
    '</b></span><span>Исследования <b>' +
    w.science +
    '</b></span></div><small>Постоянные решения для всего города. Внедрение не занимает строительную бригаду.</small>' +
    programs
      .map((p, i) => {
        const done = w.flags.includes(p.key),
          why = unavailable(w, i)
        return (
          '<details><summary>' +
          p.title +
          '<small>' +
          (done ? '✓ Внедрено' : p.science + ' иссл. · ' + p.cost + ' мат.') +
          '</small></summary><p>' +
          p.effect +
          '</p>' +
          (done
            ? '<small>' + p.voice + '</small>'
            : why
              ? '<small class="deficit">' + why + '</small>'
              : '<button class="primary" data-action="adopt' +
                i +
                '">Внедрить</button>') +
          '</details>'
        )
      })
      .join('') +
    '</div>'
  )
}
