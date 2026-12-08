"""YOLO26 object detection and OpenCV image annotation module."""

import gc
from pathlib import Path
from typing import Tuple

import cv2
import numpy as np
import torch
from ultralytics import YOLO

from .schemas import BoundingBox, DetectedObject

# Default pretrained Ultralytics YOLO26 nano model (low-memory footprint for Render Free tier)
DEFAULT_MODEL_NAME = "yolo26n.pt"
BACKEND_DIR = Path(__file__).resolve().parent.parent

# Distinct BGR colors for bounding boxes (cyan, blue, emerald, amber, violet, coral)
BOX_PALETTE: list[tuple[int, int, int]] = [
    (255, 191, 0),    # Deep Sky Blue
    (235, 206, 135),  # Sky Cyan
    (129, 185, 16),   # Emerald Green
    (11, 158, 245),   # Amber
    (246, 130, 59),   # Bright Blue
    (113, 113, 248),  # Coral Red
]


class ObjectDetector:
    """Loads a pretrained YOLO26 model and runs object detection with OpenCV annotation."""

    def __init__(self, model_name: str = DEFAULT_MODEL_NAME) -> None:
        self.model_name = model_name
        model_path = Path(model_name)
        self.model_source = (
            str(model_path)
            if model_path.is_absolute() or model_path.exists()
            else str(BACKEND_DIR / model_name)
        )
        self.device: str | int = 0 if torch.cuda.is_available() else "cpu"
        self.model: YOLO | None = None
        if self.device == "cpu":
            torch.set_num_threads(2)
            try:
                torch.set_num_interop_threads(1)
            except RuntimeError:
                pass

    def _predict_kwargs(self) -> dict:
        """Build common inference keyword arguments."""
        kwargs: dict = {"imgsz": 640, "device": self.device, "verbose": False}
        if self.device != "cpu":
            kwargs["half"] = True
        return kwargs

    
    def load_model(self) -> None:
        """Load the YOLO model only when required."""
        if self.model is None:
            self.model = YOLO(self.model_source)


    @property
    def is_loaded(self) -> bool:
        """Return True if the YOLO model has been loaded."""
        return self.model is not None

    @staticmethod
    def decode_image(image_bytes: bytes) -> np.ndarray:
        """Decode raw uploaded bytes into an OpenCV BGR image array."""
        if not image_bytes:
            raise ValueError("Uploaded image file is empty.")

        np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
        image = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
        if image is None or image.size == 0:
            raise ValueError("Unable to decode image. Please upload a valid JPG or PNG file.")
        return image

    @staticmethod
    def _color_for_class(class_id: int) -> tuple[int, int, int]:
        """Pick a consistent BGR color for a given YOLO class ID."""
        return BOX_PALETTE[class_id % len(BOX_PALETTE)]

    @staticmethod
    def _draw_detection(
        image: np.ndarray,
        bbox: BoundingBox,
        label_text: str,
        color: tuple[int, int, int],
    ) -> None:
        """Draw a bounding box and filled label pill onto the image in-place."""
        height, width = image.shape[:2]
        thickness = max(2, int(round(min(height, width) / 350)))
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = max(0.5, min(height, width) / 1100.0)
        font_thickness = max(1, thickness - 1)

        # Draw bounding box rectangle
        cv2.rectangle(image, (bbox.x1, bbox.y1), (bbox.x2, bbox.y2), color, thickness)

        # Measure label background box
        (text_w, text_h), baseline = cv2.getTextSize(
            label_text, font, font_scale, font_thickness
        )
        pad_x = 6
        pad_y = 5
        label_top = max(0, bbox.y1 - text_h - pad_y * 2)
        label_bottom = label_top + text_h + pad_y * 2
        label_right = min(width, bbox.x1 + text_w + pad_x * 2)

        # Draw filled label background
        cv2.rectangle(
            image,
            (bbox.x1, label_top),
            (label_right, label_bottom),
            color,
            cv2.FILLED,
        )

        # Draw crisp dark text on bright label pill
        text_y = label_bottom - pad_y - max(0, baseline // 2)
        cv2.putText(
            image,
            label_text,
            (bbox.x1 + pad_x, text_y),
            font,
            font_scale,
            (15, 23, 42),
            font_thickness,
            cv2.LINE_AA,
        )

    def detect_and_annotate(
        self,
        image_bytes: bytes,
        output_path: Path,
        confidence_threshold: float = 0.25,
    ) -> Tuple[list[DetectedObject], int, int]:
        """
        Run YOLO26 inference on image bytes, draw OpenCV bounding boxes,
        save the annotated image to output_path, and return detections + dimensions.
        """
        if self.model is None:
            self.load_model()

        image = self.decode_image(image_bytes)
        image_height, image_width = image.shape[:2]
        detections: list[DetectedObject] = []
        results = None
        result = None
        # cv2.imdecode already returns a fresh array, so annotate in-place without extra copy
        annotated_image = image

        try:
            # Run real pretrained YOLO26 inference under inference_mode
            with torch.inference_mode():
                results = self.model.predict(
                    source=image,
                    conf=confidence_threshold,
                    **self._predict_kwargs(),
                )

            if results and results[0].boxes is not None:
                result = results[0]
                names = result.names or {}

                for idx, box in enumerate(result.boxes, start=1):
                    xyxy = box.xyxy[0].tolist()
                    x1 = max(0, min(image_width - 1, int(round(xyxy[0]))))
                    y1 = max(0, min(image_height - 1, int(round(xyxy[1]))))
                    x2 = max(0, min(image_width - 1, int(round(xyxy[2]))))
                    y2 = max(0, min(image_height - 1, int(round(xyxy[3]))))

                    class_id = int(box.cls[0].item())
                    label = str(names.get(class_id, f"class_{class_id}"))
                    confidence = float(box.conf[0].item())
                    confidence_percent = round(confidence * 100.0, 2)

                    bbox = BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2)
                    detections.append(
                        DetectedObject(
                            id=idx,
                            label=label,
                            confidence=round(confidence, 4),
                            confidence_percent=confidence_percent,
                            bbox=bbox,
                        )
                    )

                    color = self._color_for_class(class_id)
                    label_text = f"{label} {confidence_percent:.1f}%"
                    self._draw_detection(annotated_image, bbox, label_text, color)

            # Save annotated output image with fast encoding settings
            output_path.parent.mkdir(parents=True, exist_ok=True)
            ext = output_path.suffix.lower()
            if ext in {".jpg", ".jpeg"}:
                encode_params = [cv2.IMWRITE_JPEG_QUALITY, 88]
            elif ext == ".png":
                encode_params = [cv2.IMWRITE_PNG_COMPRESSION, 1]
            else:
                encode_params = []

            saved = cv2.imwrite(str(output_path), annotated_image, encode_params)
            if not saved:
                raise RuntimeError(f"Failed to save annotated image to {output_path}")
        finally:
            # Release large inference tensors and image buffers promptly
            del results, result, image, annotated_image
            gc.collect()

        return detections, image_width, image_height
