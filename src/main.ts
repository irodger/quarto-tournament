import { mount } from 'svelte'
import App from './App.svelte'
import { registerPwa } from './pwa'
import './styles/base.css'
import './styles/game.css'

const target = document.querySelector('#app')
if (!target) throw new Error('Missing game mount point')

mount(App, { target })
void registerPwa()
