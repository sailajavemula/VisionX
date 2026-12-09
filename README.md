# VisionX – AI Visual Object Detection & Analytics Platform

**VisionX** is a full-stack Computer Vision web application built with **Ultralytics YOLO26n (yolo26n.pt)**, **OpenCV**, **FastAPI**, and a responsive dark navy, electric blue, and purple **HTML/CSS/JavaScript** dashboard. It detects and localizes multiple objects in uploaded images, renders annotated bounding boxes, visualizes real-time analytics, and persists detection history.

---

## Table of Contents

- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [Running the Application](#running-the-application)
- [API Endpoints](#api-endpoints)
- [Configuration](#configuration)
- [Screenshots](#screenshots)

---

## Key Features

### 1. Overview Dashboard
- Platform hero overview with quick navigation to **Detection Studio** and **AI Analytics**.
- Live session telemetry KPIs (**Session Scans Run**, **Session Objects Found**, **Session Unique Classes**, **Last Processing Speed**).
- **Latest Detection Snapshot** previewing the most recent YOLO inference result.

### 2. Detection Studio
- Drag-and-drop and file picker upload supporting **JPG**, **JPEG**, and **PNG** images (up to **15 MB**).
- Instant pre-detection image preview with resolution and file size metadata, plus automatic client-side optimization for oversized photos (`> 1600px`).
- Interactive **Confidence Threshold** slider (`5%`–`95%`, default `25%`).
- Real-time object detection using the pretrained **YOLO26n (`yolo26n.pt`)** model, integrated with OpenCV for image processing and annotation.
- OpenCV-annotated output image with color-coded bounding boxes, class labels, and confidence percentages, plus one-click **Open / Save** download.
- **Object Breakdown** table showing object index, class name, confidence progress bar, bounding box `[x1, y1, x2, y2]` coordinates, and pixel dimensions, plus **Reset / Clear**.

### 3. AI Analytics
- Dynamically generated from actual YOLO detection outputs (no hardcoded or fabricated data).
- Scope toggle between **Latest Scan** and **Session Total**.
- Interactive **Chart.js** visualizations:
  - **Object Distribution Doughnut Chart**
  - **Confidence Score Visualization Bar Chart** with High ($\ge 75\%$), Mid ($45\text{–}74\%$), and Low ($< 45\%$) tier counts
  - **Detection Frequency by Class Horizontal Bar Chart**
- **Detection Summary** panel and **Most Frequently Detected Objects** leaderboard.

### 4. Detection History
- Automatically persists every successful detection on the backend (`backend/history/history.json`), linking stored original images (`backend/uploads/`) and annotated outputs (`backend/outputs/`).
- Displays history cards with thumbnails, timestamps, object counts, confidence thresholds, and class chips.
- Search by filename or object class, filter by object class or date, **Reopen** previous detections in Detection Studio, jump directly to their **Analytics**, or **Delete** single/all records with automatic file cleanup.
  
### 5. Image Comparison

- Before-and-after image comparison to visually inspect the original uploaded image alongside the YOLO26n annotated detection output.
- Side-by-side visualization for easy comparison of detected objects and bounding boxes.

### 6. PDF Detection Reports

- Generate and download PDF reports containing detection results.
- Includes the original image, annotated detection image, detected object names, object counts, and confidence scores.
  
### 7. System & Settings
- Live backend health monitoring (`GET /health`) in the sidebar footer and **Settings** page showing the active model, API endpoints, and upload limits.

---

## Technology Stack

| Layer | Technologies |
|------|--------------|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Chart.js v4 |
| **Backend** | Python 3.13, FastAPI, Uvicorn, Pydantic |
| **AI Model** | Ultralytics YOLO26n (`yolo26n.pt`) |
| **Image Processing** | OpenCV (`opencv-python`), Pillow, NumPy |

---
## Live Deployment

- **Frontend:** https://visionx-frontend.onrender.com
- **Backend:** https://visionx-t5zc.onrender.com
- **Backend Health:** https://visionx-t5zc.onrender.com/health
- **API Documentation (Swagger):** https://visionx-t5zc.onrender.com/docs
  
## Project Structure
```text
VisionX/
├── backend/
│   ├── app/
│   │   ├── __init__.py      # Marks backend/app as a Python package
│   │   ├── detector.py      # YOLO26/YOLOE-26 model loading, warmup, and OpenCV annotation
│   │   ├── history.py       # Thread-safe JSON history store and linked file cleanup
│   │   ├── main.py          # FastAPI app, CORS, /health, /api/detect, /api/history, /uploads, /outputs
│   │   └── schemas.py       # Pydantic request/response and history schemas
│   ├── history/             # Persisted detection history metadata (history.json)
│   ├── outputs/             # Saved OpenCV-annotated detection images
│   ├── uploads/             # Saved original uploaded images linked to history records
│   ├── requirements.txt     # Backend Python dependencies
│   └── venv/                # Python virtual environment (ignored by Git)
├── frontend/
│   ├── css/
│   │   └── styles.css       # Dark navy, electric blue, and purple responsive dashboard theme
│   ├── js/
│   │   └── app.js           # Multi-view navigation, upload/detection API calls, Chart.js, history UI
│   └── index.html           # Main VisionX single-page dashboard
├── docs/
│   └── screenshots/         # Application UI screenshots
├── .gitignore
└── README.md
```

---

## Setup & Installation

Run the following commands from the project root (`VisionX/`) in Windows PowerShell:

1. **Create a Python virtual environment** (first-time setup):
   ```powershell
   python -m venv backend\venv
   ```

2. **Activate the virtual environment**:
   ```powershell
   .\backend\venv\Scripts\Activate.ps1
   ```
   *(If PowerShell blocks activation scripts, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first.)*

3. **Install backend dependencies**:
   ```powershell
   pip install -r backend\requirements.txt
   ```

---

## Running the Application

### 1. Start the FastAPI Backend (`http://127.0.0.1:8001`)

From `VisionX/` with `backend\venv` activated:

```powershell
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

> On first startup, Ultralytics automatically downloads `yoloe-26s-seg-pf.pt` if it is not already cached inside `backend/`.

### 2. Start the Frontend (`http://127.0.0.1:5500`)

Open a **second PowerShell terminal** in `VisionX/`:

```powershell
cd frontend
python -m http.server 5500 --bind 127.0.0.1
```

Then open **`http://127.0.0.1:5500`** in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Basic API metadata and endpoint directory |
| `GET` | `/health` | Service health and active YOLO model status |
| `POST` | `/api/detect?confidence=0.25` | Accepts `multipart/form-data` image (`file`: `.jpg`, `.jpeg`, `.png`, max 15 MB), runs detection, saves images & history, and returns JSON results |
| `GET` | `/api/history` | Lists all persisted detection history records (newest first) |
| `DELETE` | `/api/history/{record_id}` | Deletes a single history record and its linked upload/output image files |
| `DELETE` | `/api/history` | Clears all history records and linked image files |
| `GET` | `/uploads/{filename}` | Serves stored original uploaded images |
| `GET` | `/outputs/{filename}` | Serves stored OpenCV-annotated output images |
| `GET` | `/docs` | Interactive Swagger UI API documentation |

---

## Configuration

| Environment Variable | Default | Description |
|----------------------|---------|-------------|
| `VISIONX_YOLO_MODEL` | `yoloe-26s-seg-pf.pt` | Override the Ultralytics model weights (e.g., `yolo26n.pt`, `yolo26s.pt`, `yolo26m.pt`) |

---

## Screenshots

### VisionX Dashboard (Upload & Workspace)
![VisionX Dashboard Home](docs/screenshots/dashboard-home.png)

### Object Detection Results & Summary Cards
![VisionX Detection Results](docs/screenshots/detection-results.png)
