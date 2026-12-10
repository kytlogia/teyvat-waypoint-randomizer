import type { Filter } from '@/lottery'
import type { RegionId } from '@/regions'
import { ref, watch } from 'vue'
import { REGIONS } from '@/regions'

export const STORAGE_KEY = 'teyvat-waypoint-randomizer:settings'

const regionIds = new Set<unknown>(REGIONS.map(r => r.id))

function defaults (): Filter {
  return { regions: new Set(REGIONS.map(r => r.id)), includeLayers: true }
}

/** 保存値が無い・読めない・形が違う・知らない地域がある場合は既定値 */
function load (): Filter {
  try {
    const { regions, includeLayers } = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    if (Array.isArray(regions) && regions.every(r => regionIds.has(r)) && typeof includeLayers === 'boolean') {
      return { regions: new Set(regions as RegionId[]), includeLayers }
    }
  } catch {
    // 既定値で続ける
  }
  return defaults()
}

/** 抽選の設定。変更のたびに localStorage へ保存する */
export function useSettings () {
  const settings = ref<Filter>(load())

  watch(settings, ({ regions, includeLayers }) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ regions: [...regions], includeLayers }))
    } catch {
      // 保存できなくても、画面上の設定はそのまま使える
    }
  }, { deep: true })

  return settings
}
