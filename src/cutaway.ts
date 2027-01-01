export type Mode = 'city' | 'cut' | 'valley' | 'floor'
export const floorOf = (site: number) => [6, 5, 4, 3, 2, 1, 7, 5, 4][site]
export const floorNames = [
  'Транспорт',
  'Мастерские',
  'Энергоцентр',
  'Жилой квартал',
  'Агроблок',
  'Сады',
  'Верхняя терраса',
]
export const radius = (floor: number) =>
  floor <= 3 ? 18 : floor <= 5 ? 13 : 8.5
export const floorForSector = (id: number) => 1 + Math.floor(id / 8)
export const sectorAngle = (id: number) => (((id % 8) + 0.5) * Math.PI) / 4
export function visible(solo: number, hidden: Set<number>) {
  return [1, 2, 3, 4, 5, 6, 7].filter((n) =>
    solo ? n === solo : !hidden.has(n),
  )
}
export function toggleFloor(hidden: Set<number>, n: number) {
  if (hidden.has(n)) hidden.delete(n)
  else if (hidden.size < 6) hidden.add(n)
  else return false
  return true
}
