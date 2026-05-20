from fastapi import APIRouter, UploadFile, File, HTTPException
import httpx
import os
import json

router = APIRouter()


@router.post("/analyze")
async def analyze_podcast(file: UploadFile = File(...)):
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured")

    content = await file.read()
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 25MB)")

    async with httpx.AsyncClient(timeout=180.0) as client:
        transcribe_response = await client.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {api_key}"},
            files={"file": (file.filename, content, file.content_type)},
            data={"model": "whisper-large-v3", "response_format": "verbose_json"},
        )
        if transcribe_response.status_code != 200:
            raise HTTPException(status_code=500, detail=f"Transcription failed: {transcribe_response.text}")

        transcript_data = transcribe_response.json()
        transcript = transcript_data.get("text", "")
        duration = transcript_data.get("duration", 0)

        analysis_prompt = f"""Analyze this podcast transcript and return a JSON object with exactly these keys:
{{
  "chapters": [{{"title": "string", "start_time": "string", "summary": "string"}}],
  "key_insights": ["string"],
  "top_quotes": ["string"],
  "topics": ["string"],
  "sentiment_arc": [{{"minute": 0, "sentiment_score": 0.0}}]
}}

Rules:
- sentiment_score must be between -1.0 and 1.0
- Create one sentiment data point per minute of content (estimate minutes from content)
- Provide 3-5 chapters, 5 key insights, 3 top quotes, 5-8 topics

Transcript:
{transcript[:8000]}"""

        analyze_response = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": "llama-3.3-70b-versatile",
                "messages": [{"role": "user", "content": analysis_prompt}],
                "max_tokens": 2048,
                "response_format": {"type": "json_object"},
            },
        )
        if analyze_response.status_code != 200:
            raise HTTPException(status_code=500, detail="Analysis failed")

        analysis = json.loads(analyze_response.json()["choices"][0]["message"]["content"])

        return {"transcript": transcript, "duration": duration, **analysis}
