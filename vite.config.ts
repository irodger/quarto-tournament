import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { roomsMiddleware } from './server/rooms.mjs'

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    {
      name: 'quarto-rooms',
      configureServer(server) {
        server.middlewares.use(roomsMiddleware)
      },
      configurePreviewServer(server) {
        server.middlewares.use(roomsMiddleware)
      },
    },
  ],
})