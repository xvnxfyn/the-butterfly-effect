# 🦋 The Butterfly Effect Tracker

> *"The flapping of a butterfly's wings in Brazil can set off a tornado in Texas."*

A web app to track small decisions and visualize their ripple effects over time — built with Flask, PostgreSQL, Docker, and deployed on AWS.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python Flask |
| Database | PostgreSQL + SQLAlchemy |
| Frontend | Jinja2 + Vanilla JS |
| Container | Docker + docker-compose |
| CI/CD | GitHub Actions |
| Cloud | AWS EC2 |
| Orchestration | Kubernetes (EKS) |

---

## Features

- 🌱 **Plant Seeds** — record small decisions as nodes
- 🔗 **Connect Effects** — link decisions to their ripple effects
- 🖱️ **Drag & Drop** — rearrange nodes on the interactive canvas
- 🎬 **Replay Timeline** — watch your decisions unfold chronologically
- 🔍 **Filter Paths** — view by positive, negative, or neutral nodes
- 📋 **History View** — timeline of all recorded decisions
- 🌿 **Node Detail** — deep dive into a single decision's impact tree

---

## Quick Start (Local)

```bash
# 1. Clone repository
git clone https://github.com/YOUR_USERNAME/butterfly-effect.git
cd butterfly-effect

# 2. Copy environment file
cp .env.example .env

# 3. Run with Docker
docker compose up --build

# 4. Open browser
open http://localhost:5000
```

---

## Development (without Docker)

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set env vars
export DATABASE_URL=sqlite:///butterfly.db
export SECRET_KEY=dev-key

# Run migrations & start
flask db init
flask db migrate -m "initial"
flask db upgrade
python run.py
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/nodes` | Get all nodes |
| POST | `/api/nodes` | Create a new node |
| GET | `/api/nodes/:id` | Get single node with connections |
| PUT | `/api/nodes/:id` | Update node (title, position, type) |
| DELETE | `/api/nodes/:id` | Delete node |
| GET | `/api/connections` | Get all connections |
| POST | `/api/connections` | Create connection between nodes |
| DELETE | `/api/connections/:id` | Delete a connection |
| GET | `/api/stats` | Get counts by node type |

---

## Deployment

### AWS EC2

```bash
# On your EC2 instance
git clone https://github.com/YOUR_USERNAME/butterfly-effect.git
cd butterfly-effect
cp .env.example .env   # edit with production values
docker compose up -d
```

### Kubernetes (EKS)

```bash
# Create secrets
kubectl create secret generic butterfly-secrets \
  --from-literal=database-url=YOUR_DB_URL \
  --from-literal=secret-key=YOUR_SECRET_KEY

# Apply manifests
kubectl apply -f k8s/deployment.yaml
```

---

## GitHub Actions Secrets Required

| Secret | Description |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token |
| `EC2_HOST` | EC2 public IP address |
| `EC2_USER` | EC2 username (usually `ubuntu` or `ec2-user`) |
| `EC2_SSH_KEY` | EC2 private SSH key |

---

## Project Structure

```
butterfly-effect/
├── app/
│   ├── __init__.py       # App factory
│   ├── models.py         # Node & Connection models
│   ├── routes.py         # All routes & API endpoints
│   ├── templates/        # Jinja2 HTML templates
│   │   ├── base.html
│   │   ├── landing.html
│   │   ├── dashboard.html
│   │   ├── history.html
│   │   └── node_detail.html
│   └── static/
│       ├── css/main.css  # All styles
│       └── js/dashboard.js  # Canvas interactivity
├── k8s/
│   └── deployment.yaml   # Kubernetes manifests
├── .github/
│   └── workflows/
│       └── ci-cd.yml     # GitHub Actions pipeline
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── run.py
└── README.md
```

---

*Tugas Cloud Computing — The Butterfly Effect Tracker*
