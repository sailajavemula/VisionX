"""FastAPI application entry point for VisionX – AI Visual Object Detection Platform."""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import os
from pathlib import Path
import time
import uuid

from fastapi import FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .detector import DEFAULT_MODEL_NAME, ObjectDetector
from .history import DetectionHistoryStore
from .schemas import (
    DeleteHistoryResponse,
    DetectionResponse,
    HealthResponse,
    HistoryListResponse,
    HistoryRecord,
)
from fastapi.responses import Response

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image as PDFImage,
    PageBreak,
)
from xml.sax.saxutils import escape
from io import BytesIO
# Directories and limits
BACKEND_DIR = Path(__file__).resolve().parent.parent
UPLOADS_DIR = BACKEND_DIR / "uploads"
OUTPUTS_DIR = BACKEND_DIR / "outputs"
HISTORY_FILE = BACKEND_DIR / "history" / "history.json"

UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "application/octet-stream"}
MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB

MODEL_NAME = os.getenv("VISIONX_YOLO_MODEL", DEFAULT_MODEL_NAME)
detector = ObjectDetector(model_name=MODEL_NAME)
history_store = DetectionHistoryStore(
    history_file=HISTORY_FILE,
    uploads_dir=UPLOADS_DIR,
    outputs_dir=OUTPUTS_DIR,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Load the YOLO26 model when the FastAPI server starts."""
    detector.load_model()
    yield


app = FastAPI(
    title="VisionX – AI Visual Object Detection Platform",
    description="FastAPI backend powered by Ultralytics YOLO26 and OpenCV for real-time object detection.",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve saved original uploads and annotated images
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")
app.mount("/outputs", StaticFiles(directory=str(OUTPUTS_DIR)), name="outputs")


@app.get("/", tags=["General"])
async def root() -> dict[str, str]:
    """Return basic API metadata."""
    return {
        "name": "VisionX – AI Visual Object Detection Platform",
        "status": "running",
        "docs": "/docs",
        "health": "/health",
        "detect_endpoint": "/api/detect",
        "history_endpoint": "/api/history",
    }


@app.get("/health", response_model=HealthResponse, tags=["General"])
async def health_check() -> HealthResponse:
    """Report service health and whether the YOLO26 model is loaded."""
    return HealthResponse(
        status="healthy" if detector.is_loaded else "initializing",
        model_loaded=detector.is_loaded,
        model_name=detector.model_name,
    )


def _validate_upload(file: UploadFile) -> str:
    """Validate uploaded filename extension and MIME content type."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file provided. Please select a JPG, JPEG, or PNG image.",
        )

    extension = Path(file.filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file format. Allowed formats: JPG, JPEG, PNG.",
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported content type '{file.content_type}'. Allowed: JPG, JPEG, PNG.",
        )

    return extension


@app.post("/api/detect", response_model=DetectionResponse, tags=["Detection"])
async def detect_objects(
    file: UploadFile = File(..., description="Image file (JPG, JPEG, or PNG)"),
    confidence: float = Query(
        default=0.25,
        ge=0.05,
        le=0.95,
        description="Minimum confidence threshold for detections (0.05 to 0.95)",
    ),
) -> DetectionResponse:
    """
    Upload an image, run YOLO26 object detection, save original and annotated images,
    persist the detection history record, and return detection details as JSON.
    """
    extension = _validate_upload(file)

    try:
        image_bytes = await file.read()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read uploaded file: {exc}",
        ) from exc
    finally:
        await file.close()

    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(image_bytes) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds the 15 MB limit.",
        )

    safe_stem = "".join(
        ch if ch.isalnum() or ch in ("-", "_") else "_"
        for ch in Path(file.filename).stem
    ).strip("_") or "image"
    record_id = uuid.uuid4().hex[:12]
    original_filename = f"{safe_stem}_{record_id}_original{extension}"
    original_path = UPLOADS_DIR / original_filename
    output_filename = f"{safe_stem}_{record_id}_detected{extension}"
    output_path = OUTPUTS_DIR / output_filename

    start_time = time.perf_counter()
    try:
        detections, image_width, image_height = await run_in_threadpool(
            detector.detect_and_annotate,
            image_bytes=image_bytes,
            output_path=output_path,
            confidence_threshold=confidence,
        )
        # Persist the validated original image only after decoding/detection succeeds
        await run_in_threadpool(original_path.write_bytes, image_bytes)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Object detection failed: {exc}",
        ) from exc
    processing_ms = round((time.perf_counter() - start_time) * 1000.0, 1)

    total_objects = len(detections)
    unique_names = sorted({det.label for det in detections})
    avg_confidence = (
        round(sum(det.confidence_percent for det in detections) / total_objects, 2)
        if total_objects > 0
        else 0.0
    )
    timestamp = datetime.now(timezone.utc).isoformat()
    summary_message = (
        f"Detected {total_objects} object{'s' if total_objects != 1 else ''}."
        if total_objects > 0
        else "No objects detected above the configured confidence threshold."
    )

    history_record = HistoryRecord(
        record_id=record_id,
        timestamp=timestamp,
        filename=file.filename,
        original_filename=original_filename,
        original_image_url=f"/uploads/{original_filename}",
        output_filename=output_filename,
        output_image_url=f"/outputs/{output_filename}",
        image_width=image_width,
        image_height=image_height,
        total_objects=total_objects,
        unique_classes=len(unique_names),
        average_confidence=avg_confidence,
        object_names=unique_names,
        detections=detections,
        model_name=detector.model_name,
        confidence_threshold=confidence,
        processing_ms=processing_ms,
        message=summary_message,
    )
    await run_in_threadpool(history_store.add_record, history_record)

    return DetectionResponse(
        success=True,
        record_id=record_id,
        timestamp=timestamp,
        filename=file.filename,
        original_filename=original_filename,
        original_image_url=f"/uploads/{original_filename}",
        output_filename=output_filename,
        output_image_url=f"/outputs/{output_filename}",
        image_width=image_width,
        image_height=image_height,
        total_objects=total_objects,
        detections=detections,
        model_name=detector.model_name,
        confidence_threshold=confidence,
        processing_ms=processing_ms,
        message=summary_message,
    )


@app.get("/api/history", response_model=HistoryListResponse, tags=["History"])
async def get_detection_history() -> HistoryListResponse:
    """Return all persisted detection history records sorted newest first."""
    records = await run_in_threadpool(history_store.list_records)
    return HistoryListResponse(total_records=len(records), records=records)

def _safe_report_image(directory: Path, filename: str) -> Path | None:
    """Return an image path only when it is directly inside its expected folder."""
    if not filename or Path(filename).name != filename:
        return None

    candidate = (directory / filename).resolve()

    if candidate.parent != directory.resolve():
        return None

    if not candidate.is_file():
        return None

    return candidate


def generate_detection_pdf(record: HistoryRecord) -> bytes:
    """Generate a downloadable PDF report for one detection record."""

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "VisionXTitle",
        parent=styles["Title"],
        textColor=colors.HexColor("#2563EB"),
        alignment=TA_CENTER,
        fontSize=24,
        spaceAfter=8,
    )

    subtitle_style = ParagraphStyle(
        "VisionXSubtitle",
        parent=styles["Normal"],
        alignment=TA_CENTER,
        textColor=colors.HexColor("#64748B"),
        fontSize=10,
    )

    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        textColor=colors.HexColor("#1D4ED8"),
        spaceBefore=14,
        spaceAfter=8,
    )

    story = []

    # Header
    story.append(Paragraph("VisionX", title_style))
    story.append(
        Paragraph(
            "AI Visual Object Detection Report",
            subtitle_style,
        )
    )
    story.append(Spacer(1, 12))

    # Basic information
    story.append(Paragraph("Detection Summary", heading_style))

    summary_data = [
        ["Report ID", record.record_id],
        ["Original Filename", record.filename],
        ["Detection Date", record.timestamp],
        ["YOLO Model", record.model_name],
        ["Image Dimensions", f"{record.image_width} x {record.image_height}"],
        ["Total Objects", str(record.total_objects)],
        ["Unique Classes", str(record.unique_classes)],
        ["Average Confidence", f"{record.average_confidence:.2f}%"],
        ["Confidence Threshold", f"{record.confidence_threshold:.2f}"],
        [
            "Processing Time",
            f"{record.processing_ms:.1f} ms"
            if record.processing_ms is not None
            else "N/A",
        ],
    ]

    summary_table = Table(
        summary_data,
        colWidths=[48 * mm, 112 * mm],
    )

    summary_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#DBEAFE")),
            ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#1E293B")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 7),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ])
    )

    story.append(summary_table)

    # Detection details
    story.append(Paragraph("Detected Objects", heading_style))

    detection_data = [
        ["ID", "Object", "Confidence", "Bounding Box (x1, y1, x2, y2)"]
    ]

    for detection in record.detections:
        bbox = detection.bbox

        detection_data.append([
            str(detection.id),
            escape(detection.label),
            f"{detection.confidence_percent:.2f}%",
            f"({bbox.x1}, {bbox.y1}, {bbox.x2}, {bbox.y2})",
        ])

    detection_table = Table(
        detection_data,
        colWidths=[12 * mm, 35 * mm, 30 * mm, 83 * mm],
        repeatRows=1,
    )

    detection_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E40AF")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [colors.white, colors.HexColor("#EFF6FF")]),
            ("PADDING", (0, 0), (-1, -1), 6),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ])
    )

    story.append(detection_table)

    # Original and annotated images
    story.append(Paragraph("Image Comparison", heading_style))

    image_paths = [
        ("Original Image", _safe_report_image(
            UPLOADS_DIR, record.original_filename
        )),
        ("Annotated Detection Image", _safe_report_image(
            OUTPUTS_DIR, record.output_filename
        )),
    ]

    for image_title, image_path in image_paths:
        story.append(Paragraph(image_title, styles["Heading3"]))

        if image_path:
            story.append(
                PDFImage(
                    str(image_path),
                    width=155 * mm,
                    height=95 * mm,
                    kind="proportional",
                )
            )
        else:
            story.append(
                Paragraph("Image file is not available.", styles["Normal"])
            )

        story.append(Spacer(1, 10))

    # Footer
    story.append(Spacer(1, 15))
    story.append(
        Paragraph(
            "Generated by VisionX - AI Visual Object Detection Platform",
            subtitle_style,
        )
    )

    document.build(story)

    return buffer.getvalue()
@app.get(
    "/api/history/{record_id}/report",
    tags=["Reports"],
)
async def download_detection_report(record_id: str):
    """Generate and download a PDF report for a detection record."""

    records = await run_in_threadpool(history_store.list_records)

    record = next(
        (item for item in records if item.record_id == record_id),
        None,
    )

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Detection history record not found.",
        )

    try:
        pdf_bytes = await run_in_threadpool(
            generate_detection_pdf,
            record,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"PDF generation failed: {exc}",
        ) from exc

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="VisionX_Report_{record_id}.pdf"'
            )
        },
    )

@app.delete(
    "/api/history/{record_id}",
    response_model=DeleteHistoryResponse,
    tags=["History"],
)
async def delete_history_record(record_id: str) -> DeleteHistoryResponse:
    """Delete a single detection history record and its linked image files."""
    deleted = await run_in_threadpool(history_store.delete_record, record_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Detection history record '{record_id}' was not found.",
        )
    return DeleteHistoryResponse(
        success=True,
        deleted_count=1,
        message="Detection record deleted.",
    )


@app.delete("/api/history", response_model=DeleteHistoryResponse, tags=["History"])
async def clear_detection_history() -> DeleteHistoryResponse:
    """Delete all detection history records and linked image files."""
    deleted_count = await run_in_threadpool(history_store.clear_all)
    return DeleteHistoryResponse(
        success=True,
        deleted_count=deleted_count,
        message=f"Cleared {deleted_count} detection record{'s' if deleted_count != 1 else ''}.",
    )
