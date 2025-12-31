from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
import asyncio
from datetime import datetime
import json

app = FastAPI()

# اجازه دسترسی از فرانت‌اند
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # بعداً محدود می‌کنیم
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# تنظیمات زمان فعالیت (به راحتی تغییر بده)
START_HOUR = 20  # ساعت شروع (۲۰:۰۰)
END_HOUR = 24    # ساعت پایان (۲۴:۰۰)

# صف‌ها برای هر بازی (in-memory)
queues = {
    "Ocho": [],
    "Carrom": [],
    "Pool": [],
    "Bounce": [],
    "Table Soccer": [],
    "Bowling": [],
    "Ludo": [],
    "4 in a Row": [],
    "Skeeball": [],
    "Backgammon": [],
    "Dominoes": [],
    "Chess": [],
    "Sea Battle": [],
    "Dots & Boxes": [],
    "Legions": [],
    "Conquest": [],
    "Cup Pong": [],
    "Basketball": [],
    "Go Fish": [],
    "Bankroll": [],
    "Archery": [],
    "Mini Golf": [],
    "Brawlbots": [],
    "Match Monsters": []
}

# اتصالات فعال WebSocket
connections = {}  # key: plato_id (str), value: websocket

# کول‌داون ۵ دقیقه برای هر آیدی
cooldowns = {}  # key: plato_id, value: timestamp

def is_within_hours():
    now = datetime.now().hour
    if START_HOUR <= END_HOUR:
        return START_HOUR <= now < END_HOUR
    else:  # عبور از نیمه‌شب
        return now >= START_HOUR or now < END_HOUR

@app.get("/")
async def home():
    return HTMLResponse("<h1>Plato Matchmaking Backend Running!</h1>")

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    plato_id = None
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)

            if msg["type"] == "join":
                plato_id = msg["plato_id"].strip().lower()
                game = msg["game"]

                current_time = datetime.now()

                # چک کول‌داون
                if plato_id in cooldowns:
                    if (current_time - cooldowns[plato_id]).total_seconds() < 300:  # ۵ دقیقه
                        await websocket.send_text(json.dumps({"type": "error", "message": "لطفاً ۵ دقیقه صبر کنید"}))
                        continue

                # چک زمان فعالیت
                if not is_within_hours():
                    await websocket.send_text(json.dumps({"type": "closed"}))
                    continue

                # چک تکراری بودن آیدی
                if plato_id in connections:
                    await websocket.send_text(json.dumps({"type": "error", "message": "شما قبلاً جوین کرده‌اید"}))
                    continue

                connections[plato_id] = websocket

                # اگر کسی منتظر بود → مچ فوری
                if len(queues[game]) > 0:
                    opponent_id = queues[game].pop(0)
                    opponent_ws = connections.get(opponent_id)
                    # ارسال مچ به هر دو
                    await websocket.send_text(json.dumps({
                        "type": "matched",
                        "opponent_id": opponent_id.capitalize(),
                        "game": game
                    }))
                    await opponent_ws.send_text(json.dumps({
                        "type": "matched",
                        "opponent_id": plato_id.capitalize(),
                        "game": game
                    }))

                    # کول‌داون برای هر دو
                    cooldowns[plato_id] = current_time
                    cooldowns[opponent_id] = current_time

                    # پاک کردن اتصال خود کاربر
                    connections.pop(plato_id, None)

                else:
                    # اضافه شدن به صف
                    queues[game].append(plato_id)
                    await websocket.send_text(json.dumps({"type": "waiting"}))

                # آپدیت تعداد صف‌ها برای همه
                await broadcast_queue_counts()

    except WebSocketDisconnect:
        # پاک کردن در صورت قطع شدن
        if plato_id:
            for game_queue in queues.values():
                if plato_id in game_queue:
                    game_queue.remove(plato_id)
                    break
            connections.pop(plato_id, None)
            await broadcast_queue_counts()

async def broadcast_queue_counts():
    counts = {game: len(q) for game, q in queues.items()}
    for ws in list(connections.values()):
        try:
            await ws.send_text(json.dumps({"type": "queue_counts", "counts": counts}))
        except:
            pass