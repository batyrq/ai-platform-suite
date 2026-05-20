# AI Platform Suite

**8 AI tools in one platform** — experiment tracking, anomaly detection, object detection, recommendations, predictions, A/B testing, podcast analysis, and real-time AI streaming.

## Modules

| Module | Description | Tech |
|--------|-------------|------|
| 🧪 ML Experiment Tracker | Log runs, track metrics, compare experiments | PostgreSQL, Recharts |
| ⚡ Real-time AI Dashboard | Stream LLM responses token-by-token | WebSocket, Groq LLaMA 3.3 70B |
| 🔍 Anomaly Detection | Detect outliers in CSV data | Isolation Forest, Plotly |
| 👁️ Object Detection | Detect objects in images | YOLOv8, OpenCV |
| 🎙️ Podcast Analyzer | Transcribe + analyze podcasts | Groq Whisper, LLaMA 3.3 |
| 🎯 Recommendation System | Collaborative filtering | TruncatedSVD |
| 📈 Price Prediction | Regression with explainability | XGBoost, SHAP |
| ⚖️ A/B Testing | Statistical significance testing | scipy, t-test, Mann-Whitney |

## Quick Start (Docker)

```bash
# Clone and copy env
git clone https://github.com/batyrerdenov56/ai-platform-suite
cd ai-platform-suite
cp backend/.env.example backend/.env
# Edit backend/.env and add your GROQ_API_KEY

# Build and run
docker-compose up --build

# Open in browser
open http://localhost:3000
```

## Manual Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 16

### Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your DATABASE_URL and GROQ_API_KEY
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Opens on http://localhost:3000
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL async connection string | `postgresql+asyncpg://postgres:postgres@localhost:5432/aiplatform` |
| `GROQ_API_KEY` | Groq API key for LLaMA & Whisper | — |

> **Groq API Key**: Required for Real-time AI Dashboard and Podcast Analyzer. Get a free key at [console.groq.com](https://console.groq.com).

## Tech Stack

**Frontend**
- Next.js 14 (App Router, TypeScript)
- Tailwind CSS (dark theme)
- Recharts (charts), Plotly (via iframe)

**Backend**
- FastAPI (Python 3.11)
- SQLAlchemy async + asyncpg (PostgreSQL)
- WebSockets (streaming)

**ML/AI**
- scikit-learn (Isolation Forest, TruncatedSVD)
- XGBoost + SHAP (regression + explainability)
- ultralytics YOLOv8 (object detection)
- OpenCV (image processing)
- Groq API (LLaMA 3.3 70B, Whisper Large v3)
- scipy (statistical tests)

**Infrastructure**
- Docker + Docker Compose
- PostgreSQL 16

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/experiments` | GET, POST | List / create experiments |
| `/experiments/{id}/runs` | GET, POST | List / log runs |
| `/experiments/{id}/compare` | GET | Compare all runs |
| `/ws/stream` | WebSocket | Stream LLM tokens |
| `/ws/history` | GET | Last 20 sessions |
| `/anomaly/detect` | POST | Detect CSV anomalies |
| `/detection/detect` | POST | Run YOLOv8 on image |
| `/podcast/analyze` | POST | Transcribe + analyze audio |
| `/recommendations/upload` | POST | Train SVD on ratings CSV |
| `/recommendations/predict` | POST | Get top-N recommendations |
| `/recommendations/similar/{id}` | GET | Get similar items |
| `/prediction/train` | POST | Train XGBoost on CSV |
| `/prediction/predict` | POST | Predict + SHAP explain |
| `/abtest/analyze` | POST | Run A/B statistical test |

## License

MIT
