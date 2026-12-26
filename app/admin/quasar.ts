import '@fontsource-variable/montserrat/wght.css'
import 'quasar/dist/quasar.css'
import './admin.css'
import type { App } from 'vue'
import {
  ClosePopup, Dialog, Notify, QBanner, QBtn, QBtnToggle, QCard, QDate, QDialog, QIcon, QInput, QItem, QItemSection, QPopupProxy, QSelect, QSpinner, QTime, QToggle, Quasar,
} from 'quasar'
import iconSet from 'quasar/icon-set/svg-material-symbols-rounded.js'
import language from 'quasar/lang/pt-BR.js'

let isInstalled = false

/** Loaded on demand by the admin middleware, so none of this reaches the landing page. */
export function installQuasar(app: App) {
  if (isInstalled) return
  isInstalled = true
  app.use(Quasar, {
    lang: language,
    iconSet,
    plugins: { Dialog, Notify },
    directives: { ClosePopup },
    components: { QBanner, QBtn, QBtnToggle, QCard, QDate, QDialog, QIcon, QInput, QItem, QItemSection, QPopupProxy, QSelect, QSpinner, QTime, QToggle },
    config: {
      brand: { primary: '#171412', secondary: '#6b625a', accent: '#8a6a3c', positive: '#1d6b3a', negative: '#b3261e', warning: '#8a5a00', dark: '#171412' },
      notify: { position: 'top', timeout: 3500 },
    },
  })
}
