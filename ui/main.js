import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import elementCss from 'element-plus/dist/index.css'
import App from './App.js'
import { shelfStyles } from './styles.js'

window.__wereadShelfVue = { createApp, ElementPlus, App }
const NS = 'wereadShelf'
const messages = { panel: '书架', title: '我的书架' }

window.__wereadShelfMount = function mount(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh: messages, en: messages }), 'weread-shelf: locale')
  const style = document.createElement('style')
  style.dataset.plugin = '@local/dsh-weread-shelf'
  style.textContent = `${elementCss}\n${shelfStyles}`
  document.head.appendChild(style)
  ctx.effect(() => () => style.remove(), 'weread-shelf: style cleanup')
  const t = ctx.locale.bind(NS)
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'weread-shelf' }, window.__wereadShelfReactBridge))
  const icon = props => {
    const React = window.__wereadShelfReact
    return React.createElement('svg', {
      width: props?.size || 18, height: props?.size || 18, viewBox: '0 0 24 24',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
      React.createElement('path', { d: 'M4 5.5c0-.8.7-1.5 1.5-1.5h5.2c.7 0 1.4.3 1.9.8L14 6h4.5c.8 0 1.5.7 1.5 1.5v10c0 .8-.7 1.5-1.5 1.5h-13C4.7 19 4 18.3 4 17.5v-12Z' }),
      React.createElement('path', { d: 'M7 10.5h10M7 13.5h7' }))
  }
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id: 'weread-shelf', order: 30, label: () => t('panel'),
  }, icon))
}
