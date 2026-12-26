import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

import data from './src/data/destinations.json' with { type: 'json' }

// Keep sightseeing records out of the cinematic entry chunk.
const counts = Object.fromEntries(
  Object.entries(data).map(([city, d]) => [city, d.attractions.length]),
)
export default defineConfig({
  plugins: [react(), tailwind()],
  define: { __TRIP_COUNTS__: JSON.stringify(counts) },
})
