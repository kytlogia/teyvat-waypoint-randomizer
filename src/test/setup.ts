import { config } from '@vue/test-utils'
import vuetify from '@/plugins/vuetify'

// すべての mount() でアプリ本体と同じ Vuetify を使う
config.global.plugins = [vuetify]
