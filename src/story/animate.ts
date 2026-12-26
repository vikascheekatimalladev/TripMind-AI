import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { cards, scattered, smallScatter, stories } from './cards'

gsap.registerPlugin(ScrollTrigger)

export type StoryControls = {
  readonly scene: number
  select: (index: number) => void
  jump: (index: number, keyboard: boolean) => void
  destroy: () => void
}

const chapters = ['intro', 'orbit', 'mosaic', 'explorer', 'landscape']
const tau = 2 * Math.PI
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const clamp = (x: number) => Math.min(1, Math.max(0, x))
// Each postcard enters the ring near its original quadrant, avoiding a pile-up
// at the origin. These slots remain fixed as the shared angle changes.
const slots = [10, 8, 13, 2, 5, 12, 4, 1, 9, 3, 14, 11, 6, 0, 7]

export function animateStory(root: HTMLDivElement): StoryControls {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
  const stage = find('.stage'),
    sky = find('.sky'),
    scenes = all('.scene')
  const labels = all('.chapter-nav button'),
    number = find('.chapter-nav span')
  const jumpLabel = find('.jump span'),
    cue = find('.scroll-cue'),
    cueLabel = find('.scroll-cue span')
  const progress = find('.progress'),
    cursor = find('.postcard-cursor'),
    cursorLabel = find('.postcard-cursor span')
  const signal = new AbortController()
  const listen = { signal: signal.signal }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = matchMedia('(pointer: coarse)')
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  const camera = { time: 0, spin: 0, pan: 0, deck: 0, zoom: 0 }
  // Distinct arcs keep the two covers separated during a destination swap.
  const weights = stories.map((_, i) => ({
    focus: i === 0 ? 1 : 0,
    arcX: Math.cos((i * tau) / stories.length),
    arcY: Math.sin((i * tau) / stories.length),
  }))
  const frames = all('.postcard').map((node, i) => ({
    node,
    ...cards[i],
    i,
    gather: 0,
    unfold: 0,
    collect: 0,
    angle: (slots[i] * tau) / cards.length,
    phase: i * 2.4,
    x: 0,
    y: 0,
    z: 0,
    width: 0,
    depth: 0,
    roll: 0,
    yaw: 0,
    pitch: 0,
    gridX: 0,
    gridY: 0,
    gridZ: 0,
    order: -1,
    distance: 0,
    surface: 0,
  }))
  const sorted = frames.slice()
  let w = 0,
    h = 0,
    mobile = false,
    unit = 0,
    lens = 0,
    radius = 0,
    tilt = 0,
    gridWidth = 0,
    gridYaw = 0,
    stackWidth = 0,
    surface = 0,
    full = 0,
    chapter = -1,
    focusAt = -1,
    dirty = true,
    previousTime = -1,
    seconds = 0

  function measure() {
    w = stage.clientWidth
    h = stage.clientHeight
    mobile = w <= h
    unit = Math.min(w, h * 1.85)
    lens = Math.max(w, h * 0.82) * 1.22
    sky.style.perspective = lens + 'px'
    surface = mobile ? 320 : Math.min(560, Math.max(370, unit * 0.34))
    full = Math.max(w, h / 0.76) * 1.055
    radius = mobile ? w * 0.414 : Math.min(unit * 0.373, h * 0.605)
    tilt = mobile ? 0.58 : 0.35
    gridWidth = mobile
      ? Math.min(w * 0.34, h * 0.19)
      : Math.max(w * 0.196, Math.min(w * 0.209, h * 0.292))
    gridYaw = mobile ? 0.18 : 0.48
    stackWidth = mobile
      ? Math.min(w * 0.61, h * 0.303)
      : Math.min(w * 0.32, h * (h <= 560 ? 0.42 : 0.535))
    for (const f of frames) {
      const [x, y, width, roll] = mobile ? smallScatter[f.i] : scattered[f.i]
      f.z = (scattered[f.i][4] * unit) / 1100
      const factor = 1 - f.z / lens
      f.x = (x / 100 - 0.5) * w * factor
      f.y = (y / 100 - 0.5) * h * factor
      f.width = (width / 100) * unit * factor
      f.depth = (scattered[f.i][4] + 235) / 260
      f.roll = roll
      f.yaw = scattered[f.i][5]
      f.pitch = ((f.i * 17) % 15) - 7
      const column = ((f.i % 3) - 1) * gridWidth * 1.055
      const row = (Math.floor(f.i / 3) - 2) * gridWidth * 0.813
      f.gridX =
        (mobile ? 0 : -w * 0.24) +
        column * Math.cos(gridYaw) * Math.cos(-0.157) -
        row * Math.sin(-0.157)
      f.gridY =
        (mobile ? -h * 0.21 : 0) +
        row * Math.cos(-0.157) +
        column * Math.cos(gridYaw) * Math.sin(-0.157)
      f.gridZ = -column * Math.sin(gridYaw) + row * 0.085
    }
    dirty = true
  }

  function setChapter(index: number) {
    if (chapter === index) return
    chapter = index
    stage.dataset.scene = String(index)
    cursor.classList.remove('visible')
    scenes.forEach((scene, i) => {
      if (
        index !== i &&
        document.activeElement instanceof HTMLElement &&
        scene.contains(document.activeElement)
      ) {
        document.activeElement.blur()
      }
      scene.inert = index !== i
      scene.setAttribute('aria-hidden', String(index !== i))
      if (index === i) labels[i].setAttribute('aria-current', 'step')
      else labels[i].removeAttribute('aria-current')
    })
    number.textContent = '0' + (index + 1)
    jumpLabel.textContent = index === 3 ? 'Back to start' : 'Destinations'
    const action = index === 4 ? 'Back to top' : 'Scroll to explore'
    cueLabel.textContent = action
    cue.setAttribute('aria-label', action)
  }

  function setSelection(index: number) {
    frames.forEach((f) => f.node.classList.toggle('selected', f.group === index))
  }
  setSelection(0)

  // One transform write per card. All values are computed in camera space.
  // Perspective is shared by the sky. No bounding-box reads in the frame loop.
  function draw() {
    const { time, spin, pan, deck, zoom } = camera
    const dx = pointer.x,
      dy = pointer.y
    const angle = spin * (reduce.matches ? 0.24 : 4.4)
    const sinT = Math.sin(tilt),
      cosT = Math.cos(tilt)
    const sinB = Math.sin(-0.15),
      cosB = Math.cos(-0.15)
    const bob = reduce.matches ? 0 : (mobile ? 0.64 : 1) * clamp(1 - time / 1.25)
    for (const f of frames) {
      const { gather, unfold, collect, phase, layer, group } = f
      const drift = seconds * (0.83 + 0.053 * (f.i % 6)) + phase
      const floatX = bob * Math.sin(drift * 0.87 + phase)
      const floatY = bob * Math.cos(drift)
      const parallax = f.depth * (mobile ? 14 : 28)
      let x = f.x + dx * parallax + floatX * (7 + f.depth * 4)
      let y = f.y + dy * parallax * 0.74 + floatY * (11 + f.depth * 5)
      let z = f.z + floatX * 12
      let roll = f.roll + floatY * 2.4,
        yaw = f.yaw + dx * 6 + floatX * 3,
        pitch = f.pitch - dy * 5
      let width = f.width
      if (gather > 0) {
        const a = f.angle + angle,
          s = Math.sin(a),
          c = Math.cos(a)
        const ox = radius * s,
          oy = radius * c * sinT
        // A small arc lifts each photograph out of its starting plane.
        const lift = 4 * gather * (1 - gather)
        x = mix(x, ox * cosB - oy * sinB, gather)
        y = mix(y, oy * cosB + ox * sinB, gather) - lift * h * 0.045 * Math.sin(phase)
        z = mix(z, radius * c * cosT, gather) + lift * radius * 0.135
        pitch = mix(pitch, -tilt * 57.3, gather)
        yaw = mix(yaw, s * 55, gather)
        roll = mix(roll, -8.59, gather)
        width = mix(width, radius * (mobile ? 0.45 : 0.405), gather)
      }
      if (unfold > 0) {
        // Unroll the columns in sequence, with the wall moving under the camera.
        const hinge = 4 * unfold * (1 - unfold)
        x = mix(x, f.gridX, unfold)
        y = mix(y, f.gridY + (0.5 - pan) * h * 0.157, unfold)
        z = mix(z, f.gridZ, unfold) + hinge * gridWidth * 0.36
        yaw = mix(yaw, gridYaw * 57.3, unfold) + hinge * ((f.i % 3) - 1) * 23
        pitch = mix(pitch, 5, unfold) - hinge * 10
        roll = mix(roll, -9, unfold)
        width = mix(width, gridWidth, unfold)
      }
      if (collect > 0) {
        // All 15 cards occupy the deck. Inactive groups recede behind the
        // face cards instead of disappearing. Pull a group out to swap it.
        const { focus: k, arcX, arcY } = weights[group]
        const turn = 4 * k * (1 - k)
        const side = layer === 1 ? -1 : layer === 2 ? 1 : 0
        const sz = stackWidth * (0.944 + 0.112 * deck)
        const depth = sz * ((k - 1) * (0.84 + 0.045 * group) - layer * 0.095)
        const centerX = mobile ? 0 : w * 0.225
        const centerY = mobile ? h * 0.08 : -h * (h <= 560 ? 0.104 : 0.067)
        const flutter = 4 * collect * (1 - collect)
        const slide = arcX * turn
        x = mix(
          x,
          (centerX + sz * (side * 0.082 * k + slide * 0.47) + dx * 12) * (1 - depth / lens),
          collect,
        )
        y =
          mix(
            y,
            (centerY +
              sz *
                (-Math.abs(side) * 0.043 * k + turn * (arcY * 0.24 - 0.1) + 0.07 * (0.5 - deck)) +
              dy * 9) *
              (1 - depth / lens),
            collect,
          ) -
          flutter * sz * 0.11
        z = mix(z, depth, collect) + flutter * sz * (0.08 + layer * 0.06)
        width = mix(width, sz * (0.68 + 0.32 * k), collect)
        pitch = mix(pitch, 2 - dy * 6, collect)
        yaw = mix(yaw, dx * 7 + slide * 41 + (0.5 - deck) * 9, collect)
        roll = mix(roll, side * 10 * k + slide * 9 + 1.5, collect) + flutter * ((f.i % 3) - 1) * 13
      }
      const focus = layer === 0 ? weights[group].focus : 0
      const reveal = focus * zoom
      if (reveal > 0) {
        x = mix(x, 0, reveal)
        y = mix(y, (7.8 - time) * h * 0.05, reveal)
        z = mix(z, 0, reveal)
        width = mix(width, full, reveal)
        roll *= 1 - reveal
        pitch *= 1 - reveal
        yaw *= 1 - reveal
      }
      // Promote just the cover before the reveal, never resize it during zoom.
      const size = focus > 0 && time > 6.26 ? full : surface
      const style = f.node.style
      if (size !== f.surface) {
        f.surface = size
        style.width = size + 'px'
        style.height = size * 0.76 + 'px'
        style.marginLeft = -size / 2 + 'px'
        style.marginTop = -size * 0.38 + 'px'
        style.borderRadius = (13 * size) / surface + 'px'
      }
      f.distance = z
      style.transform = `translate3d(${x}px,${y}px,${z}px) rotateZ(${roll}deg) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${width / size})`
    }
    // Reorder only at actual depth crossings, never for subpixel z changes.
    sorted.sort((a, b) => a.distance - b.distance)
    for (let i = 0; i < sorted.length; i++) {
      const f = sorted[i]
      if (f.order !== i) {
        f.order = i
        f.node.style.zIndex = String(i + 1)
      }
    }
  }

  measure()
  const master = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    scrollTrigger: {
      trigger: root,
      pin: stage,
      start: 'top top',
      end: () => '+=' + stage.clientHeight * (reduce.matches ? 2.6 : 5.6),
      scrub: reduce.matches ? true : 0.12,
      onRefresh: measure,
    },
  })
  chapters.forEach((label, i) => master.addLabel(label, i * 2))
  master
    .to(camera, { time: 8, duration: 8, ease: 'none' }, 0)
    .to(frames, { gather: 1, duration: 1.22, stagger: 0.012 }, 0)
    .to(camera, { spin: 1, duration: 2.94 }, 0.57)
    .to(
      frames,
      {
        unfold: 1,
        duration: 1.03,
        stagger: (i: number) => (i % 3) * 0.12 + Math.floor(i / 3) * 0.02,
      },
      2.55,
    )
    .to(camera, { pan: 1, duration: 1.94 }, 3.1)
    .to(frames, { collect: 1, duration: 1.15, stagger: { amount: 0.32, from: 'end' } }, 4.32)
    .to(camera, { deck: 1, duration: 1.8 }, 5.35)
    .to(camera, { zoom: 1, duration: 1.45 }, 6.55)
  // Typography has its own short windows within the same scrubbed timeline.
  const ranges = [
    [0, 0, 0.12, 0.78],
    [1.05, 1.42, 2.42, 2.86],
    [3.15, 3.7, 4.49, 4.98],
    [5.08, 5.65, 6.53, 7.06],
    [7.12, 7.85, 8, 8],
  ]
  scenes.forEach((el, i) => {
    const [start, show, hide, end] = ranges[i]
    if (i)
      master.fromTo(el, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: show - start }, start)
    if (i < 4) master.to(el, { opacity: 0, y: -30, duration: end - hide }, hide)
  })
  master.to(find('.landscape-shade'), { opacity: 1, duration: 1.45 }, 6.55)
  // GSAP 3 exposes scrubDuration at runtime but omits it from its typings.
  const trigger = master.scrollTrigger! as ScrollTrigger & {
    scrubDuration: (seconds: number) => void
  }

  function tick(_t: number, elapsed: number) {
    if (document.hidden) return
    const time = camera.time
    const idle = time < 1.25 && !reduce.matches
    const moving = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.0005
    if (!idle && !moving && !dirty && time === previousTime) return
    const dt = Math.min(elapsed, 48) / 1000
    if (idle) seconds += dt
    if (moving) {
      const alpha = 1 - Math.exp(-dt * 11)
      pointer.x = mix(pointer.x, pointer.tx, alpha)
      pointer.y = mix(pointer.y, pointer.ty, alpha)
    }
    if (previousTime !== time) {
      previousTime = time
      setChapter(time < 0.85 ? 0 : time < 3 ? 1 : time < 5 ? 2 : time < 7.1 ? 3 : 4)
      progress.style.transform = 'scaleX(' + (0.05 + (time / 8) * 0.95) + ')'
    }
    draw()
    dirty = false
    if (focusAt === chapter && Math.abs(time - chapter * 2) < 0.14) {
      focusAt = -1
      const target =
        scenes[chapter].querySelector<HTMLElement>('.action,.city-link[aria-current]') ?? cue
      target.focus({ preventScroll: true })
    }
  }
  gsap.ticker.add(tick)
  tick(0, 0)

  function select(index: number) {
    setSelection(index)
    gsap.to(weights, {
      focus: (i: number) => (i === index ? 1 : 0),
      duration: reduce.matches ? 0 : 0.6,
      ease: 'power2.inOut',
      overwrite: true,
      onUpdate: () => {
        dirty = true
      },
    })
  }
  function move(e: PointerEvent) {
    if (reduce.matches || coarse.matches || e.pointerType !== 'mouse') return
    pointer.tx = (e.clientX / w) * 2 - 1
    pointer.ty = (e.clientY / h) * 2 - 1
    const card = (e.target as HTMLElement).closest<HTMLElement>('.postcard')
    cursor.classList.toggle('visible', !!card)
    if (card) {
      const city = card.dataset.city!
      if (cursorLabel.textContent !== city) cursorLabel.textContent = city
      cursor.style.transform = `translate3d(${Math.min(w - 165, e.clientX + 14)}px,${Math.min(h - 52, e.clientY + 14)}px,0)`
    }
  }
  function leave() {
    cursor.classList.remove('visible')
    pointer.tx = pointer.ty = 0
  }
  stage.addEventListener('pointermove', move, listen)
  stage.addEventListener('pointerleave', leave, listen)
  reduce.addEventListener(
    'change',
    () => {
      leave()
      trigger.scrubDuration(reduce.matches ? 0 : 0.12)
      trigger.refresh()
    },
    listen,
  )
  return {
    get scene() {
      return chapter
    },
    select,
    jump(index, keyboard) {
      focusAt = keyboard ? index : -1
      dirty = true
      const top =
        trigger.start +
        ((trigger.end - trigger.start) * master.labels[chapters[index]]) / master.duration()
      window.scrollTo({ top, behavior: reduce.matches ? 'instant' : 'smooth' })
    },
    destroy() {
      signal.abort()
      gsap.ticker.remove(tick)
      gsap.killTweensOf(weights)
      trigger.kill()
      master.kill()
    },
  }
}
