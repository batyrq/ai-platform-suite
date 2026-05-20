from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from database import AsyncSessionLocal
from models import StreamSession
import httpx
import json
import os
import time

router = APIRouter()


@router.websocket("/stream")
async def stream_websocket(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_json()
            prompt = data.get("prompt", "")
            api_key = data.get("api_key", os.getenv("GROQ_API_KEY", ""))

            if not api_key:
                await websocket.send_json({"error": "No API key provided"})
                continue

            full_response = ""
            token_count = 0
            start_time = time.time()

            async with httpx.AsyncClient(timeout=60.0) as client:
                async with client.stream(
                    "POST",
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "model": "llama-3.3-70b-versatile",
                        "messages": [{"role": "user", "content": prompt}],
                        "stream": True,
                        "max_tokens": 1024,
                    },
                ) as response:
                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            chunk = line[6:]
                            if chunk == "[DONE]":
                                break
                            try:
                                parsed = json.loads(chunk)
                                delta = parsed["choices"][0]["delta"].get("content", "")
                                if delta:
                                    full_response += delta
                                    token_count += 1
                                    elapsed = time.time() - start_time
                                    tokens_per_sec = token_count / elapsed if elapsed > 0 else 0
                                    await websocket.send_json(
                                        {
                                            "token": delta,
                                            "tokens_count": token_count,
                                            "tokens_per_sec": round(tokens_per_sec, 1),
                                        }
                                    )
                            except Exception:
                                continue

            async with AsyncSessionLocal() as db:
                session = StreamSession(prompt=prompt, response=full_response, tokens_count=token_count)
                db.add(session)
                await db.commit()

            await websocket.send_json({"done": True, "total_tokens": token_count})

    except WebSocketDisconnect:
        pass


@router.get("/history")
async def get_history():
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(StreamSession).order_by(StreamSession.created_at.desc()).limit(20)
        )
        sessions = result.scalars().all()
        return [
            {
                "id": s.id,
                "prompt": s.prompt,
                "response": s.response,
                "tokens_count": s.tokens_count,
                "created_at": s.created_at,
            }
            for s in sessions
        ]
