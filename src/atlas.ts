import { regions } from './regions'
import { type Campaign, founding } from './continent'
import { icon } from './hud'
export function atlas(g: Campaign) {
  const points = [
    [24, 55],
    [51, 41],
    [28, 26],
    [56, 76],
    [67, 13],
    [80, 55],
  ]
  const road = (a: number, b: number, color: string) =>
    '<line x1="' +
    points[a][0] +
    '" y1="' +
    points[a][1] +
    '" x2="' +
    points[b][0] +
    '" y2="' +
    points[b][1] +
    '" stroke="' +
    color +
    '" stroke-width="1" stroke-dasharray="2 1"/>'
  return `<div class="atlas"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
 <path fill="#679d8b" d="M5 38L13 24 31 16 42 21 65 3 84 8 79 24 89 37 83 44 98 57 84 70 71 65 64 92 49 97 38 84 26 85 10 69 14 57Z"/>
 <path fill="#bad085" d="M7 39L23 22 47 26 59 16 74 28 81 49 92 57 79 65 62 61 39 82 18 73 13 57Z"/>
 <path fill="#edce85" d="M23 70L47 53 73 59 62 89 50 93Z"/>
 <path fill="#fcf7d9" d="M40 23L65 3 84 8 75 29 62 19Z"/>
 <path fill="#8f9184" d="M7 38L23 19 29 25 36 18 46 32 41 36 29 31 21 39Z"/>
 <path fill="none" stroke="#77bcca" stroke-width="3" d="M37 24Q35 41 49 44T69 50L83 62M50 44Q14 42 18 71"/>
 <ellipse cx="52" cy="41" rx="12" ry="7" fill="#77bcca"/>
 ${g.cities.map((c, i) => (i ? road(i - 1, i, '#fff9de') : '') + (c.send >= 0 ? road(i, c.send, '#b6441b') : '')).join('')}</svg>
 ${points.map(([x, y], i) => '<button style="left:' + x + '%;top:' + y + '%" class="' + (g.current === i ? 'here' : g.cities[i] ? 'live' : 'future') + '" data-a="visit:' + i + '">' + icon(g.cities[i] ? regions[i].icon : 'lock-keyhole') + regions[i].name + '</button>').join('')}</div>
 <small>${g.cities.length}/6 городов · ${g.cities.filter((c) => c.monument).length}/6 мегапроектов</small>
 ${g.cities.length < 6 ? '<button class="primary" data-a="visit:' + g.cities.length + '">' + icon('map-pin') + regions[g.cities.length].terrain + ' · ' + founding[g.cities.length] + ' млн</button>' : ''}`
}
