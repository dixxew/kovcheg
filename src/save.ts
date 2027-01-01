import { workforce, original, project, terraceIds } from './economy'
import { z } from 'zod'
import { landUse, reason, rules, stats, type World } from './world'
const int = z.int().nonnegative()
const kind = int.max(5)
const schema = z.strictObject({
  version: z.literal(1),
  cash: int.max(Number.MAX_SAFE_INTEGER).default(320),
  spent: int.default(0),
  farms: z
    .array(int.max(2))
    .max(3)
    .refine((a) => new Set(a).size === a.length)
    .default([]),
  stamp: int,
  paused: z.boolean(),
  seed: int.max(0xffffffff),
  day: int.max(1e8),
  part: int.lt(rules.day),
  people: int.min(5000).max(40000).multipleOf(10),
  policies: z
    .array(int.max(2))
    .length(3)
    .default(() => [1, 1, 1]),
  practice: z
    .array(int.max(30))
    .length(56)
    .default(() => Array(56).fill(0)),
  history: z
    .array(z.array(z.number().nonnegative()).length(12))
    .max(30)
    .default([]),
  sectors: z
    .array(
      z.strictObject({
        kind: z.int().min(-1).max(11),
        mode: int.max(3),
        level: int.min(1).max(3),
      }),
    )
    .length(56)
    .default(original),
  materials: z.number().min(0).max(1e8).default(160),
  science: z.number().min(0).max(1e8).default(20),
  works: z
    .strictObject({
      id: int.max(55),
      kind: int.max(11),
      paid: int.optional(),
      duration: int.positive(),
      left: int.positive(),
      root: int,
      cost: int,
      science: int,
    })
    .nullable()
    .default(null),
  stock: z.number().min(0).max(1e11),
  slots: z.array(kind).max(3),
  upgrades: z.array(kind).max(6),
  job: z
    .strictObject({
      site: int.max(11),
      kind,
      left: int.positive().max(rules.build),
      root: int,
    })
    .nullable(),
  land: z.array(z.int().min(-1)).length(3),
  roots: z.array(z.int().min(-1)).length(3),
  housingRoot: int,
  clubDay: z.int().min(-1),
  routeDay: z.int().min(-1),
  flood: int.max(2),
  club: int.max(2),
  route: int.max(2),
  flags: z.array(z.string().max(30)).max(64),
  log: z
    .array(
      z.strictObject({
        day: int,
        text: z.string().max(500),
        site: int.max(11),
        sector: int.max(55).optional(),
        root: int,
      }),
    )
    .min(1)
    .max(10000),
})
export function restore(raw: string): World {
  const rawData = JSON.parse(raw)
  if (rawData && typeof rawData === 'object') {
    const keys = ['sectors', 'materials', 'science', 'works']
    if (keys.some((k) => k in rawData) && !keys.every((k) => k in rawData))
      throw Error('Неполные данные секторов')
  }
  const w = schema.parse(rawData)
  // Previous saves represented all completed terraces only in slots.
  w.slots.forEach((kind, i) => {
    const farm = w.sectors[terraceIds[i]]
    if (kind === 1 && farm.kind === -1 && farm.level === 1 && farm.mode === 1)
      farm.kind = 1
  })
  if (
    w.sectors.some((s, id) =>
      terraceIds.includes(id)
        ? w.slots[terraceIds.indexOf(id)] === 1
          ? s.kind !== 1
          : s.kind !== -1 || s.level !== 1 || s.mode !== 1
        : s.kind < 0 || (s.kind === 2 && s.mode === 3),
    )
  )
    throw Error('Повреждены сектора')
  const j = w.works
  if (j) {
    const p = project(
      {
        ...w,
        works: null,
        cash: w.cash + (j.paid ?? 180),
        materials: w.materials + j.cost,
        science: w.science + j.science,
      },
      j.id,
      j.kind,
    )
    if (
      p.why ||
      (j.paid !== undefined && (j.paid !== p.price || j.paid > w.spent)) ||
      j.left > j.duration ||
      j.duration !== p.duration ||
      j.cost !== p.cost ||
      j.science !== p.science ||
      w.log[j.root]?.sector !== j.id
    )
      throw Error('Повреждён проект')
  }
  // Earlier versions did not reduce the harvest on understaffed farms.
  if (!('practice' in rawData) && workforce(w).staffing < 1)
    landUse(w, w.log.at(-1)!.root)
  const s = stats(w)
  if (
    !w.log[w.housingRoot] ||
    w.clubDay > w.day ||
    w.routeDay > w.day ||
    !!w.club !== w.clubDay >= 0 ||
    !!w.route !== w.routeDay >= 0 ||
    (w.slots.length && w.log.length < 2) ||
    s.fields > 3 ||
    w.people > s.capacity ||
    new Set(w.upgrades).size !== w.upgrades.length ||
    (w.slots[0] ?? 0) > 2 ||
    (!w.slots.length && w.upgrades.length) ||
    w.log.some(
      (e, i) => e.day > w.day || e.root > i || e.day < (w.log[i - 1]?.day ?? 0),
    ) ||
    w.land.some(
      (d, i) =>
        d > w.day ||
        d >= 0 !== i < 3 - s.fields ||
        (d >= 0 && (!w.log[w.roots[i]] || w.roots[i] < 0)),
    ) ||
    (w.flood && w.land[0] < 0) ||
    (w.job &&
      (!w.log[w.job.root] ||
        reason(
          { ...w, job: null, cash: w.cash + rules.farmPrice },
          w.job.site,
          w.job.kind,
        )))
  )
    throw Error('Повреждён мир')
  return w
}
