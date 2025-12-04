const nick = sessionStorage.getItem('dai_chat_nick')
const server = sessionStorage.getItem('dai_chat_server')
if (!nick || !server) location.href = '/'

const ws = new WebSocket(server + '/ws?nick=' + encodeURIComponent(nick))
const messagesEl = document.getElementById('messages')
const userListEl = document.getElementById('userList')
const inputEl = document.getElementById('input')
const sendBtn = document.getElementById('sendBtn')
const exitBtn = document.getElementById('exitBtn')
const emojiBar = document.getElementById('emojiBar')

const emojis = ['😀','😃','😄','😉','😊','😍','🤔','🙏','👍','💙','💣','🎬','🍀']
for (const e of emojis) {
  const b = document.createElement('button')
  b.className = 'emoji'
  b.textContent = e
  b.addEventListener('click', () => {
    inputEl.value += e
    inputEl.focus()
  })
  emojiBar.appendChild(b)
}

function addText(n, t) {
  const row = document.createElement('div')
  row.className = n === nick ? 'msg msg-self' : 'msg'
  const name = document.createElement('div')
  name.className = 'msg-name'
  name.textContent = n
  const bubble = document.createElement('div')
  bubble.className = 'msg-bubble'
  bubble.textContent = t
  row.appendChild(name)
  row.appendChild(bubble)
  messagesEl.appendChild(row)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function addSystem(t) {
  const s = document.createElement('div')
  s.className = 'sys'
  s.textContent = t
  messagesEl.appendChild(s)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function addMovie(n, url) {
  const row = document.createElement('div')
  row.className = n === nick ? 'msg msg-self' : 'msg'
  const name = document.createElement('div')
  name.className = 'msg-name'
  name.textContent = n
  const box = document.createElement('div')
  box.className = 'msg-bubble'
  const iframe = document.createElement('iframe')
  iframe.width = 400
  iframe.height = 400
  iframe.src = url
  iframe.allow = 'fullscreen'
  box.appendChild(iframe)
  row.appendChild(name)
  row.appendChild(box)
  messagesEl.appendChild(row)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function addMusic(n, data) {
  const row = document.createElement('div')
  row.className = n === nick ? 'msg msg-self' : 'msg'
  const name = document.createElement('div')
  name.className = 'msg-name'
  name.textContent = n
  const bubble = document.createElement('div')
  bubble.className = 'msg-bubble'
  const card = document.createElement('div')
  card.className = 'music-card'
  const audio = document.createElement('audio')
  audio.controls = false
  audio.preload = 'auto'
  const controls = document.createElement('div')
  controls.className = 'music-controls'
  const btnPrev = document.createElement('button')
  btnPrev.className = 'music-btn'
  btnPrev.textContent = '⏮'
  const btnPlay = document.createElement('button')
  btnPlay.className = 'music-btn'
  btnPlay.textContent = '▶️'
  const btnPause = document.createElement('button')
  btnPause.className = 'music-btn'
  btnPause.textContent = '⏸'
  const btnStop = document.createElement('button')
  btnStop.className = 'music-btn'
  btnStop.textContent = '⏹'
  const btnNext = document.createElement('button')
  btnNext.className = 'music-btn'
  btnNext.textContent = '⏭'
  const title = document.createElement('div')
  title.className = 'music-title'
  const info = document.createElement('div')
  info.className = 'music-info'
  const tracks = Array.isArray(data.tracks) ? data.tracks.slice() : []
  let idx = Math.max(0, Math.min(data.start || 0, tracks.length - 1))
  function setSrc() {
    if (!tracks.length) return
    audio.src = tracks[idx]
    title.textContent = '曲目 ' + (idx + 1) + ' / ' + tracks.length
    info.textContent = tracks[idx]
  }
  setSrc()
  btnPlay.addEventListener('click', () => { try { audio.play() } catch {} })
  btnPause.addEventListener('click', () => { try { audio.pause() } catch {} })
  btnStop.addEventListener('click', () => { try { audio.pause(); audio.currentTime = 0 } catch {} })
  btnPrev.addEventListener('click', () => { if (!tracks.length) return; idx = (idx - 1 + tracks.length) % tracks.length; setSrc(); try { audio.play() } catch {} })
  btnNext.addEventListener('click', () => { if (!tracks.length) return; idx = (idx + 1) % tracks.length; setSrc(); try { audio.play() } catch {} })
  controls.appendChild(btnPrev)
  controls.appendChild(btnPlay)
  controls.appendChild(btnPause)
  controls.appendChild(btnStop)
  controls.appendChild(btnNext)
  card.appendChild(title)
  card.appendChild(controls)
  card.appendChild(info)
  card.appendChild(audio)
  bubble.appendChild(card)
  row.appendChild(name)
  row.appendChild(bubble)
  messagesEl.appendChild(row)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function addNews(n, data) {
  const row = document.createElement('div')
  row.className = n === nick ? 'msg msg-self' : 'msg'
  const name = document.createElement('div')
  name.className = 'msg-name'
  name.textContent = n
  const bubble = document.createElement('div')
  bubble.className = 'msg-bubble'
  const card = document.createElement('div')
  card.className = 'news-card'
  const title = document.createElement('div')
  title.className = 'news-title'
  title.textContent = '新闻60s'
  const list = document.createElement('ul')
  list.className = 'news-list'
  const items = Array.isArray(data.items) ? data.items : []
  for (const it of items) {
    const li = document.createElement('li')
    const a = document.createElement('a')
    a.textContent = it.title || ''
    const link = (it.link || '').trim()
    if (link) { a.href = link; a.target = '_blank' } else { a.href = 'javascript:void(0)' }
    li.appendChild(a)
    list.appendChild(li)
  }
  const ts = document.createElement('div')
  ts.className = 'news-time'
  const dt = new Date((data.time || Date.now()) * 1000)
  ts.textContent = dt.toLocaleString()
  card.appendChild(title)
  card.appendChild(list)
  card.appendChild(ts)
  bubble.appendChild(card)
  row.appendChild(name)
  row.appendChild(bubble)
  messagesEl.appendChild(row)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function addWeather(n, w) {
  const row = document.createElement('div')
  row.className = n === nick ? 'msg msg-self' : 'msg'
  const name = document.createElement('div')
  name.className = 'msg-name'
  name.textContent = n
  const bubble = document.createElement('div')
  bubble.className = 'msg-bubble'
  const card = document.createElement('div')
  card.className = 'weather-card'
  const title = document.createElement('div')
  title.className = 'weather-title'
  title.textContent = (w.city || '四川') + ' · 今日天气'
  const temp = document.createElement('div')
  temp.className = 'weather-temp'
  temp.textContent = (w.temperature != null ? Math.round(w.temperature) + '°C' : '--')
  const grid = document.createElement('div')
  grid.className = 'weather-grid'
  const items = [
    ['湿度', w.humidity != null ? w.humidity + '%' : '--'],
    ['风速', w.wind_speed != null ? w.wind_speed + ' m/s' : '--'],
    ['降水', w.precipitation != null ? w.precipitation + ' mm' : '--'],
    ['时间', w.time || '—']
  ]
  for (const [k, v] of items) {
    const it = document.createElement('div')
    it.className = 'weather-item'
    const a = document.createElement('div')
    a.className = 'weather-key'
    a.textContent = k
    const b = document.createElement('div')
    b.className = 'weather-val'
    b.textContent = v
    it.appendChild(a); it.appendChild(b)
    grid.appendChild(it)
  }
  card.appendChild(title)
  card.appendChild(temp)
  card.appendChild(grid)
  bubble.appendChild(card)
  row.appendChild(name)
  row.appendChild(bubble)
  messagesEl.appendChild(row)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

ws.addEventListener('message', ev => {
  const data = JSON.parse(ev.data)
  if (data.type === 'text') addText(data.nick, data.text)
  else if (data.type === 'system') addSystem(data.text)
  else if (data.type === 'movie') addMovie(data.nick, data.url)
  else if (data.type === 'weather') { addWeather(data.nick, data); applyWeatherBackground(data) }
  else if (data.type === 'music') addMusic(data.nick, data)
  else if (data.type === 'news60') addNews(data.nick, data)
  else if (data.type === 'users') {
    userListEl.innerHTML = ''
    for (const u of data.list) {
      const li = document.createElement('li')
      li.textContent = u
      userListEl.appendChild(li)
    }
  }
})

ws.addEventListener('close', () => {
  alert('连接已关闭')
  location.href = '/'
})

sendBtn.addEventListener('click', () => {
  const t = inputEl.value.trim()
  if (!t) return
  ws.send(JSON.stringify({ type: 'text', text: t }))
  inputEl.value = ''
})

inputEl.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendBtn.click()
})

function wsToHttp(wsUrl) {
  if (wsUrl.startsWith('wss://')) return 'https://' + wsUrl.slice(6)
  if (wsUrl.startsWith('ws://')) return 'http://' + wsUrl.slice(5)
  return wsUrl
}

exitBtn.addEventListener('click', async () => {
  try { await fetch(wsToHttp(server) + '/api/logout', { method: 'POST' }) } catch {}
  try { ws.close() } catch {}
  location.href = '/'
})
function applyWeatherBackground(w) {
  const code = Number(w.code)
  let kind = 'cloudy'
  if (!isNaN(code)) {
    if (code === 0) kind = 'sunny'
    else if (code >= 1 && code <= 3) kind = 'cloudy'
    else if (code >= 45 && code <= 48) kind = 'fog'
    else if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67) || (code >= 80 && code <= 82)) kind = 'rainy'
    else if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) kind = 'snowy'
    else if (code >= 95 && code <= 99) kind = 'storm'
  }
  const body = document.body
  body.classList.remove('wx-sunny','wx-cloudy','wx-rainy','wx-snowy','wx-storm','wx-fog')
  body.classList.add('wx-' + kind)
}
