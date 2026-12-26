const cities = ['Hyderabad', 'Vijayawada', 'Visakhapatnam', 'Bengaluru', 'Goa'] as const
const photo = (city: string) => '/images/' + city.toLowerCase() + '.webp'

const extras = [
  ['golconda', 'chowmahalla'],
  ['kanaka', 'undavalli'],
  ['rushikonda', 'kailasagiri'],
  ['cubbon', 'palace'],
  ['aguada', 'basilica'],
]

// Interleave the five cities so consecutive frames in the orbit alternate locations.
export const cards = [0, 1, 2].flatMap((layer) =>
  cities.map((city, group) => ({
    city,
    group,
    layer,
    src: layer === 0 ? photo(city) : '/images/postcards/' + extras[group][layer - 1] + '.webp',
  })),
)

export const stories = cities.map((city, i) => ({
  city,
  count: 10,
  text: [
    'Trace the arches of Charminar, then lose yourself in the colour and spice of the Old City.',
    'Follow the Krishna River from hillside shrines to the rock-cut chambers of Undavalli.',
    'Take the coast road where the Eastern Ghats meet the blue of the Bay of Bengal.',
    'Walk under the rain trees of Cubbon Park and discover palaces along leafy avenues.',
    'Wander through the painted lanes of Fontainhas before sunset on a palm-lined beach.',
  ][i],
}))

// Centre x/y, projected width, roll, depth and yaw in the opening composition.
export const scattered = [
  [15.3, 25, 16.7, -12, 72, 13],
  [47, 18, 10.7, -6, -90, -8],
  [21, 78, 18, 11, 90, -14],
  [82, 76, 16, -10, 42, 17],
  [82, 24.3, 17.4, 11, 88, -15],
  [0, 64, 12, 16, -35, 22],
  [99, 47, 12, -13, 30, -20],
  [64, 84, 10, 10, -82, -9],
  [32, 14, 8, 13, -125, 18],
  [96, 83, 9, 18, -114, -20],
  [35, 89, 9, -9, -55, 13],
  [5, 14, 8, 5, -144, 16],
  [63, 22, 9, 13, -68, -18],
  [49, 81, 8, -8, -128, 12],
  [4, 41, 10, -5, -30, 15],
]
export const smallScatter = [
  [13, 23, 33, -13],
  [47, 16, 24, -6],
  [17, 79, 33, 10],
  [79, 80, 32, -12],
  [85, 24, 34, 12],
  [-6, 61, 24, 14],
  [107, 42, 26, -10],
  [46, 85, 20, 9],
  [26, 10, 13, 10],
  [104, 71, 14, 13],
  [27, 90, 13, -8],
  [-7, 9, 18, -12],
  [63, 28, 16, 12],
  [47, 72, 15, -7],
  [-5, 38, 20, 13],
]
