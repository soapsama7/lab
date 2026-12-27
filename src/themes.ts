import { ref } from 'vue'
const keys = ['--bg', '--ink', '--line', '--hot', '--planet', '--moon', '--p']
if (typeof window.CSS?.registerProperty === 'function')
  keys.forEach((name) => {
    try {
      CSS.registerProperty({
        name,
        syntax: '<color>',
        inherits: true,
        initialValue: 'transparent',
      })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'InvalidModificationError'))
        throw e
    }
  })
export const themes = [
  [
    'night',
    '深夜',
    '#556e9e',
    '#233858',
    '#fff2cc',
    '#86cec4',
    '#ff9997',
    '#cf636a',
    '#edcb7d',
    '#c45c66',
    '#bdca6b',
  ],
  [
    'sunset',
    '黄昏',
    '#f99556',
    '#512d46',
    '#fff0ce',
    '#ffc183',
    '#ffaaa0',
    '#fa835c',
    '#ffbc70',
    '#bd514d',
    '#ea8d56',
  ],
  [
    'sky',
    '晴空',
    '#75c8f1',
    '#cbeafb',
    '#183d62',
    '#175e79',
    '#9b3d26',
    '#ed7452',
    '#ffcc47',
    '#7dbfe2',
    '#fff6de',
  ],
  [
    'matcha',
    '抹茶',
    '#91b270',
    '#dbe3c3',
    '#294737',
    '#356148',
    '#8b3c27',
    '#bb5a41',
    '#e2ae4f',
    '#95b480',
    '#bc694d',
  ],
  [
    'sakura',
    '樱花',
    '#ed9fba',
    '#f8dce1',
    '#612b47',
    '#804265',
    '#9f264d',
    '#d45978',
    '#fff4cc',
    '#dc8c9e',
    '#a68ba8',
  ],
].map(([id, name, swatch, ...colors]) => ({ id, name, swatch, colors }))
const key = 'journal.poster.theme'
const fallback = themes.find((t) => t.id === 'sakura')!
export const theme = ref(fallback)
function apply(item: typeof fallback) {
  theme.value = item
  keys.forEach((k, i) => document.body.style.setProperty(k, item.colors[i]))
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', item.colors[0])
}
export function selectTheme(item: typeof fallback) {
  apply(item)
  try {
    localStorage.setItem(key, item.id)
  } catch {}
}
function restore() {
  let id: string | null = null
  try {
    id = localStorage.getItem(key)
  } catch {}
  apply(themes.find((t) => t.id === id) ?? fallback)
}
restore()
window.addEventListener('storage', (e) => {
  if (e.key === key || !e.key) restore()
})
window.addEventListener('pageshow', restore)
