import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

import data from './src/data/destinations.json' with { type: 'json' }

// Only the searchable directory is needed before the planning workspace opens.
const directory = Object.entries(data)
  .map(([city, d]) => ({
    city,
    region: d.region,
    kind: d.kind,
    attractions: d.attractions.map((place) => place.name),
  }))
  .sort((a, b) => a.city.localeCompare(b.city, 'en'))

export default defineConfig({
  plugins: [react(), tailwind()],
  server: { port: 5174 },
  preview: { port: 4174 },
  define: { __DIRECTORY__: JSON.stringify(directory) },
})
