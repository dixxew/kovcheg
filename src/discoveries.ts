import { goods } from './exchange'

type Discovery = {
  name: string
  effect: string
  science: number
  requirement: number
  parents: number[]
}

// Порядок регионов совпадает с регионом происхождения товара на бирже.
const research = [
  [
    'Пшеница белых ночей',
    'Купола утренней росы',
    'Рой жнецов',
    'Память чернозёма',
  ],
  ['Светящиеся ламинарии', 'Жабры озера', 'Пастухи глубин', 'Облачные родники'],
  [
    'Резонансные тигли',
    'Дыхание базальта',
    'Каменные кроты',
    'Кузница земного ядра',
  ],
  [
    'Стекло двух солнц',
    'Ловушки миражей',
    'Песчаные ткачи',
    'Орбитальная призма',
  ],
  [
    'Кристаллы полярной ночи',
    'Тепловые айсберги',
    'Подлёдные скаты',
    'Архив северных сияний',
  ],
  [
    'Шёлк мангровых корней',
    'Приливные мембраны',
    'Симбионты дельты',
    'Поющие сады',
  ],
]

const network = [
  'Урожай',
  'Добыча воды',
  'Выпуск цехов',
  'Выработка энергии',
  'Наука',
  'Привлекательность',
]
const branches = [
  { science: 5, requirement: 10, parents: [] },
  { science: 10, requirement: 30, parents: [0] },
  { science: 15, requirement: 50, parents: [0] },
  { science: 30, requirement: 100, parents: [1, 2] },
]

export const discoveries: Discovery[][] = research.map((names, region) => {
  const effects = [
    `${goods[region]} +30%`,
    'Расход воды и энергии −25%',
    'Потребность в работниках −25%',
    `${network[region]} +10% во всех городах`,
  ]
  return names.map((name, i) => ({
    name,
    effect: effects[i],
    science: branches[i].science + region,
    requirement: branches[i].requirement,
    parents: [...branches[i].parents],
  }))
})

export function prerequisite(
  region: number,
  index: number,
  known: number[],
  science: number,
  produced: number,
): string {
  const branch = discoveries[region]
  const discovery = branch?.[index]
  if (!discovery) return 'Неизвестная технология'
  if (known.includes(index)) return 'Уже изучено'
  const missing = discovery.parents.filter((parent) => !known.includes(parent))
  if (missing.length) {
    return (
      'Сначала изучите ' +
      missing.map((parent) => `«${branch[parent].name}»`).join(' и ')
    )
  }
  if (produced < discovery.requirement) {
    return `Выпустите ${discovery.requirement} партий товара «${goods[region]}»`
  }
  if (science < discovery.science) return `Нужно ${discovery.science} ед. науки`
  return ''
}
