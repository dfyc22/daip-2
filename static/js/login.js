const usernameInput = document.getElementById('username')
const passwordInput = document.getElementById('password')
const serverSelect = document.getElementById('server')
const loginBtn = document.getElementById('loginBtn')
const registerBtn = document.getElementById('registerBtn')
const loginMsg = document.getElementById('loginMsg')

async function loadServers() {
  try {
    const res = await fetch('/static/config.json')
    const cfg = await res.json()
    const list = cfg.servers || []
    serverSelect.innerHTML = ''
    for (const s of list) {
      const opt = document.createElement('option')
      opt.value = s.ws
      opt.textContent = s.name + ' (' + s.ws + ')'
      serverSelect.appendChild(opt)
    }
  } catch (e) {
    const opt = document.createElement('option')
    opt.value = 'ws://localhost:8888'
    opt.textContent = '本地服务器 (ws://localhost:8888)'
    serverSelect.appendChild(opt)
  }
}

function wsToHttp(wsUrl) {
  if (wsUrl.startsWith('wss://')) return 'https://' + wsUrl.slice(6)
  if (wsUrl.startsWith('ws://')) return 'http://' + wsUrl.slice(5)
  return wsUrl
}

async function postForm(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data)
  })
  return res.json()
}

loginBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim()
  const password = passwordInput.value
  const server = serverSelect.value
  loginMsg.textContent = ''
  if (!username || !password) { loginMsg.textContent = '请输入用户名和密码'; return }
  try {
    const httpBase = wsToHttp(server)
    const data = await postForm(httpBase + '/api/login', { username, password })
    if (!data.ok) { loginMsg.textContent = data.msg || '登录失败'; return }
    sessionStorage.setItem('dai_chat_nick', username)
    sessionStorage.setItem('dai_chat_server', server)
    location.href = '/chat'
  } catch (e) { loginMsg.textContent = '服务器不可用' }
})

registerBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim()
  const password = passwordInput.value
  const server = serverSelect.value
  loginMsg.textContent = ''
  if (!username || !password) { loginMsg.textContent = '请输入用户名和密码'; return }
  try {
    const httpBase = wsToHttp(server)
    const r = await postForm(httpBase + '/api/register', { username, password })
    if (!r.ok) { loginMsg.textContent = r.msg || '注册失败'; return }
    const l = await postForm(httpBase + '/api/login', { username, password })
    if (!l.ok) { loginMsg.textContent = l.msg || '登录失败'; return }
    sessionStorage.setItem('dai_chat_nick', username)
    sessionStorage.setItem('dai_chat_server', server)
    location.href = '/chat'
  } catch (e) { loginMsg.textContent = '服务器不可用' }
})

loadServers()
