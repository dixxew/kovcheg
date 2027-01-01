// Индекс товара совпадает с индексом его родного региона.
export const goods: string[] = [
  'Зерно',
  'Водоросли',
  'Сплавы',
  'Стекло',
  'Хладагенты',
  'Биополимеры',
]

// Цены указаны в млн за партию. При объёме halfPrice цена падает вдвое.
// Коэффициенты зерна подобраны под прибыль 26, 4 и −40 при 40, 80 и 120 партиях.
const markets = [
  { cost: 539 / 260, peak: 2714 / 715, halfPrice: 1320 / 13 },
  { cost: 1.6, peak: 4.5, halfPrice: 100 },
  { cost: 2.4, peak: 5.7, halfPrice: 100 },
  { cost: 2, peak: 5.7, halfPrice: 90 },
  { cost: 2.5, peak: 6.6, halfPrice: 90 },
  { cost: 3, peak: 7.7, halfPrice: 80 },
]

export function cost(good: number): number {
  return markets[good].cost
}

// Все города получают единую цену по суммарному объёму за месяц.
export function quote(good: number, total: number): number {
  const { peak, halfPrice } = markets[good]
  return peak / (1 + Math.max(0, total) / halfPrice)
}

// Платёж за текущий месяц по остатку долга и оставшемуся сроку.
// Основной долг погашается равными долями, проценты начисляются до погашения.
export function repayment(
  debt: number,
  months: number,
): { principal: number; interest: number } {
  const balance = Math.max(0, debt)
  return {
    principal: balance / Math.max(1, months),
    interest: balance * (0.12 / 12),
  }
}
