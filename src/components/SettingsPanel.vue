<script setup lang="ts">
  import type { Filter } from '@/lottery'
  import type { RegionId } from '@/regions'
  import { REGIONS } from '@/regions'

  const model = defineModel<Filter>({ required: true })

  function setRegions (regions: Iterable<RegionId>) {
    model.value = { ...model.value, regions: new Set(regions) }
  }
</script>

<template>
  <div>
    <v-chip-group
      aria-label="抽選する地域"
      column
      :model-value="[...model.regions]"
      multiple
      role="group"
      @update:model-value="setRegions"
    >
      <v-chip
        v-for="region in REGIONS"
        :key="region.id"
        :aria-checked="model.regions.has(region.id)"
        filter
        role="checkbox"
        :value="region.id"
      >
        {{ region.name }}
      </v-chip>
    </v-chip-group>

    <div class="d-flex ga-2">
      <v-btn data-test="select-all" size="small" variant="tonal" @click="setRegions(REGIONS.map(r => r.id))">
        すべて選択
      </v-btn>

      <v-btn data-test="clear" size="small" variant="tonal" @click="setRegions([])">
        すべて解除
      </v-btn>
    </div>

    <v-switch
      color="primary"
      hide-details
      label="階層マップを含める"
      :model-value="model.includeLayers"
      @update:model-value="model = { ...model, includeLayers: $event === true }"
    />
  </div>
</template>
