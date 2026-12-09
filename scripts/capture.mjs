// Screenshots every screen at four widths and records layout and console problems.
// Usage: npm run build && node scripts/capture.mjs <outDir> [light|dark]
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [out, theme = 'dark'] = process.argv.slice(2)
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = 'http://localhost:4180/Hrada_/'
const ROUTES = ['', 'dashboard', 'employees', 'employees/emp-01', 'recruit', 'team-matching', 'learning', 'tracking', 'insights', 'not-authorized']
const WIDTHS = [390, 820, 1440, 1920]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(out, { recursive: true })

const server = spawn('npx', ['vite', 'preview', '--port', '4180', '--strictPort'], { stdio: 'ignore', detached: true })
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--remote-debugging-port=9340', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cap-'))}`, 'about:blank'], { stdio: 'ignore' })
try {
  let page
  for (let i = 0; i < 40 && !page; i++) {
    await wait(250)
    page = await fetch('http://127.0.0.1:9340/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null)
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  let errors = []
  const pending = new Map()
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text)
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(String(m.params.args[0]?.value))
    pending.get(m.id)?.(m.result)
  }
  const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const run = (expression) => send('Runtime.evaluate', { expression, returnByValue: true }).then((r) => r.result.value)
  await send('Runtime.enable')
  // Charts draw in over time; without motion the screenshot shows the finished state.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  const report = []
  for (const width of WIDTHS) {
    const touch = width < 1024
    await send('Emulation.setDeviceMetricsOverride', { width, height: touch ? 844 : 960, deviceScaleFactor: 1, mobile: touch })
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch })
    for (const route of ROUTES) {
      await send('Page.navigate', { url: BASE })
      await wait(500)
      const session = route === '' ? null : { role: 'HR', managerDepartment: null, employeeId: null }
      await run(`localStorage.clear(); ${session ? `localStorage.setItem('hrada-session', JSON.stringify({ state: ${JSON.stringify(session)}, version: 0 }));` : ''} localStorage.setItem('hrada-theme', JSON.stringify({ state: { theme: '${theme}' }, version: 0 }))`)
      errors = []
      await send('Page.navigate', { url: `${BASE}?r=${Math.random()}#/${route}` })
      await wait(3000)
      const facts = await run(`({
        overflowX: document.documentElement.scrollWidth - innerWidth,
        smallTargets: [...document.querySelectorAll('a,button,input,select,[role=button]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.width < 44 || b.height < 44) }).length,
        title: document.title,
        height: Math.min(document.documentElement.scrollHeight, 4000),
      })`)
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: facts.height, scale: 1 } })
      const name = `${(route || 'entry').replaceAll('/', '-')}-${width}-${theme}.png`
      writeFileSync(join(out, name), Buffer.from(shot.data, 'base64'))
      report.push({ route: route || 'entry', width, theme, ...facts, errors: [...errors] })
    }
  }
  writeFileSync(join(out, `report-${theme}.json`), JSON.stringify(report, null, 2))
  console.log(`captured ${report.length} screens; overflow on ${report.filter((r) => r.overflowX > 0).length}; errors on ${report.filter((r) => r.errors.length).length}`)
  ws.close()
} finally {
  chrome.kill()
  process.kill(-server.pid)
}
