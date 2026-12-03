import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/opencode-error-screne/',
  // The recovery console does not need a debug badge floating over it.
  devtools: false,
})
