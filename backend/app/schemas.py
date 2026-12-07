"""Pydantic schemas for VisionX API requests and responses."""

from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    """Pixel coordinates of a detected object's bounding box."""

    x1: int = Field(..., description="Left X coordinate in pixels")
    y1: int = Field(..., description="Top Y coordinate in pixels")
    x2: int = Field(..., description="Right X coordinate in pixels")
    y2: int = Field(..., description="Bottom Y coordinate in pixels")


class DetectedObject(BaseModel):
    """Single object detected by the YOLO model."""

    id: int = Field(..., ge=1, description="1-based index of the detection")
    label: str = Field(..., description="Detected object class name")
    confidence: float = Field(
        ..., ge=0.0, le=1.0, description="Raw confidence score between 0 and 1"
    )
    confidence_percent: float = Field(
        ..., ge=0.0, le=100.0, description="Confidence percentage between 0 and 100"
    )
    bbox: BoundingBox = Field(..., description="Bounding box coordinates")


class DetectionResponse(BaseModel):
    """Structured response returned after running object detection on an image."""

    success: bool = Field(default=True, description="Whether detection succeeded")
    record_id: str | None = Field(
        default=None, description="Unique identifier for the saved detection history record"
    )
    timestamp: str | None = Field(
        default=None, description="ISO-8601 UTC timestamp when detection completed"
    )
    filename: str = Field(..., description="Original uploaded filename")
    original_filename: str | None = Field(
        default=None, description="Saved original image filename on the backend"
    )
    original_image_url: str | None = Field(
        default=None, description="Relative URL path to fetch the original uploaded image"
    )
    output_filename: str = Field(..., description="Saved annotated image filename")
    output_image_url: str = Field(
        ..., description="Relative URL path to fetch the annotated image"
    )
    image_width: int = Field(..., gt=0, description="Image width in pixels")
    image_height: int = Field(..., gt=0, description="Image height in pixels")
    total_objects: int = Field(..., ge=0, description="Total number of detected objects")
    detections: list[DetectedObject] = Field(
        default_factory=list, description="List of detected objects"
    )
    model_name: str = Field(..., description="Pretrained YOLO model used for detection")
    confidence_threshold: float | None = Field(
        default=None, description="Confidence threshold used for this detection"
    )
    processing_ms: float | None = Field(
        default=None, description="Server-side detection and annotation time in milliseconds"
    )
    message: str = Field(..., description="Human-readable summary of detection results")


class HistoryRecord(BaseModel):
    """Persistent detection history entry linking original and annotated images."""

    record_id: str = Field(..., description="Unique history record ID")
    timestamp: str = Field(..., description="ISO-8601 UTC timestamp")
    filename: str = Field(..., description="Original uploaded filename")
    original_filename: str = Field(..., description="Stored original image filename")
    original_image_url: str = Field(..., description="URL path to stored original image")
    output_filename: str = Field(..., description="Stored annotated output filename")
    output_image_url: str = Field(..., description="URL path to stored annotated image")
    image_width: int = Field(..., gt=0, description="Image width in pixels")
    image_height: int = Field(..., gt=0, description="Image height in pixels")
    total_objects: int = Field(..., ge=0, description="Total number of detected objects")
    unique_classes: int = Field(..., ge=0, description="Number of distinct object classes")
    average_confidence: float = Field(
        ..., ge=0.0, le=100.0, description="Mean confidence percentage across detections"
    )
    object_names: list[str] = Field(
        default_factory=list, description="Unique detected object class names"
    )
    detections: list[DetectedObject] = Field(
        default_factory=list, description="Full detection details"
    )
    model_name: str = Field(..., description="YOLO model used for inference")
    confidence_threshold: float = Field(..., description="Confidence threshold used")
    processing_ms: float | None = Field(default=None, description="Processing time in ms")
    message: str = Field(..., description="Human-readable detection summary")


class HistoryListResponse(BaseModel):
    """Response containing saved detection history records."""

    total_records: int = Field(..., ge=0, description="Total stored history records")
    records: list[HistoryRecord] = Field(
        default_factory=list, description="History records sorted newest first"
    )


class DeleteHistoryResponse(BaseModel):
    """Response returned after deleting one or all detection history records."""

    success: bool = Field(default=True, description="Whether deletion succeeded")
    deleted_count: int = Field(..., ge=0, description="Number of records removed")
    message: str = Field(..., description="Status message")


class HealthResponse(BaseModel):
    """Health check response for the VisionX backend API."""

    status: str = Field(..., description="Service health status")
    model_loaded: bool = Field(..., description="Whether the YOLO model is loaded")
    model_name: str = Field(..., description="Configured YOLO model identifier")
