// The landing page's 3D stage: a printed statement whose table cells lift off
// the paper and settle into a workbook grid. Loaded lazily (three.js + gsap are
// dynamic imports), so nothing here runs during prerender.
import * as THREE from 'three'
import type { gsap as GsapType } from 'gsap'
import {
  COLS, ROWS, GHOST_ROWS, TOTAL, ROW_H, GAP, SPLITS,
  type SplitKey, type StageView,
} from './data'

type Gsap = typeof GsapType

const FONT = '"General Sans", "Inter", system-ui, sans-serif'
const PX = 128 // canvas pixels per world unit
const INK = '#151917'
const PAPER = '#f3f2ee'
const PAGE_W = 7.4
const PAGE_H = PAGE_W * 1.414
const TABLE_W = COLS.reduce((s, c) => s + c.w, 0)
const BODY_ROWS = ROWS.length
const TABLE_ROWS = BODY_ROWS + 1
const TABLE_TOP = 2.25 // y of the table's top edge on the page
const EXTRA_HEADERS = 2 // header copies used when a sheet is split into files
const N = TABLE_ROWS * COLS.length + EXTRA_HEADERS * COLS.length
const GRID_W = TABLE_W + (COLS.length - 1) * GAP
const GRID_H = TABLE_ROWS * ROW_H + (TABLE_ROWS - 1) * GAP
const LIFT = 0.65

const colX = (() => {
  const xs: number[] = []
  let x = -TABLE_W / 2
  for (const c of COLS) { xs.push(x + c.w / 2); x += c.w }
  return xs
})()
const gridColX = (() => {
  const xs: number[] = []
  let x = -GRID_W / 2
  for (const c of COLS) { xs.push(x + c.w / 2); x += c.w + GAP }
  return xs
})()

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.round(w)
  c.height = Math.round(h)
  return c
}

function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// One atlas holds the text of every cell; each instance samples its own rect.
function drawAtlas() {
  const s = 2
  const cw = TABLE_W * PX * s
  const rh = ROW_H * PX * s
  const c = canvas(cw, rh * TABLE_ROWS)
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, c.width, c.height)
  g.textBaseline = 'middle'
  const all = [COLS.map((col) => col.label), ...ROWS]
  all.forEach((row, r) => {
    let x = 0
    row.forEach((text, ci) => {
      const w = COLS[ci].w * PX * s
      g.fillStyle = INK
      g.font = `${r === 0 ? 600 : 450} ${Math.round(rh * 0.36)}px ${FONT}`
      const pad = rh * 0.28
      if (COLS[ci].align === 'right') {
        g.textAlign = 'right'
        g.fillText(text, x + w - pad, r * rh + rh / 2)
      } else {
        g.textAlign = 'left'
        g.fillText(text, x + pad, r * rh + rh / 2, w - pad * 1.4)
      }
      x += w
    })
  })
  return c
}

function drawPaper() {
  const s = 1.6
  const c = canvas(PAGE_W * PX * s, PAGE_H * PX * s)
  const g = c.getContext('2d')!
  const u = PX * s // pixels per world unit on this canvas
  const X = (wx: number) => (wx + PAGE_W / 2) * u
  const Y = (wy: number) => (PAGE_H / 2 - wy) * u
  g.fillStyle = PAPER
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = INK
  g.textBaseline = 'alphabetic'
  const left = -TABLE_W / 2
  const right = TABLE_W / 2

  g.font = `600 ${0.34 * u}px ${FONT}`
  g.fillText('Harbor Supplies Ltd.', X(left), Y(4.35))
  g.font = `400 ${0.2 * u}px ${FONT}`
  g.fillStyle = '#4a4d48'
  g.fillText('14 Dockside Road, Unit 3', X(left), Y(3.95))
  g.fillText('accounts@harborsupplies.example', X(left), Y(3.66))

  g.textAlign = 'right'
  g.fillStyle = INK
  g.font = `600 ${0.5 * u}px ${FONT}`
  g.fillText('Statement', X(right), Y(4.3))
  g.font = `400 ${0.2 * u}px ${FONT}`
  g.fillStyle = '#4a4d48'
  g.fillText('November 2026 · Account 40-1187', X(right), Y(3.92))

  g.fillStyle = INK
  g.fillRect(X(left), Y(TABLE_TOP + 0.24), TABLE_W * u, 0.025 * u)
  const tableBottom = TABLE_TOP - TABLE_ROWS * ROW_H
  g.fillRect(X(left), Y(tableBottom - 0.08), TABLE_W * u, 0.02 * u)

  g.font = `600 ${0.24 * u}px ${FONT}`
  g.fillText(`Total  ${TOTAL}`, X(right), Y(tableBottom - 0.55))
  g.textAlign = 'left'
  g.font = `400 ${0.18 * u}px ${FONT}`
  g.fillStyle = '#4a4d48'
  g.fillText('Payment due within 30 days of the statement date.', X(left), Y(-3.2))
  g.fillText('Bank transfer: Harbor Supplies Ltd. · Ref. 40-1187', X(left), Y(-3.5))
  g.textAlign = 'right'
  g.fillText('Page 1 of 3', X(right), Y(-4.6))
  return c
}

// The workbook chrome: grid-line colour behind the cells, column letters, row numbers.
function drawFrame(rows: number, firstRow: number, withLetters: boolean) {
  const s = 1.6
  const m = 0.42
  const w = GRID_W + m
  const h = rows * ROW_H + (rows - 1) * GAP + m
  const c = canvas(w * PX * s, h * PX * s)
  const g = c.getContext('2d')!
  const u = PX * s
  g.fillStyle = '#c3cec6'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#e9ede8'
  g.fillRect(0, 0, c.width, m * u)
  g.fillRect(0, 0, m * u, c.height)
  g.fillStyle = '#56625a'
  g.font = `500 ${0.17 * u}px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (withLetters) {
    let x = m
    COLS.forEach((col, i) => {
      g.fillText(String.fromCharCode(65 + i), (x + col.w / 2) * u, (m / 2) * u)
      x += col.w + GAP
    })
  }
  for (let r = 0; r < rows; r++) {
    g.fillText(String(firstRow + r), (m / 2) * u, (m + r * (ROW_H + GAP) + ROW_H / 2) * u)
  }
  return { canvas: c, w, h, m }
}

// Ghost sheets: other pages of the same statement, drawn flat into a texture.
function drawGhost(rows: string[][], firstRow: number, letters: boolean) {
  const f = drawFrame(rows.length, firstRow, letters)
  const g = f.canvas.getContext('2d')!
  const u = PX * 1.6
  g.textBaseline = 'middle'
  rows.forEach((row, r) => {
    let x = f.m
    row.forEach((text, ci) => {
      const w = COLS[ci].w
      const y = f.m + r * (ROW_H + GAP)
      g.fillStyle = r === 0 && firstRow === 1 ? '#d7ead9' : '#ffffff'
      g.fillRect(x * u, y * u, w * u, ROW_H * u)
      g.fillStyle = INK
      g.font = `${r === 0 && firstRow === 1 ? 600 : 450} ${ROW_H * 0.36 * u}px ${FONT}`
      const pad = ROW_H * 0.28
      g.textAlign = COLS[ci].align === 'right' ? 'right' : 'left'
      g.fillText(text, (COLS[ci].align === 'right' ? x + w - pad : x + pad) * u, (y + ROW_H / 2) * u, (w - pad * 1.4) * u)
      x += w + GAP
    })
  })
  return f
}

function drawTabs(labels: string[]) {
  const s = 1.6
  const w = GRID_W + 0.42
  const h = 0.42
  const c = canvas(w * PX * s, h * PX * s)
  const g = c.getContext('2d')!
  const u = PX * s
  g.fillStyle = '#e9ede8'
  g.fillRect(0, 0, c.width, c.height)
  g.font = `500 ${0.17 * u}px ${FONT}`
  g.textBaseline = 'middle'
  let x = 0.5
  labels.forEach((label, i) => {
    const tw = g.measureText(label).width / u + 0.4
    g.fillStyle = i === 0 ? '#ffffff' : '#e9ede8'
    g.fillRect(x * u, 0, tw * u, h * u)
    g.fillStyle = i === 0 ? '#17603f' : '#56625a'
    g.fillText(label, (x + 0.2) * u, (h / 2) * u)
    if (i === 0) g.fillRect(x * u, (h - 0.04) * u, tw * u, 0.04 * u)
    x += tw + 0.08
  })
  return { canvas: c, w, h }
}

function drawLabel(text: string) {
  const c = canvas(640, 96)
  const g = c.getContext('2d')!
  g.font = `600 52px ${FONT}`
  g.fillStyle = '#d4f490'
  g.textBaseline = 'middle'
  g.fillText(text, 4, 50)
  return c
}

function drawShadow() {
  const c = canvas(256, 256)
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128)
  grd.addColorStop(0, 'rgba(0,0,0,0.55)')
  grd.addColorStop(0.55, 'rgba(0,0,0,0.22)')
  grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  return c
}

export interface StageHandle {
  setView: (view: StageView) => void
  dispose: () => void
}

export async function createStage(
  container: HTMLElement,
  { gsap, reduced, initial }: { gsap: Gsap; reduced: boolean; initial: StageView },
): Promise<StageHandle> {
  try { await document.fonts.load(`600 40px "General Sans"`) } catch { /* fall back to system font */ }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200)
  camera.position.set(0, -1.6, 30)
  camera.lookAt(0, 0, 0)

  // rig: pointer parallax + idle float. doc: fitted scale. page: paper + cells, takes tilt/rotation.
  const rig = new THREE.Group()
  const doc = new THREE.Group()
  const page = new THREE.Group()
  rig.rotation.set(-0.38, 0.2, 0.04)
  scene.add(rig)
  rig.add(doc)
  doc.add(page)

  const disposables: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x }

  const shadowTex = track(texture(drawShadow()))
  const pageShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(PAGE_W * 1.5, PAGE_H * 1.25)),
    track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })),
  )
  pageShadow.position.set(0.5, -0.6, -0.4)
  page.add(pageShadow)

  const paperMat = track(new THREE.MeshBasicMaterial({ map: track(texture(drawPaper())), transparent: true, side: THREE.DoubleSide }))
  const paper = new THREE.Mesh(track(new THREE.PlaneGeometry(PAGE_W, PAGE_H)), paperMat)
  page.add(paper)

  // Workbook chrome behind the lifted cells.
  const frameInfo = drawFrame(TABLE_ROWS, 1, true)
  const frameMat = track(new THREE.MeshBasicMaterial({ map: track(texture(frameInfo.canvas)), transparent: true, opacity: 0, depthWrite: false }))
  const frame = new THREE.Mesh(track(new THREE.PlaneGeometry(frameInfo.w, frameInfo.h)), frameMat)
  frame.position.set(-frameInfo.m / 2, frameInfo.m / 2, LIFT - 0.03)
  frame.renderOrder = 1
  page.add(frame)

  const tabsMulti = track(texture(drawTabs(['Page 1', 'Page 2', 'Page 3']).canvas))
  const tabsSingle = track(texture(drawTabs(['Sheet 1']).canvas))
  const tabsInfo = drawTabs(['Sheet 1'])
  const tabsMat = track(new THREE.MeshBasicMaterial({ map: tabsMulti, transparent: true, opacity: 0, depthWrite: false }))
  const tabs = new THREE.Mesh(track(new THREE.PlaneGeometry(tabsInfo.w, tabsInfo.h)), tabsMat)
  tabs.position.set(-0.21, -GRID_H / 2 - tabsInfo.h / 2 - 0.02, LIFT - 0.03)
  tabs.renderOrder = 1
  page.add(tabs)

  const workShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(GRID_W * 1.5, GRID_H * 1.7)),
    track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false })),
  )
  workShadow.position.set(0.35, -0.5, 0.05)
  page.add(workShadow)

  // Two more pages of the statement, as worksheets behind the first.
  const ghosts = GHOST_ROWS.map((rows, i) => {
    const info = drawGhost([COLS.map((c) => c.label), ...rows], 1, false)
    const mat = track(new THREE.MeshBasicMaterial({ map: track(texture(info.canvas)), transparent: true, opacity: 0, depthWrite: false }))
    const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(info.w, info.h)), mat)
    mesh.position.set(-info.m / 2 + 0.3 * (i + 1), info.m / 2 + 0.3 * (i + 1), LIFT - 0.12 * (i + 1))
    mesh.renderOrder = 0
    page.add(mesh)
    return { mesh, mat, info }
  })

  // Labels naming the files a split produces.
  const labels = [0, 1, 2].map(() => {
    const c = drawLabel('')
    const tex = track(texture(c))
    const mat = track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false }))
    const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(2.5, 0.375)), mat)
    page.add(mesh)
    return { mesh, mat, tex, canvas: c }
  })

  // The cells.
  const atlas = track(texture(drawAtlas()))
  const cellMat = track(new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide }))
  cellMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aUvRect;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = uv * aUvRect.zw + aUvRect.xy;\n#endif')
  }
  const cellGeo = track(new THREE.PlaneGeometry(1, 1))
  const uvRects = new Float32Array(N * 4)
  const cellSource: { row: number; col: number }[] = []
  for (let i = 0; i < N; i++) {
    const isExtra = i >= TABLE_ROWS * COLS.length
    const row = isExtra ? 0 : Math.floor(i / COLS.length)
    const col = i % COLS.length
    cellSource.push({ row, col })
    let u0 = 0
    for (let c = 0; c < col; c++) u0 += COLS[c].w
    uvRects.set([u0 / TABLE_W, 1 - (row + 1) / TABLE_ROWS, COLS[col].w / TABLE_W, 1 / TABLE_ROWS], i * 4)
  }
  cellGeo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4))
  const cells = new THREE.InstancedMesh(cellGeo, cellMat, N)
  cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  cells.renderOrder = 2
  page.add(cells)

  // Per instance: x, y, z, sx, sy, r, g, b
  const STRIDE = 8
  const from = new Float32Array(N * STRIDE)
  const to = new Float32Array(N * STRIDE)
  const cur = new Float32Array(N * STRIDE)
  const delays = new Float32Array(N)
  const hop = new Float32Array(N)
  const color = new THREE.Color()
  const mtx = new THREE.Matrix4()
  const pos = new THREE.Vector3()
  const scl = new THREE.Vector3()
  const quat = new THREE.Quaternion()

  const put = (arr: Float32Array, i: number, x: number, y: number, z: number, sx: number, sy: number, hex: string) => {
    color.set(hex)
    arr.set([x, y, z, sx, sy, color.r, color.g, color.b], i * STRIDE)
  }

  function layout(view: StageView, out: Float32Array) {
    for (let i = 0; i < N; i++) {
      const { row, col } = cellSource[i]
      const extra = i >= TABLE_ROWS * COLS.length
      const w = COLS[col].w
      if (view.kind === 'pdf') {
        const y = TABLE_TOP - row * ROW_H - ROW_H / 2
        if (extra) put(out, i, colX[col], TABLE_TOP - ROW_H / 2, 0.004, 0.0001, 0.0001, PAPER)
        else put(out, i, colX[col], y, 0.004, w, ROW_H, PAPER)
        delays[i] = 0
      } else if (view.kind === 'grid') {
        const y = GRID_H / 2 - row * (ROW_H + GAP) - ROW_H / 2
        if (extra) put(out, i, gridColX[col], GRID_H / 2 - ROW_H / 2, LIFT, 0.0001, 0.0001, '#ffffff')
        else put(out, i, gridColX[col], y, LIFT, w, ROW_H, row === 0 ? '#d7ead9' : '#ffffff')
        delays[i] = extra ? 0 : (row / TABLE_ROWS) * 0.75 + (col / COLS.length) * 0.25
      } else {
        const split = SPLITS[view.by]
        // Stack the groups top to bottom, each with its own header row.
        const rowsTotal = split.groups.reduce((s, gr) => s + gr.rows.length + 1, 0)
        const gapBetween = 0.7
        const height = rowsTotal * ROW_H + (rowsTotal - split.groups.length) * GAP + (split.groups.length - 1) * gapBetween
        let cursor = height / 2
        const placed = new Map<number, { y: number; g: number }>()
        split.groups.forEach((gr, gi) => {
          placed.set(-1 - gi, { y: cursor - ROW_H / 2, g: gi })
          cursor -= ROW_H + GAP
          gr.rows.forEach((r) => { placed.set(r + 1, { y: cursor - ROW_H / 2, g: gi }); cursor -= ROW_H + GAP })
          cursor += GAP - gapBetween
        })
        let key: number
        if (extra) key = -2 - Math.floor((i - TABLE_ROWS * COLS.length) / COLS.length)
        else key = row === 0 ? -1 : row
        const spot = placed.get(key)
        if (!spot) {
          put(out, i, gridColX[col], 0, LIFT, 0.0001, 0.0001, '#ffffff')
        } else {
          const tint = split.groups[spot.g].tint
          const isHead = key < 0
          put(out, i, gridColX[col] + spot.g * 0.28, spot.y, LIFT + spot.g * 0.12, w, ROW_H, isHead ? tint[0] : tint[1])
        }
        delays[i] = spot ? (spot.g / 3) * 0.6 + (col / COLS.length) * 0.3 : 0
      }
      hop[i] = view.kind === 'pdf' ? 0 : 0.8
    }
  }

  function apply(t: number) {
    const spread = 0.9
    for (let i = 0; i < N; i++) {
      const local = Math.min(1, Math.max(0, (t * (1 + spread) - delays[i] * spread)))
      const e = easeInOut(local)
      const o = i * STRIDE
      for (let k = 0; k < STRIDE; k++) cur[o + k] = from[o + k] + (to[o + k] - from[o + k]) * e
      pos.set(cur[o], cur[o + 1], cur[o + 2] + Math.sin(local * Math.PI) * hop[i])
      scl.set(Math.max(cur[o + 3], 0.0001), Math.max(cur[o + 4], 0.0001), 1)
      mtx.compose(pos, quat, scl)
      cells.setMatrixAt(i, mtx)
      color.setRGB(cur[o + 5], cur[o + 6], cur[o + 7])
      cells.setColorAt(i, color)
    }
    cells.instanceMatrix.needsUpdate = true
    if (cells.instanceColor) cells.instanceColor.needsUpdate = true
  }

  // Fitting: scale the doc so the current content fills the stage.
  let aspect = 1
  const visible = () => {
    const h = 2 * camera.position.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    return { w: h * aspect, h }
  }
  function fitFor(view: StageView) {
    let w: number
    let h: number
    if (view.kind === 'pdf') {
      const r = THREE.MathUtils.degToRad(view.rotation + view.tilt)
      w = Math.abs(Math.cos(r)) * PAGE_W + Math.abs(Math.sin(r)) * PAGE_H
      h = Math.abs(Math.sin(r)) * PAGE_W + Math.abs(Math.cos(r)) * PAGE_H
    } else if (view.kind === 'grid') {
      w = GRID_W + 1.4
      h = view.sheets === 'single' ? GRID_H * 2.95 + 1 : GRID_H + 2.2
    } else {
      w = GRID_W + 1.6
      h = GRID_H + 3.6
    }
    const v = visible()
    const fill = aspect < 1 ? 0.84 : 0.72
    return Math.min(v.w * fill / w, v.h * fill / h)
  }

  // A newer view always wins over tweens still running (or waiting) from an older one.
  const tween = (target: object, vars: Record<string, unknown>) => gsap.to(target, { ...vars, overwrite: true })
  const progress = { t: 1 }
  let currentView = initial
  let layoutKey = ''
  const keyOf = (v: StageView) => (v.kind === 'split' ? `split:${v.by}` : v.kind)
  const dur = (s: number) => (reduced ? 0 : s)

  function setLabels(view: StageView) {
    if (view.kind !== 'split') {
      labels.forEach((l) => tween(l.mat, { opacity: 0, duration: dur(0.3) }))
      return
    }
    const split = SPLITS[view.by]
    let cursor = 0
    const rowsTotal = split.groups.reduce((s, gr) => s + gr.rows.length + 1, 0)
    const height = rowsTotal * ROW_H + (rowsTotal - split.groups.length) * GAP + (split.groups.length - 1) * 0.7
    cursor = height / 2
    labels.forEach((l, i) => {
      const gr = split.groups[i]
      if (!gr) { tween(l.mat, { opacity: 0, duration: dur(0.3) }); return }
      const g = l.canvas.getContext('2d')!
      g.clearRect(0, 0, l.canvas.width, l.canvas.height)
      g.font = `600 52px ${FONT}`
      g.fillStyle = '#d4f490'
      g.textBaseline = 'middle'
      g.fillText(gr.file, 4, 50)
      l.tex.needsUpdate = true
      l.mesh.position.set(-GRID_W / 2 + 1.25 + i * 0.28, cursor + 0.32, LIFT + i * 0.12)
      cursor -= (gr.rows.length + 1) * (ROW_H + GAP) - GAP + 0.7
      tween(l.mat, { opacity: 1, duration: dur(0.5), delay: dur(0.6 + i * 0.12) })
    })
  }

  function setView(view: StageView) {
    const key = keyOf(view)
    const isGrid = view.kind === 'grid'
    const isSplit = view.kind === 'split'
    const isPdf = view.kind === 'pdf'

    if (key !== layoutKey) {
      layoutKey = key
      from.set(cur)
      layout(view, to)
      gsap.killTweensOf(progress)
      progress.t = 0
      if (reduced) { progress.t = 1; apply(1) }
      else gsap.to(progress, { t: 1, duration: 1.7, ease: 'none', onUpdate: () => apply(progress.t) })
    }

    const rot = isPdf ? THREE.MathUtils.degToRad(view.tilt + view.rotation) : 0
    tween(page.rotation, { z: rot, duration: dur(isPdf ? 0.9 : 1.2), ease: 'power3.inOut' })
    tween(paperMat, { opacity: isPdf ? 1 : 0, duration: dur(isPdf ? 0.6 : 1.1), delay: dur(isPdf ? 0 : 0.5), ease: 'power2.out' })
    tween(page.position, { z: isPdf ? 0 : -0.2, duration: dur(1.2), ease: 'power3.inOut' })
    tween(pageShadow.material as THREE.MeshBasicMaterial, { opacity: isPdf ? 1 : 0, duration: dur(0.8) })
    tween(frameMat, { opacity: isGrid ? 1 : 0, duration: dur(0.7), delay: dur(isGrid ? 0.9 : 0) })
    tween(workShadow.material as THREE.MeshBasicMaterial, { opacity: isGrid || isSplit ? 0.9 : 0, duration: dur(0.9), delay: dur(0.6) })
    tabsMat.map = isGrid && view.sheets === 'single' ? tabsSingle : tabsMulti
    tabsMat.needsUpdate = true
    tween(tabsMat, { opacity: isGrid ? 1 : 0, duration: dur(0.6), delay: dur(isGrid ? 1.1 : 0) })
    const sheetBottom = isGrid && view.sheets === 'single' ? -GRID_H / 2 - 2 * (GRID_H - ROW_H - GAP) : -GRID_H / 2
    tween(tabs.position, { y: sheetBottom - tabsInfo.h / 2 - 0.02, duration: dur(1.1), ease: 'power3.inOut', delay: dur(0.4) })

    const single = isGrid && view.sheets === 'single'
    ghosts.forEach((gh, i) => {
      const n = i + 1
      const target = single
        // Below the first sheet with its header tucked behind the rows above: one long sheet.
        ? { x: -gh.info.m / 2, y: -GRID_H / 2 - (n - 1) * (GRID_H - ROW_H - GAP) + gh.info.m + ROW_H + GAP - gh.info.h / 2, z: LIFT - 0.05 - 0.01 * n }
        : { x: -gh.info.m / 2 + 0.32 * n, y: gh.info.m / 2 + 0.32 * n, z: LIFT - 0.14 * n }
      tween(gh.mesh.position, { ...target, duration: dur(1.1), ease: 'power3.inOut', delay: dur(isGrid ? 0.4 : 0) })
      tween(gh.mat, { opacity: isGrid ? 1 : 0, duration: dur(0.6), delay: dur(isGrid ? 1 + i * 0.12 : 0) })
    })
    setLabels(view)
    tween(doc.scale, { x: fitFor(view), y: fitFor(view), z: fitFor(view), duration: dur(1.3), ease: 'power3.inOut' })
    currentView = view
  }

  // Start from the given view, fully formed.
  layout(initial, to)
  cur.set(to)
  from.set(to)
  layoutKey = keyOf(initial)
  apply(1)

  // Sizing.
  const resize = () => {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    aspect = w / h
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    const s = fitFor(currentView)
    doc.scale.set(s, s, s)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(container)
  resize()
  setView(initial)

  // Pointer parallax and idle float.
  const pointer = { x: 0, y: 0 }
  const onPointer = (e: PointerEvent) => {
    const r = container.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2
    pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2
  }
  if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true })

  let running = false
  let raf = 0
  const timer = new THREE.Timer()
  const frameLoop = () => {
    raf = requestAnimationFrame(frameLoop)
    timer.update()
    const t = timer.getElapsed()
    if (!reduced) {
      rig.rotation.y += (0.2 + pointer.x * 0.12 - rig.rotation.y) * 0.05
      rig.rotation.x += (-0.38 + pointer.y * 0.08 - rig.rotation.x) * 0.05
      rig.position.y = Math.sin(t * 0.7) * 0.12
    }
    renderer.render(scene, camera)
  }
  const start = () => { if (!running) { running = true; frameLoop() } }
  const stop = () => { running = false; cancelAnimationFrame(raf) }
  let inView = true
  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    if (inView && !document.hidden) start(); else stop()
  })
  io.observe(container)
  const onVisibility = () => { if (document.hidden) stop(); else if (inView) start() }
  document.addEventListener('visibilitychange', onVisibility)
  start()

  return {
    setView,
    dispose() {
      stop()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onPointer)
      gsap.killTweensOf(progress)
      disposables.forEach((d) => d.dispose())
      cells.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

export type { SplitKey, StageView }
