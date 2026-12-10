<script setup lang="ts">
  import type { Waypoint } from '@/types'
  import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'
  import SettingsPanel from '@/components/SettingsPanel.vue'
  import TeyvatMap from '@/components/TeyvatMap.vue'
  import { useSettings } from '@/composables/useSettings'
  import { allWaypoints, labels, maps } from '@/data'
  import { filterWaypoints, pick } from '@/lottery'
  import { officialMapUrl } from '@/map'
  import { REGIONS } from '@/regions'

  const settings = useSettings()
  const candidates = computed(() => filterWaypoints(allWaypoints, settings.value))
  const result = shallowRef<Waypoint | null>(null)

  const resultEl = useTemplateRef('resultEl')

  async function draw () {
    const picked = pick(candidates.value)
    // コピーを渡すので、同じ地点が続けて選ばれても地図が中心に戻る
    result.value = picked ? { ...picked } : null

    // 縦並びの幅では地図が画面の下にあるので、結果カードを上端に合わせて地図の中心まで見せる
    if (matchMedia('(max-width: 959.98px)').matches) {
      await nextTick()
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      resultEl.value?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
    }
  }

  const card = computed(() => {
    const w = result.value
    if (!w) {
      return null
    }
    const region = REGIONS.find(r => r.id === w.region)!.name
    if (w.kind === 'special') {
      return { name: w.name, region, floor: null, url: null }
    }
    return {
      name: labels.get(w.labelId)!.name,
      region,
      // 別マップは地下のこともあるので、「地上」はテイワット（map_id 2）だけに出す
      floor: w.floorId === null
        ? (w.mapId === 2 ? '地上' : null)
        : maps[w.mapId]!.floors[w.floorId]!.name,
      url: officialMapUrl(w),
    }
  })
</script>

<template>
  <v-app>
    <v-main class="layout">
      <div class="side pa-4 d-flex flex-column ga-4">
        <h1 class="text-title-large">Teyvat Waypoint Randomizer</h1>

        <SettingsPanel v-model="settings" />

        <v-alert v-if="candidates.length === 0" class="flex-0-0" density="compact" type="warning">
          条件に合う地点がありません。地域を選んでください。
        </v-alert>

        <v-btn
          class="flex-0-0"
          color="primary"
          data-test="draw"
          :disabled="candidates.length === 0"
          size="large"
          @click="draw"
        >
          抽選開始
        </v-btn>

        <div ref="resultEl" aria-live="polite">
          <v-card v-if="card" data-test="result" variant="outlined">
            <v-card-title class="text-wrap">{{ card.name }}</v-card-title>

            <v-card-text>
              <div>地域: {{ card.region }}</div>
              <div v-if="card.floor">階層: {{ card.floor }}</div>
              <div v-if="!card.url">マップ上に表示できない地点です</div>
            </v-card-text>

            <v-card-actions v-if="card.url">
              <v-btn
                append-icon="mdi-open-in-new"
                :href="card.url"
                rel="noopener"
                target="_blank"
              >
                公式マップで開く
              </v-btn>
            </v-card-actions>
          </v-card>
        </div>

        <footer class="mt-auto text-body-small text-medium-emphasis">
          <p>非公式の二次創作ツールです。HoYoverse / COGNOSPHERE とは関係ありません。</p>
          <p>地図とアイコンの出典: HoYoLAB テイワットマップ</p>
          <p lang="en">© All rights reserved by COGNOSPHERE. Other properties belong to their respective owners.</p>
        </footer>
      </div>

      <TeyvatMap class="map" :waypoint="result" />
    </v-main>
  </v-app>
</template>

<style scoped lang="scss">
// スマホは縦に並べ（設定が上）、md 以上は横に並べて画面の高さに収める
.layout {
  display: flex;
  flex-direction: column;
}

// Leaflet の z-index が Vuetify の重ね表示より前に出ないようにする
.map {
  isolation: isolate;
  flex: none;
  height: 80dvh;
}

@media (min-width: 960px) {
  .layout {
    flex-direction: row;
    height: 100dvh;
  }

  .side {
    flex: 0 0 360px;
    overflow-y: auto;
  }

  .map {
    flex: 1;
    min-width: 0;
    height: 100%;
  }
}
</style>
