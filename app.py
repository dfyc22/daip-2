import json
import os
import sqlite3
import hashlib
import hmac
import time
import tornado.ioloop
import tornado.web
import tornado.websocket
import tornado.httpclient

clients = {}
db = sqlite3.connect("chat.db", check_same_thread=False)
db.execute("create table if not exists users(id integer primary key, username text unique, password_hash text, created_at text)")
db.commit()

def make_hash(p):
    salt = os.urandom(16).hex()
    h = hashlib.pbkdf2_hmac("sha256", p.encode(), bytes.fromhex(salt), 200000).hex()
    return salt + "$" + h

def verify_hash(p, stored):
    try:
        salt, h = stored.split("$")
        x = hashlib.pbkdf2_hmac("sha256", p.encode(), bytes.fromhex(salt), 200000).hex()
        return hmac.compare_digest(x, h)
    except Exception:
        return False

class IndexHandler(tornado.web.RequestHandler):
    def get(self):
        self.render("templates/login.html")

class ChatPageHandler(tornado.web.RequestHandler):
    def get(self):
        u = self.get_secure_cookie("user")
        if not u:
            self.redirect("/")
            return
        self.render("templates/chat.html")

class RegisterHandler(tornado.web.RequestHandler):
    def post(self):
        username = self.get_argument("username", "").strip()
        password = self.get_argument("password", "").strip()
        if not username or not password:
            self.set_header("Content-Type", "application/json")
            self.write(json.dumps({"ok": False, "msg": "参数无效"}))
            return
        cur = db.execute("select id from users where username=?", (username,))
        if cur.fetchone():
            self.set_header("Content-Type", "application/json")
            self.write(json.dumps({"ok": False, "msg": "用户名已存在"}))
            return
        ph = make_hash(password)
        db.execute("insert into users(username,password_hash,created_at) values(?,?,?)", (username, ph, str(int(time.time()))))
        db.commit()
        self.set_header("Content-Type", "application/json")
        self.write(json.dumps({"ok": True}))

class LoginHandler(tornado.web.RequestHandler):
    def post(self):
        username = self.get_argument("username", "").strip()
        password = self.get_argument("password", "").strip()
        self.set_header("Content-Type", "application/json")
        if not username or not password:
            self.write(json.dumps({"ok": False, "msg": "参数无效"}))
            return
        if username in clients:
            self.write(json.dumps({"ok": False, "msg": "用户已在线"}))
            return
        cur = db.execute("select password_hash from users where username=?", (username,))
        row = cur.fetchone()
        if not row or not verify_hash(password, row[0]):
            self.write(json.dumps({"ok": False, "msg": "用户名或密码错误"}))
            return
        self.set_secure_cookie("user", username)
        self.write(json.dumps({"ok": True}))

class LogoutHandler(tornado.web.RequestHandler):
    def post(self):
        self.clear_cookie("user")
        self.set_header("Content-Type", "application/json")
        self.write(json.dumps({"ok": True}))

class CheckNickHandler(tornado.web.RequestHandler):
    def set_default_headers(self):
        self.set_header("Access-Control-Allow-Origin", "*")
    def get(self):
        nick = self.get_argument("nick", "").strip()
        available = nick != "" and nick not in clients
        self.set_header("Content-Type", "application/json")
        self.write(json.dumps({"available": available}))

class WSHandler(tornado.websocket.WebSocketHandler):
    def check_origin(self, origin):
        return True
    def open(self):
        self.nick = self.get_argument("nick", "").strip()
        u = self.get_secure_cookie("user")
        if not u or u.decode() != self.nick or self.nick in clients:
            self.write_message(json.dumps({"type": "error", "message": "昵称不可用"}))
            self.close()
            return
        clients[self.nick] = self
        self.broadcast({"type": "system", "text": f"{self.nick} 加入了聊天室"})
        self.send_user_list()
    async def on_message(self, message):
        try:
            data = json.loads(message)
        except Exception:
            return
        if not isinstance(data, dict):
            return
        t = data.get("type")
        if t == "text":
            text = str(data.get("text", "")).strip()
            if text.startswith("@电影"):
                parts = text.split()
                url = parts[1] if len(parts) > 1 else ""
                if url:
                    embed = "https://jx.playerjy.com/?url=" + url
                    self.broadcast({"type": "movie", "nick": self.nick, "url": embed})
                else:
                    self.broadcast({"type": "text", "nick": self.nick, "text": text})
            elif text.startswith("@川小农"):
                self.broadcast({"type": "text", "nick": self.nick, "text": text})
                def reply():
                    self.broadcast({"type": "text", "nick": "川小农", "text": "功能占位，稍后接入大模型"})
                tornado.ioloop.IOLoop.current().call_later(0.5, reply)
            elif text.startswith("@天气"):
                try:
                    url = "https://api.open-meteo.com/v1/forecast?latitude=30.67&longitude=104.06&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&timezone=Asia%2FShanghai"
                    http = tornado.httpclient.AsyncHTTPClient()
                    resp = await http.fetch(url)
                    obj = json.loads(resp.body.decode())
                    cur = obj.get("current", {})
                    payload = {
                        "type": "weather",
                        "nick": self.nick,
                        "city": "四川·成都",
                        "temperature": cur.get("temperature_2m"),
                        "humidity": cur.get("relative_humidity_2m"),
                        "wind_speed": cur.get("wind_speed_10m"),
                        "precipitation": cur.get("precipitation"),
                        "code": cur.get("weather_code"),
                        "time": cur.get("time"),
                    }
                    self.broadcast(payload)
                except Exception:
                    self.broadcast({"type": "system", "text": "天气获取失败"})
            elif text.startswith("@音乐"):
                parts = text.split()
                tracks = []
                for u in parts[1:]:
                    if u.startswith("http://") or u.startswith("https://"):
                        tracks.append(u)
                if not tracks:
                    tracks = [
                        "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
                        "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
                        "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
                        "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
                    ]
                start = int(time.time()) % len(tracks)
                self.broadcast({"type": "music", "nick": self.nick, "tracks": tracks, "start": start})
            elif text.startswith("@新闻"):
                import random
                sources = [
                    "https://news.un.org/feed/subscribe/zh/news/all/rss.xml",
                    "https://feeds.bbci.co.uk/news/world/rss.xml",
                    "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
                ]
                items = []
                try:
                    http = tornado.httpclient.AsyncHTTPClient()
                    url = random.choice(sources)
                    resp = await http.fetch(url)
                    import xml.etree.ElementTree as ET
                    root = ET.fromstring(resp.body)
                    for it in root.findall('.//item'):
                        title_el = it.find('title')
                        link_el = it.find('link')
                        title = title_el.text if title_el is not None else ''
                        link = link_el.text if link_el is not None else ''
                        if title:
                            items.append({"title": title.strip(), "link": (link or '').strip()})
                except Exception:
                    sample = [
                        "科技公司发布新一代AI模型，效率提升显著",
                        "全球市场震荡，分析师建议关注长期基本面",
                        "冬季防疫提示发布，倡导科学出行与健康生活",
                        "新能源车销量创纪录，充电基础设施加速建设",
                        "教育数字化转型提速，多地推出智能课堂试点",
                        "四川文化旅游季启动，特色活动吸引各地游客",
                        "气候大会聚焦减排目标，国际合作进一步推进",
                        "本地社区志愿活动开展，提倡绿色环保意识",
                    ]
                    items = [{"title": t, "link": ""} for t in sample]
                random.shuffle(items)
                items = items[:8]
                self.broadcast({"type": "news60", "nick": self.nick, "items": items, "time": int(time.time())})
            else:
                self.broadcast({"type": "text", "nick": self.nick, "text": text})
    def on_close(self):
        if hasattr(self, "nick") and self.nick in clients:
            del clients[self.nick]
            self.broadcast({"type": "system", "text": f"{self.nick} 离开了聊天室"})
            self.send_user_list()
    def send_user_list(self):
        self.broadcast({"type": "users", "list": list(clients.keys())})
    def broadcast(self, data):
        msg = json.dumps(data)
        for c in list(clients.values()):
            try:
                c.write_message(msg)
            except Exception:
                pass

def make_app():
    return tornado.web.Application([
        (r"/", IndexHandler),
        (r"/chat", ChatPageHandler),
        (r"/api/register", RegisterHandler),
        (r"/api/login", LoginHandler),
        (r"/api/logout", LogoutHandler),
        (r"/api/check_nick", CheckNickHandler),
        (r"/ws", WSHandler),
    ], static_path="static", cookie_secret=os.urandom(32))

if __name__ == "__main__":
    app = make_app()
    app.listen(8888)
    tornado.ioloop.IOLoop.current().start()
