import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { allWaypoints } from '@/data'
import { REGIONS } from '@/regions'
import App from './App.vue'
import TeyvatMap from './components/TeyvatMap.vue'

enableAutoUnmount(afterEach)
beforeEach(() => localStorage.clear())

// 地図の描画は TeyvatMap.test.ts で確かめるので、渡る地点だけを見る
const mountApp = () => mount(App, { global: { stubs: { TeyvatMap: true } } })
type Wrapper = ReturnType<typeof mountApp>

const drawn = (app: Wrapper) => app.findComponent(TeyvatMap).props('waypoint')
const drawButton = (app: Wrapper) => app.get('[data-test="draw"]')
const card = (app: Wrapper) => app.get('[data-test="result"]')

async function selectOnly (app: Wrapper, regionName: string) {
  await app.get('[data-test="clear"]').trigger('click')
  await app.findAll('.v-chip').find(c => c.text() === regionName)!.trigger('click')
}

test('タイトルを表示し、抽選するまで結果は無い', () => {
  const app = mountApp()

  expect(app.get('h1').text()).toBe('Teyvat Waypoint Randomizer')
  expect(drawn(app)).toBeNull()
  expect(app.find('[data-test="result"]').exists()).toBe(false)
})

test('設定を変えて抽選すると、条件に合う地点だけが出る', async () => {
  const app = mountApp()
  await selectOnly(app, '璃月')
  await app.get('input[type="checkbox"]').setValue(false)

  for (let i = 0; i < 30; i++) {
    await drawButton(app).trigger('click')
    expect(drawn(app)).toMatchObject({ region: 'liyue', floorId: null })
  }

  expect(card(app).text()).toContain('地域: 璃月')
  expect(card(app).text()).toContain('階層: 地上')
  const link = card(app).get('a')
  expect(link.attributes('href')).toContain('#/map/2?shown_types=')
  expect(link.attributes('target')).toBe('_blank')
  expect(link.attributes('rel')).toBe('noopener')
})

test('同じ地点が続けて選ばれても、地図に新しい値が渡る', async () => {
  const app = mountApp()
  await selectOnly(app, '特殊（マップ外）')

  const seen = new Set<unknown>()
  for (let i = 0; i < 5; i++) {
    await drawButton(app).trigger('click')
    seen.add(drawn(app))
  }

  expect(seen.size).toBe(5)
})

test('候補が0件のときはボタンを押せず、警告を出す', async () => {
  const app = mountApp()
  expect(app.find('.v-alert').exists()).toBe(false)

  await app.get('[data-test="clear"]').trigger('click')

  expect(drawButton(app).attributes('disabled')).toBeDefined()
  expect(app.get('.v-alert').text()).toContain('条件に合う地点がありません')
})

test('特殊地点は名前と説明を出し、公式マップへのリンクは出さない', async () => {
  const app = mountApp()
  await selectOnly(app, REGIONS.find(r => r.id === 'special')!.name)

  await drawButton(app).trigger('click')

  const names = allWaypoints.flatMap(w => w.kind === 'special' ? [w.name] : [])
  expect(names).toContain(card(app).get('.v-card-title').text())
  expect(card(app).text()).toContain('マップ上に表示できない地点です')
  expect(card(app).find('a').exists()).toBe(false)
})
