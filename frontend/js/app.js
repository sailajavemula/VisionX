// VisionX – Client-side upload, FastAPI YOLO26 integration, Overview & AI Analytics

const API_BASE_URL = "https://visionx-t5zc.onrender.com";
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_UPLOAD_DIMENSION = 1600; // Downscale oversized photos client-side for faster upload & annotation
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png"];

const CHART_PALETTE = [
  "#38bdf8",
  "#3b82f6",
  "#8b5cf6",
  "#a855f7",
  "#34d399",
  "#fbbf24",
  "#60a5fa",
  "#c084fc",
  "#2dd4bf",
  "#f472b6",
];

const VIEW_METADATA = {
  overviewView: {
    title: "VisionX Overview",
    subtitle: "Real-time YOLO26 object detection & computer vision analytics suite",
  },
  studioView: {
    title: "Detection Studio",
    subtitle: "Upload an image to detect and localize multiple objects with YOLO26 & OpenCV",
  },
  analyticsView: {
    title: "AI Analytics",
    subtitle: "Live class distributions, confidence telemetry, and detection summaries",
  },
  historyView: {
    title: "Detection History",
    subtitle: "Saved detection records and session archive (Phase 3)",
  },
  comparisonView: {
    title: "Image Comparison",
    subtitle: "Interactive before and after detection comparison (Phase 4)",
  },
  reportsView: {
    title: "PDF Reports",
    subtitle: "Exportable visual detection reports (Phase 5)",
  },
  settingsView: {
    title: "System Settings",
    subtitle: "Backend API endpoint, active YOLO model, and upload limits",
  },
};

// Navigation & Global DOM Elements
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
const navItems = document.querySelectorAll(".nav-item[data-view]");
const dashboardViews = document.querySelectorAll(".dashboard-view");
const reportsGrid = document.getElementById("reportsGrid");
const reportsEmptyState = document.getElementById("reportsEmptyState");
const brandLink = document.querySelector(".brand[data-view-target]");

const topbarTitle = document.getElementById("topbarTitle");
const topbarSubtitle = document.getElementById("topbarSubtitle");
const quickStudioBtn = document.getElementById("quickStudioBtn");
const heroLaunchStudioBtn = document.getElementById("heroLaunchStudioBtn");
const heroOpenAnalyticsBtn = document.getElementById("heroOpenAnalyticsBtn");
const overviewGoStudioBtn = document.getElementById("overviewGoStudioBtn");
const analyticsGoStudioBtn = document.getElementById("analyticsGoStudioBtn");
const viewAnalyticsFromResultBtn = document.getElementById("viewAnalyticsFromResultBtn");
const viewCompareFromResultBtn = document.getElementById("viewCompareFromResultBtn");
const phaseGoStudioButtons = document.querySelectorAll(".phase-go-studio");

const apiStatusDot = document.getElementById("apiStatusDot");
const apiStatusText = document.getElementById("apiStatusText");
const apiModelName = document.getElementById("apiModelName");
const overviewModelBadge = document.getElementById("overviewModelBadge");
const settingsModelName = document.getElementById("settingsModelName");
const settingsApiStatus = document.getElementById("settingsApiStatus");
const refreshHealthBtn = document.getElementById("refreshHealthBtn");
const settingsCheckApiBtn = document.getElementById("settingsCheckApiBtn");

const errorBanner = document.getElementById("errorBanner");
const errorMessage = document.getElementById("errorMessage");
const dismissErrorBtn = document.getElementById("dismissErrorBtn");

// Overview DOM Elements
const overviewScansCount = document.getElementById("overviewScansCount");
const overviewTotalObjects = document.getElementById("overviewTotalObjects");
const overviewUniqueClasses = document.getElementById("overviewUniqueClasses");
const overviewLastLatency = document.getElementById("overviewLastLatency");
const overviewEmptySnapshot = document.getElementById("overviewEmptySnapshot");
const overviewSnapshotContent = document.getElementById("overviewSnapshotContent");
const overviewSnapshotImage = document.getElementById("overviewSnapshotImage");
const overviewSnapshotFilename = document.getElementById("overviewSnapshotFilename");
const overviewSnapshotCount = document.getElementById("overviewSnapshotCount");
const overviewSnapshotChips = document.getElementById("overviewSnapshotChips");

// Detection Studio DOM Elements
const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const dropZonePrompt = document.getElementById("dropZonePrompt");
const previewContainer = document.getElementById("previewContainer");
const previewImage = document.getElementById("previewImage");
const previewMeta = document.getElementById("previewMeta");
const fileInfoBadge = document.getElementById("fileInfoBadge");

const confidenceRange = document.getElementById("confidenceRange");
const confidenceValueLabel = document.getElementById("confidenceValueLabel");
const detectBtn = document.getElementById("detectBtn");
const detectBtnText = document.getElementById("detectBtnText");
const resetBtn = document.getElementById("resetBtn");

const outputPlaceholder = document.getElementById("outputPlaceholder");
const loadingOverlay = document.getElementById("loadingOverlay");
const outputImageContainer = document.getElementById("outputImageContainer");
const outputImage = document.getElementById("outputImage");
const outputMeta = document.getElementById("outputMeta");
const outputSubtitle = document.getElementById("outputSubtitle");
const downloadOutputLink = document.getElementById("downloadOutputLink");

const totalObjectsValue = document.getElementById("totalObjectsValue");
const uniqueClassesValue = document.getElementById("uniqueClassesValue");
const avgConfidenceValue = document.getElementById("avgConfidenceValue");
const resolutionValue = document.getElementById("resolutionValue");

const classSummaryChips = document.getElementById("classSummaryChips");
const detectionsEmptyState = document.getElementById("detectionsEmptyState");
const detectionsTableWrapper = document.getElementById("detectionsTableWrapper");
const detectionsTableBody = document.getElementById("detectionsTableBody");

// Phase 2 Analytics DOM Elements
const scopeLatestBtn = document.getElementById("scopeLatestBtn");
const scopeSessionBtn = document.getElementById("scopeSessionBtn");
const analyticsSubtitle = document.getElementById("analyticsSubtitle");
const analyticsTotalObjects = document.getElementById("analyticsTotalObjects");
const analyticsUniqueClasses = document.getElementById("analyticsUniqueClasses");
const analyticsAvgConfidence = document.getElementById("analyticsAvgConfidence");
const analyticsTopClass = document.getElementById("analyticsTopClass");
const analyticsEmptyState = document.getElementById("analyticsEmptyState");
const analyticsChartsGrid = document.getElementById("analyticsChartsGrid");
const distributionClassBadge = document.getElementById("distributionClassBadge");
const confidenceTierPills = document.getElementById("confidenceTierPills");
const summaryScopeBadge = document.getElementById("summaryScopeBadge");
const analyticsSummaryDetails = document.getElementById("analyticsSummaryDetails");
const topClassesList = document.getElementById("topClassesList");

// Phase 3 Detection History DOM Elements
const historyCountBadge = document.getElementById("historyCountBadge");
const clearAllHistoryBtn = document.getElementById("clearAllHistoryBtn");
const historySearchInput = document.getElementById("historySearchInput");
const historyClassFilter = document.getElementById("historyClassFilter");
const historyDateFilter = document.getElementById("historyDateFilter");
const historyClearFiltersBtn = document.getElementById("historyClearFiltersBtn");
const historyEmptyState = document.getElementById("historyEmptyState");
const historyEmptyTitle = document.getElementById("historyEmptyTitle");
const historyEmptyText = document.getElementById("historyEmptyText");
const historyEmptyActionBtn = document.getElementById("historyEmptyActionBtn");
const historyGrid = document.getElementById("historyGrid");

// Phase 4 Image Comparison DOM Elements
const compareRecordSelect = document.getElementById("compareRecordSelect");
const compareModeSliderBtn = document.getElementById("compareModeSliderBtn");
const compareModeSideBtn = document.getElementById("compareModeSideBtn");
const comparisonEmptyState = document.getElementById("comparisonEmptyState");
const comparisonGoStudioBtn = document.getElementById("comparisonGoStudioBtn");
const comparisonContent = document.getElementById("comparisonContent");
const compareFilenameLabel = document.getElementById("compareFilenameLabel");
const compareObjectsBadge = document.getElementById("compareObjectsBadge");
const compareResolutionBadge = document.getElementById("compareResolutionBadge");
const compareModelBadge = document.getElementById("compareModelBadge");
const downloadCompareOriginalBtn = document.getElementById("downloadCompareOriginalBtn");
const downloadCompareAnnotatedBtn = document.getElementById("downloadCompareAnnotatedBtn");
const compareSliderPanel = document.getElementById("compareSliderPanel");
const compareSideBySidePanel = document.getElementById("compareSideBySidePanel");
const compareStage = document.getElementById("compareStage");
const compareAfterImage = document.getElementById("compareAfterImage");
const compareBeforeImage = document.getElementById("compareBeforeImage");
const compareSliderInput = document.getElementById("compareSliderInput");
const compareSplitPercentLabel = document.getElementById("compareSplitPercentLabel");
const compareSideOriginalImage = document.getElementById("compareSideOriginalImage");
const compareSideAnnotatedImage = document.getElementById("compareSideAnnotatedImage");
const compareSideOriginalMeta = document.getElementById("compareSideOriginalMeta");
const compareSideAnnotatedMeta = document.getElementById("compareSideAnnotatedMeta");

// Application State
let selectedFile = null;
let previewObjectUrl = null;
let currentOutputUrl = null;
let currentOutputFilename = "visionx-detected.jpg";
let isDetecting = false;

let latestDetectionData = null;
let sessionDetectionsHistory = [];
let persistedHistoryRecords = [];
let analyticsScope = "latest";
let selectedComparisonRecordId = "";
let comparisonMode = "slider";
let isDraggingComparison = false;

// Chart.js instances
let distributionChart = null;
let confidenceChart = null;
let frequencyChart = null;

/* -------------------- Sidebar & Multi-View Navigation -------------------- */

function openMobileSidebar() {
  sidebar.classList.add("open");
  sidebarBackdrop.classList.add("visible");
}

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("visible");
}

/**
 * Switch the active dashboard view and update header metadata & sidebar state.
 */
function switchView(viewId) {
  dashboardViews.forEach((view) => {
    view.classList.toggle("hidden", view.id !== viewId);
    view.classList.toggle("active", view.id === viewId);
  });

  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.view === viewId);
  });

  const meta = VIEW_METADATA[viewId] || VIEW_METADATA.overviewView;
  topbarTitle.textContent = meta.title;
  topbarSubtitle.textContent = meta.subtitle;

  if (viewId === "analyticsView") {
    renderAnalytics();
  } else if (viewId === "historyView") {
    renderHistoryCards();
  } else if (viewId === "comparisonView") {
    renderImageComparison();
  } else if (viewId === "reportsView") {
    renderReports();
  }

  closeMobileSidebar();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

sidebarToggleBtn.addEventListener("click", openMobileSidebar);
sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
sidebarBackdrop.addEventListener("click", closeMobileSidebar);

navItems.forEach((item) => {
  item.addEventListener("click", (event) => {
    event.preventDefault();
    const targetView = item.dataset.view;
    if (targetView) {
      switchView(targetView);
    }
  });
});

if (brandLink) {
  brandLink.addEventListener("click", (event) => {
    event.preventDefault();
    switchView("overviewView");
  });
}

quickStudioBtn.addEventListener("click", () => switchView("studioView"));
heroLaunchStudioBtn.addEventListener("click", () => switchView("studioView"));
heroOpenAnalyticsBtn.addEventListener("click", () => switchView("analyticsView"));
overviewGoStudioBtn.addEventListener("click", () => switchView("studioView"));
analyticsGoStudioBtn.addEventListener("click", () => switchView("studioView"));
viewAnalyticsFromResultBtn.addEventListener("click", () => switchView("analyticsView"));
viewCompareFromResultBtn.addEventListener("click", () => {
  if (latestDetectionData?.record_id) {
    selectedComparisonRecordId = latestDetectionData.record_id;
  }
  switchView("comparisonView");
});
comparisonGoStudioBtn.addEventListener("click", () => switchView("studioView"));
phaseGoStudioButtons.forEach((btn) =>
  btn.addEventListener("click", () => switchView("studioView"))
);

/* -------------------- Error & Status Helpers -------------------- */

function showError(message) {
  errorMessage.textContent = message;
  errorBanner.classList.remove("hidden");
}

function hideError() {
  errorBanner.classList.add("hidden");
  errorMessage.textContent = "";
}

dismissErrorBtn.addEventListener("click", hideError);

function setAnimatedStat(element, valueText) {
  if (!element) return;
  element.textContent = valueText;
  element.classList.remove("pop");
  void element.offsetWidth;
  element.classList.add("pop");
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

/**
 * Query the FastAPI /health endpoint and synchronize status indicators across views.
 */
async function checkBackendHealth() {
  apiStatusDot.className = "status-dot";
  apiStatusText.textContent = "Checking API...";
  if (settingsApiStatus) settingsApiStatus.textContent = "Checking...";

  try {
    const fetchOptions =
      typeof AbortSignal?.timeout === "function"
        ? { signal: AbortSignal.timeout(2500) }
        : {};
    const response = await fetch(`${API_BASE_URL}/health`, fetchOptions);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    const modelName = data.model_name || "yoloe-26s-seg-pf.pt";

    apiModelName.textContent = modelName;
    if (overviewModelBadge) overviewModelBadge.textContent = `Model: ${modelName}`;
    if (settingsModelName) settingsModelName.textContent = modelName;

    if (data.model_loaded) {
      apiStatusDot.className = "status-dot online";
      apiStatusText.textContent = "Backend Online";
      if (settingsApiStatus) settingsApiStatus.textContent = "Online & Model Ready";
    } else {
      apiStatusDot.className = "status-dot";
      apiStatusText.textContent = "Model Initializing";
      if (settingsApiStatus) settingsApiStatus.textContent = "Initializing";
    }
  } catch {
    apiStatusDot.className = "status-dot offline";
    apiStatusText.textContent = "Backend Offline";
    apiModelName.textContent = "Unavailable";
    if (overviewModelBadge) overviewModelBadge.textContent = "Model: Offline";
    if (settingsModelName) settingsModelName.textContent = "Unavailable";
    if (settingsApiStatus) settingsApiStatus.textContent = "Offline";
  }
}

refreshHealthBtn.addEventListener("click", checkBackendHealth);
if (settingsCheckApiBtn) {
  settingsCheckApiBtn.addEventListener("click", checkBackendHealth);
}

/* -------------------- File Validation & Preview -------------------- */

function validateImageFile(file) {
  if (!file) {
    return "No file selected.";
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = !file.type || ALLOWED_MIME_TYPES.includes(file.type.toLowerCase());

  if (!hasAllowedExtension || !hasAllowedMime) {
    return "Unsupported file format. Please upload a JPG, JPEG, or PNG image.";
  }

  if (file.size === 0) {
    return "The selected file is empty. Please choose a valid image.";
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "File size exceeds the 15 MB limit. Please upload a smaller image.";
  }

  return null;
}

function clearPreviousOutput() {
  latestDetectionData = null;
  outputImage.onerror = null;
  outputImage.removeAttribute("src");
  outputImageContainer.classList.add("hidden");
  outputPlaceholder.classList.remove("hidden");
  downloadOutputLink.classList.add("hidden");
  viewAnalyticsFromResultBtn.classList.add("hidden");
  viewCompareFromResultBtn.classList.add("hidden");
  downloadOutputLink.setAttribute("href", "#");
  currentOutputUrl = null;
  currentOutputFilename = "visionx-detected.jpg";
  outputSubtitle.textContent = "Annotated image with YOLO26 bounding boxes";
  outputMeta.innerHTML = "";

  totalObjectsValue.textContent = "0";
  uniqueClassesValue.textContent = "0";
  avgConfidenceValue.textContent = "—";
  resolutionValue.textContent = "—";

  classSummaryChips.innerHTML = "";
  detectionsTableBody.innerHTML = "";
  detectionsTableWrapper.classList.add("hidden");
  detectionsEmptyState.classList.remove("hidden");

  renderAnalytics();
}

function handleFileSelection(file) {
  hideError();

  const validationError = validateImageFile(file);
  if (validationError) {
    showError(validationError);
    return;
  }

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
  }

  selectedFile = file;
  previewObjectUrl = URL.createObjectURL(file);

  previewImage.src = previewObjectUrl;
  dropZonePrompt.classList.add("hidden");
  previewContainer.classList.remove("hidden");
  dropZone.classList.add("has-image");

  fileInfoBadge.textContent = formatFileSize(file.size);
  fileInfoBadge.classList.remove("hidden");

  clearPreviousOutput();

  previewImage.onload = () => {
    const dims = `${previewImage.naturalWidth} × ${previewImage.naturalHeight} px`;
    previewMeta.innerHTML = `<span>${escapeHtml(file.name)}</span><span>${dims}</span>`;
    resolutionValue.textContent = `${previewImage.naturalWidth}×${previewImage.naturalHeight}`;
  };

  detectBtn.disabled = false;
  resetBtn.disabled = false;
}

/* -------------------- Drag & Drop Events -------------------- */

dropZone.addEventListener("click", () => {
  if (!isDetecting) {
    fileInput.click();
  }
});

dropZone.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && !isDetecting) {
    event.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) {
    handleFileSelection(file);
  }
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDetecting) {
      dropZone.classList.add("drag-over");
    }
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    event.stopPropagation();
    dropZone.classList.remove("drag-over");
  });
});

dropZone.addEventListener("drop", (event) => {
  if (isDetecting) return;
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    handleFileSelection(file);
  }
});

/* -------------------- Confidence Slider -------------------- */

confidenceRange.addEventListener("input", () => {
  const percent = Math.round(parseFloat(confidenceRange.value) * 100);
  confidenceValueLabel.textContent = `${percent}%`;
});

/* -------------------- Detection API Call & Rendering -------------------- */

function setLoadingState(loading) {
  isDetecting = loading;
  detectBtn.disabled = loading || !selectedFile;
  resetBtn.disabled = loading;
  confidenceRange.disabled = loading;

  if (loading) {
    detectBtnText.textContent = "Detecting...";
    loadingOverlay.classList.remove("hidden");
    outputPlaceholder.classList.add("hidden");
  } else {
    detectBtnText.textContent = "Detect Objects";
    loadingOverlay.classList.add("hidden");
  }
}

function buildClassStats(detections) {
  const classMap = new Map();
  let confidenceSum = 0;

  detections.forEach((det) => {
    const label = String(det.label || "unknown");
    const conf = Number(det.confidence_percent || 0);
    confidenceSum += conf;

    const current = classMap.get(label) || { label, count: 0, confSum: 0, maxConf: 0 };
    current.count += 1;
    current.confSum += conf;
    current.maxConf = Math.max(current.maxConf, conf);
    classMap.set(label, current);
  });

  const sortedClasses = Array.from(classMap.values()).sort(
    (a, b) => b.count - a.count || b.confSum / b.count - a.confSum / a.count
  );

  return {
    sortedClasses,
    uniqueCount: classMap.size,
    avgConfidence: detections.length > 0 ? confidenceSum / detections.length : 0,
  };
}

function updateOverviewFromSession() {
  const scanCount = sessionDetectionsHistory.length;
  setAnimatedStat(overviewScansCount, String(scanCount));

  if (scanCount === 0) {
    setAnimatedStat(overviewTotalObjects, "0");
    setAnimatedStat(overviewUniqueClasses, "0");
    setAnimatedStat(overviewLastLatency, "—");
    overviewEmptySnapshot.classList.remove("hidden");
    overviewSnapshotContent.classList.add("hidden");
    return;
  }

  const allDetections = sessionDetectionsHistory.flatMap((item) => item.detections || []);
  const { uniqueCount } = buildClassStats(allDetections);
  const lastScan = sessionDetectionsHistory[sessionDetectionsHistory.length - 1];

  setAnimatedStat(overviewTotalObjects, String(allDetections.length));
  setAnimatedStat(overviewUniqueClasses, String(uniqueCount));
  setAnimatedStat(
    overviewLastLatency,
    typeof lastScan.processing_ms === "number" ? `${lastScan.processing_ms.toFixed(0)} ms` : "—"
  );

  overviewSnapshotImage.src = `${API_BASE_URL}${lastScan.output_image_url}`;
  overviewSnapshotFilename.textContent = lastScan.filename || "Uploaded Image";
  overviewSnapshotCount.textContent = `${lastScan.total_objects} object${lastScan.total_objects === 1 ? "" : "s"}`;

  const { sortedClasses } = buildClassStats(lastScan.detections || []);
  overviewSnapshotChips.innerHTML = "";
  sortedClasses.slice(0, 6).forEach((entry) => {
    const chip = document.createElement("span");
    chip.className = "class-chip";
    chip.innerHTML = `<span>${escapeHtml(entry.label)}</span><span class="class-chip-count">${entry.count}</span>`;
    overviewSnapshotChips.appendChild(chip);
  });

  overviewEmptySnapshot.classList.add("hidden");
  overviewSnapshotContent.classList.remove("hidden");
}

function renderDetectionResults(data, options = { recordInHistory: true }) {
  const detections = Array.isArray(data.detections) ? data.detections : [];
  const totalObjects = Number(data.total_objects ?? detections.length);
  const { sortedClasses, uniqueCount, avgConfidence } = buildClassStats(detections);

  latestDetectionData = data;
  if (options.recordInHistory) {
    // Prepend newest scan so Overview & Session Analytics reflect latest activity immediately
    const existingIdx = data.record_id
      ? sessionDetectionsHistory.findIndex((item) => item.record_id === data.record_id)
      : -1;
    if (existingIdx === -1) {
      sessionDetectionsHistory.push(data);
    }
    if (data.record_id) {
      persistedHistoryRecords = [
        data,
        ...persistedHistoryRecords.filter((item) => item.record_id !== data.record_id),
      ];
      updateHistoryClassFilterOptions();
      renderHistoryCards();
    }
  }

  // Summary Metrics
  setAnimatedStat(totalObjectsValue, String(totalObjects));
  setAnimatedStat(uniqueClassesValue, String(uniqueCount));
  setAnimatedStat(avgConfidenceValue, detections.length > 0 ? `${avgConfidence.toFixed(1)}%` : "—");
  setAnimatedStat(resolutionValue, `${data.image_width}×${data.image_height}`);

  // Annotated Output Image
  const fullOutputUrl = `${API_BASE_URL}${data.output_image_url}`;
  outputImage.onerror = () => {
    showError("Detection succeeded, but the annotated output image could not be loaded.");
  };
  outputImage.src = fullOutputUrl;
  outputImageContainer.classList.remove("hidden");
  outputPlaceholder.classList.add("hidden");
  outputSubtitle.textContent = data.message || `Detected ${totalObjects} objects`;
  const timingText =
    typeof data.processing_ms === "number" ? ` &bull; ${data.processing_ms.toFixed(0)} ms` : "";
  outputMeta.innerHTML = `<span>Model: ${escapeHtml(data.model_name)}${timingText}</span><span>${escapeHtml(data.output_filename)}</span>`;

  downloadOutputLink.href = fullOutputUrl;
  downloadOutputLink.download = data.output_filename;
  currentOutputUrl = fullOutputUrl;
  currentOutputFilename = data.output_filename || "visionx-detected.jpg";
  downloadOutputLink.classList.remove("hidden");
  viewAnalyticsFromResultBtn.classList.remove("hidden");
  viewCompareFromResultBtn.classList.remove("hidden");
  if (data.record_id) {
    selectedComparisonRecordId = data.record_id;
  }

  // Class Summary Chips
  classSummaryChips.innerHTML = "";
  sortedClasses.forEach((entry) => {
    const chip = document.createElement("span");
    chip.className = "class-chip";
    chip.innerHTML = `<span>${escapeHtml(entry.label)}</span><span class="class-chip-count">${entry.count}</span>`;
    classSummaryChips.appendChild(chip);
  });

  // Detections Table
  detectionsTableBody.innerHTML = "";
  if (detections.length === 0) {
    detectionsTableWrapper.classList.add("hidden");
    detectionsEmptyState.textContent =
      "No objects were detected above the selected confidence threshold. Try lowering the threshold.";
    detectionsEmptyState.classList.remove("hidden");
  } else {
    detectionsEmptyState.classList.add("hidden");
    detectionsTableWrapper.classList.remove("hidden");

    detections.forEach((det) => {
      const row = document.createElement("tr");
      const bbox = det.bbox || {};
      const boxWidth = Math.max(0, Number(bbox.x2) - Number(bbox.x1));
      const boxHeight = Math.max(0, Number(bbox.y2) - Number(bbox.y1));
      const confidencePct = Number(det.confidence_percent || 0).toFixed(2);

      row.innerHTML = `
        <td>${Number(det.id)}</td>
        <td>
          <span class="object-label-badge">
            <span class="object-label-dot"></span>
            <span>${escapeHtml(det.label)}</span>
          </span>
        </td>
        <td>
          <div class="confidence-cell">
            <div class="confidence-bar">
              <div class="confidence-fill" style="width: ${Math.min(100, Math.max(0, Number(confidencePct)))}%"></div>
            </div>
            <span class="confidence-text">${confidencePct}%</span>
          </div>
        </td>
        <td><span class="bbox-code">[${bbox.x1}, ${bbox.y1}, ${bbox.x2}, ${bbox.y2}]</span></td>
        <td><span class="bbox-code">${boxWidth} × ${boxHeight} px</span></td>
      `;
      detectionsTableBody.appendChild(row);
    });
  }

  updateOverviewFromSession();
  renderAnalytics();
  renderImageComparison();
}

/* -------------------- Phase 2: AI Analytics Rendering -------------------- */

function destroyCharts() {
  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }
  if (confidenceChart) {
    confidenceChart.destroy();
    confidenceChart = null;
  }
  if (frequencyChart) {
    frequencyChart.destroy();
    frequencyChart = null;
  }
}

/**
 * Render Phase 2 AI Analytics from real YOLO detection outputs (latest scan or session total).
 */
function renderAnalytics() {
  const isSession = analyticsScope === "session";
  const sourceScans = isSession
    ? sessionDetectionsHistory
    : latestDetectionData
      ? [latestDetectionData]
      : [];

  const detections = sourceScans.flatMap((scan) => scan.detections || []);
  const { sortedClasses, uniqueCount, avgConfidence } = buildClassStats(detections);

  summaryScopeBadge.textContent = isSession
    ? `Session (${sourceScans.length} scan${sourceScans.length === 1 ? "" : "s"})`
    : "Latest Scan";

  setAnimatedStat(analyticsTotalObjects, String(detections.length));
  setAnimatedStat(analyticsUniqueClasses, String(uniqueCount));
  setAnimatedStat(analyticsAvgConfidence, detections.length > 0 ? `${avgConfidence.toFixed(1)}%` : "—");
  setAnimatedStat(
    analyticsTopClass,
    sortedClasses.length > 0
      ? `${sortedClasses[0].label} (${sortedClasses[0].count})`
      : "—"
  );

  if (detections.length === 0) {
    destroyCharts();
    analyticsChartsGrid.classList.add("hidden");
    analyticsEmptyState.classList.remove("hidden");
    return;
  }

  analyticsEmptyState.classList.add("hidden");
  analyticsChartsGrid.classList.remove("hidden");
  distributionClassBadge.textContent = `${uniqueCount} class${uniqueCount === 1 ? "" : "es"}`;

  // Confidence tiers (High >= 75%, Medium 45-74%, Low < 45%)
  let highTier = 0;
  let midTier = 0;
  let lowTier = 0;
  let bestDet = detections[0];
  let lowestDet = detections[0];

  detections.forEach((det) => {
    const conf = Number(det.confidence_percent || 0);
    if (conf >= 75) highTier += 1;
    else if (conf >= 45) midTier += 1;
    else lowTier += 1;

    if (conf > Number(bestDet.confidence_percent || 0)) bestDet = det;
    if (conf < Number(lowestDet.confidence_percent || 0)) lowestDet = det;
  });

  confidenceTierPills.innerHTML = `
    <span class="tier-pill tier-high">High &ge;75%: ${highTier}</span>
    <span class="tier-pill tier-mid">Mid 45–74%: ${midTier}</span>
    <span class="tier-pill tier-low">Low &lt;45%: ${lowTier}</span>
  `;

  // Summary Details Card
  const lastScan = sourceScans[sourceScans.length - 1];
  const dominant = sortedClasses[0];
  const dominantShare = ((dominant.count / detections.length) * 100).toFixed(1);
  analyticsSummaryDetails.innerHTML = `
    <div class="summary-detail-item">
      <span>${isSession ? "Scans Analyzed" : "Source Image"}</span>
      <strong>${isSession ? `${sourceScans.length} image(s)` : escapeHtml(lastScan.filename)}</strong>
    </div>
    <div class="summary-detail-item">
      <span>Dominant Object Class</span>
      <strong>${escapeHtml(dominant.label)} (${dominant.count} &bull; ${dominantShare}%)</strong>
    </div>
    <div class="summary-detail-item">
      <span>Highest Confidence Detection</span>
      <strong>${escapeHtml(bestDet.label)} (${Number(bestDet.confidence_percent).toFixed(1)}%)</strong>
    </div>
    <div class="summary-detail-item">
      <span>Lowest Confidence Detection</span>
      <strong>${escapeHtml(lowestDet.label)} (${Number(lowestDet.confidence_percent).toFixed(1)}%)</strong>
    </div>
    <div class="summary-detail-item">
      <span>Active Model &amp; Latency</span>
      <strong>${escapeHtml(lastScan.model_name)}${typeof lastScan.processing_ms === "number" ? ` &bull; ${lastScan.processing_ms.toFixed(0)} ms` : ""}</strong>
    </div>
  `;

  // Most Frequently Detected Objects Leaderboard
  topClassesList.innerHTML = "";
  sortedClasses.forEach((entry) => {
    const sharePct = ((entry.count / detections.length) * 100).toFixed(1);
    const classAvg = (entry.confSum / entry.count).toFixed(1);
    const card = document.createElement("div");
    card.className = "top-class-card";
    card.innerHTML = `
      <div class="top-class-head">
        <span class="top-class-name">${escapeHtml(entry.label)}</span>
        <span class="badge badge-accent">${entry.count}x (${sharePct}%)</span>
      </div>
      <div class="confidence-bar">
        <div class="confidence-fill" style="width: ${Math.min(100, Number(classAvg))}%"></div>
      </div>
      <div class="top-class-meta">
        <span>Avg Conf: <strong>${classAvg}%</strong></span>
        <span>Peak: <strong>${entry.maxConf.toFixed(1)}%</strong></span>
      </div>
    `;
    topClassesList.appendChild(card);
  });

  // Render Chart.js visualizations
  if (typeof window.Chart !== "function") {
    return;
  }

  destroyCharts();

  const classLabels = sortedClasses.map((c) => c.label);
  const classCounts = sortedClasses.map((c) => c.count);
  const classColors = classLabels.map((_, idx) => CHART_PALETTE[idx % CHART_PALETTE.length]);

  const doughnutCtx = document.getElementById("objectDistributionChart").getContext("2d");
  distributionChart = new window.Chart(doughnutCtx, {
    type: "doughnut",
    data: {
      labels: classLabels,
      datasets: [
        {
          data: classCounts,
          backgroundColor: classColors,
          borderColor: "#0a1126",
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "64%",
      plugins: {
        legend: {
          position: "right",
          labels: {
            color: "#cbd5e1",
            boxWidth: 12,
            padding: 14,
            font: { family: "Inter, sans-serif", size: 12 },
          },
        },
      },
    },
  });

  const sortedByConfidence = [...detections]
    .sort((a, b) => Number(b.confidence_percent) - Number(a.confidence_percent))
    .slice(0, 15);

  const confCtx = document.getElementById("confidenceScoreChart").getContext("2d");
  confidenceChart = new window.Chart(confCtx, {
    type: "bar",
    data: {
      labels: sortedByConfidence.map((d, i) => `${d.label} #${i + 1}`),
      datasets: [
        {
          label: "Confidence (%)",
          data: sortedByConfidence.map((d) => Number(d.confidence_percent)),
          backgroundColor: sortedByConfidence.map((d) => {
            const val = Number(d.confidence_percent);
            if (val >= 75) return "rgba(52, 211, 153, 0.85)";
            if (val >= 45) return "rgba(56, 189, 248, 0.85)";
            return "rgba(251, 191, 36, 0.85)";
          }),
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: { color: "#94a3b8", callback: (v) => `${v}%` },
          grid: { color: "rgba(148, 163, 184, 0.1)" },
        },
        x: {
          ticks: { color: "#94a3b8", maxRotation: 35, minRotation: 0 },
          grid: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });

  const freqCtx = document.getElementById("classFrequencyChart").getContext("2d");
  frequencyChart = new window.Chart(freqCtx, {
    type: "bar",
    data: {
      labels: classLabels.slice(0, 10),
      datasets: [
        {
          label: "Detections",
          data: classCounts.slice(0, 10),
          backgroundColor: "rgba(139, 92, 246, 0.78)",
          borderColor: "#a78bfa",
          borderWidth: 1,
          borderRadius: 6,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          beginAtZero: true,
          ticks: { color: "#94a3b8", precision: 0 },
          grid: { color: "rgba(148, 163, 184, 0.1)" },
        },
        y: {
          ticks: { color: "#e2e8f0" },
          grid: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });
}

scopeLatestBtn.addEventListener("click", () => {
  analyticsScope = "latest";
  scopeLatestBtn.classList.add("active");
  scopeSessionBtn.classList.remove("active");
  renderAnalytics();
});

scopeSessionBtn.addEventListener("click", () => {
  analyticsScope = "session";
  scopeSessionBtn.classList.add("active");
  scopeLatestBtn.classList.remove("active");
  renderAnalytics();
});

/* -------------------- Image Upload & Inference Execution -------------------- */

async function prepareUploadFile(file) {
  const width = previewImage.naturalWidth;
  const height = previewImage.naturalHeight;
  const longestEdge = Math.max(width, height);

  // Send original file untouched when already within fast processing bounds
  if (!longestEdge || longestEdge <= MAX_UPLOAD_DIMENSION) {
    return file;
  }

  const scale = MAX_UPLOAD_DIMENSION / longestEdge;
  const targetWidth = Math.round(width * scale);
  const targetHeight = Math.round(height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;

  ctx.drawImage(previewImage, 0, 0, targetWidth, targetHeight);

  const isPng = file.name.toLowerCase().endsWith(".png");
  const mimeType = isPng ? "image/png" : "image/jpeg";
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, mimeType, isPng ? undefined : 0.9)
  );
  return blob ? new File([blob], file.name, { type: mimeType }) : file;
}

async function runObjectDetection() {
  if (!selectedFile || isDetecting) return;

  hideError();
  setLoadingState(true);

  try {
    const uploadFile = await prepareUploadFile(selectedFile);
    const formData = new FormData();
    formData.append("file", uploadFile);

    const confidence = encodeURIComponent(confidenceRange.value);
    const response = await fetch(`${API_BASE_URL}/api/detect?confidence=${confidence}`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data?.detail || `Detection request failed (HTTP ${response.status}).`;
      throw new Error(detail);
    }

    renderDetectionResults(data);
    apiStatusDot.className = "status-dot online";
    apiStatusText.textContent = "Backend Online";
    apiModelName.textContent = data.model_name || "yoloe-26s-seg-pf.pt";
  } catch (error) {
    outputImageContainer.classList.add("hidden");
    outputPlaceholder.classList.remove("hidden");

    const message =
      error instanceof TypeError
        ? "Cannot connect to the VisionX backend at https://visionx-t5zc.onrender.com 1. Make sure the FastAPI server is running."
        : error.message || "An unexpected error occurred during object detection.";
    showError(message);
  } finally {
    setLoadingState(false);
  }
}

detectBtn.addEventListener("click", runObjectDetection);

/* -------------------- Reset / Clear -------------------- */

function resetWorkspace() {
  if (isDetecting) return;

  hideError();

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  selectedFile = null;
  fileInput.value = "";
  previewImage.onload = null;
  previewImage.removeAttribute("src");
  outputImage.onerror = null;
  previewContainer.classList.add("hidden");
  dropZonePrompt.classList.remove("hidden");
  dropZone.classList.remove("has-image");
  previewMeta.innerHTML = "";
  fileInfoBadge.classList.add("hidden");
  fileInfoBadge.textContent = "No file";

  confidenceRange.value = "0.25";
  confidenceValueLabel.textContent = "25%";

  clearPreviousOutput();
  detectionsEmptyState.textContent =
    "Run object detection on an image to inspect individual bounding boxes and confidence scores.";

  detectBtn.disabled = true;
  resetBtn.disabled = true;
}

resetBtn.addEventListener("click", resetWorkspace);

/**
 * Trigger a reliable cross-origin image download via Blob with a new-tab fallback.
 */
async function downloadFileFromUrl(url, filename) {
  if (!url) return;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const tempLink = document.createElement("a");
    tempLink.href = blobUrl;
    tempLink.download = filename || "visionx-image.jpg";
    document.body.appendChild(tempLink);
    tempLink.click();
    tempLink.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

downloadOutputLink.addEventListener("click", async (event) => {
  if (!currentOutputUrl) return;
  event.preventDefault();
  await downloadFileFromUrl(currentOutputUrl, currentOutputFilename);
});

/* -------------------- Phase 3: Detection History -------------------- */

function formatHistoryTimestamp(isoString) {
  if (!isoString) return "Just now";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getLocalDateKey(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function updateHistoryClassFilterOptions() {
  const previous = historyClassFilter.value;
  const classSet = new Set();
  persistedHistoryRecords.forEach((rec) => {
    (rec.detections || []).forEach((d) => classSet.add(String(d.label || "")));
  });

  historyClassFilter.innerHTML = '<option value="">All Object Classes</option>';
  Array.from(classSet)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .forEach((cls) => {
      const option = document.createElement("option");
      option.value = cls;
      option.textContent = cls;
      historyClassFilter.appendChild(option);
    });

  if (Array.from(classSet).includes(previous)) {
    historyClassFilter.value = previous;
  }
}

function getFilteredHistoryRecords() {
  const query = historySearchInput.value.trim().toLowerCase();
  const selectedClass = historyClassFilter.value.trim().toLowerCase();
  const selectedDate = historyDateFilter.value.trim();

  return persistedHistoryRecords.filter((rec) => {
    const filename = String(rec.filename || "").toLowerCase();
    const labels = (rec.detections || []).map((d) => String(d.label || "").toLowerCase());

    if (query && !filename.includes(query) && !labels.some((lbl) => lbl.includes(query))) {
      return false;
    }
    if (selectedClass && !labels.includes(selectedClass)) {
      return false;
    }
    if (selectedDate && getLocalDateKey(rec.timestamp) !== selectedDate) {
      return false;
    }
    return true;
  });
}

/**
 * Reopen a saved detection history record inside Detection Studio and sync AI Analytics.
 */
async function reopenHistoryRecord(recordId) {
  const record = persistedHistoryRecords.find((r) => r.record_id === recordId);
  if (!record) {
    showError("Unable to locate the selected detection record.");
    return;
  }

  hideError();
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  const originalUrl = record.original_image_url
    ? `${API_BASE_URL}${record.original_image_url}`
    : `${API_BASE_URL}${record.output_image_url}`;

  previewImage.onload = null;
  previewImage.src = originalUrl;
  dropZonePrompt.classList.add("hidden");
  previewContainer.classList.remove("hidden");
  dropZone.classList.add("has-image");
  previewMeta.innerHTML = `<span>${escapeHtml(record.filename)}</span><span>${record.image_width} × ${record.image_height} px</span>`;
  fileInfoBadge.textContent = "Saved Scan";
  fileInfoBadge.classList.remove("hidden");

  const confValue =
    typeof record.confidence_threshold === "number" ? record.confidence_threshold : 0.25;
  confidenceRange.value = String(confValue);
  confidenceValueLabel.textContent = `${Math.round(confValue * 100)}%`;

  renderDetectionResults(record, { recordInHistory: false });
  resetBtn.disabled = false;
  selectedFile = null;
  detectBtn.disabled = true;

  switchView("studioView");

  // Hydrate original File object in background so user can re-detect with a new threshold
  if (record.original_image_url) {
    try {
      const resp = await fetch(originalUrl);
      if (resp.ok) {
        const blob = await resp.blob();
        selectedFile = new File([blob], record.filename || "image.jpg", {
          type: blob.type || "image/jpeg",
        });
        fileInfoBadge.textContent = formatFileSize(blob.size);
        detectBtn.disabled = false;
      }
    } catch {
      // Preview still works via stored URL even if file re-hydration fails
    }
  }
}

async function deleteHistoryRecord(recordId) {
  hideError();
  try {
    const response = await fetch(`${API_BASE_URL}/api/history/${encodeURIComponent(recordId)}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      throw new Error(errData?.detail || `Failed to delete record (HTTP ${response.status}).`);
    }

    persistedHistoryRecords = persistedHistoryRecords.filter((r) => r.record_id !== recordId);
    sessionDetectionsHistory = sessionDetectionsHistory.filter((r) => r.record_id !== recordId);

    if (latestDetectionData?.record_id === recordId) {
      clearPreviousOutput();
    }

    updateHistoryClassFilterOptions();
    updateOverviewFromSession();
    renderAnalytics();
    renderHistoryCards();
    if (selectedComparisonRecordId === recordId) {
      selectedComparisonRecordId = "";
    }
    renderImageComparison();
  } catch (error) {
    showError(error.message || "Could not delete the detection record.");
  }
}

async function clearAllHistory() {
  if (persistedHistoryRecords.length === 0) return;
  hideError();

  try {
    const response = await fetch(`${API_BASE_URL}/api/history`, { method: "DELETE" });
    if (!response.ok) {
      throw new Error(`Failed to clear history (HTTP ${response.status}).`);
    }

    persistedHistoryRecords = [];
    sessionDetectionsHistory = [];
    if (latestDetectionData) {
      clearPreviousOutput();
    }

    updateHistoryClassFilterOptions();
    updateOverviewFromSession();
    renderAnalytics();
    renderHistoryCards();
    selectedComparisonRecordId = "";
    renderImageComparison();
  } catch (error) {
    showError(error.message || "Could not clear detection history.");
  }
}

function renderHistoryCards() {
  const totalCount = persistedHistoryRecords.length;
  const filtered = getFilteredHistoryRecords();

  historyCountBadge.textContent = `${totalCount} record${totalCount === 1 ? "" : "s"}`;
  clearAllHistoryBtn.disabled = totalCount === 0;

  historyGrid.innerHTML = "";
  if (filtered.length === 0) {
    historyGrid.classList.add("hidden");
    historyEmptyState.classList.remove("hidden");

    if (totalCount === 0) {
      historyEmptyTitle.textContent = "No saved detections yet";
      historyEmptyText.textContent =
        "Successful YOLO26 detections are automatically saved here with original and annotated image links.";
      historyEmptyActionBtn.textContent = "Open Detection Studio";
      historyEmptyActionBtn.dataset.mode = "studio";
    } else {
      historyEmptyTitle.textContent = "No matching detection records";
      historyEmptyText.textContent = "Try adjusting your search query, object class filter, or date filter.";
      historyEmptyActionBtn.textContent = "Reset Filters";
      historyEmptyActionBtn.dataset.mode = "reset-filters";
    }
    return;
  }

  historyEmptyState.classList.add("hidden");
  historyGrid.classList.remove("hidden");

  filtered.forEach((rec) => {
    const detections = rec.detections || [];
    const { sortedClasses, uniqueCount, avgConfidence } = buildClassStats(detections);
    const totalObjects = Number(rec.total_objects ?? detections.length);
    const confThresholdPct =
      typeof rec.confidence_threshold === "number"
        ? `${Math.round(rec.confidence_threshold * 100)}%`
        : "25%";

    const card = document.createElement("article");
    card.className = "history-card";
    card.dataset.recordId = rec.record_id;

    const topChipsHtml = sortedClasses
      .slice(0, 4)
      .map(
        (entry) =>
          `<span class="class-chip"><span>${escapeHtml(entry.label)}</span><span class="class-chip-count">${entry.count}</span></span>`
      )
      .join("");

    card.innerHTML = `
      <div class="history-thumb-wrap">
        <img
          class="history-thumb"
          src="${API_BASE_URL}${rec.output_image_url}"
          alt="Annotated thumbnail for ${escapeHtml(rec.filename)}"
          loading="lazy"
        />
        <div class="history-thumb-badges">
          <span class="badge badge-accent">${totalObjects} object${totalObjects === 1 ? "" : "s"}</span>
          <span class="badge badge-purple">Conf &ge; ${confThresholdPct}</span>
        </div>
      </div>
      <div class="history-card-body">
        <div class="history-card-title-row">
          <span class="history-filename" title="${escapeHtml(rec.filename)}">${escapeHtml(rec.filename)}</span>
          <span class="history-timestamp">${escapeHtml(formatHistoryTimestamp(rec.timestamp))}</span>
        </div>
        <div class="history-stats-row">
          <div class="history-stat">
            <span>Classes</span>
            <strong>${uniqueCount}</strong>
          </div>
          <div class="history-stat">
            <span>Avg Conf</span>
            <strong>${detections.length > 0 ? `${avgConfidence.toFixed(1)}%` : "—"}</strong>
          </div>
          <div class="history-stat">
            <span>Size</span>
            <strong>${rec.image_width}×${rec.image_height}</strong>
          </div>
        </div>
        <div class="class-chips">${topChipsHtml || '<span class="badge badge-muted">No objects</span>'}</div>
        <div class="history-card-actions">
          <button class="btn btn-primary btn-sm btn-reopen" type="button">Reopen</button>
          <button class="btn btn-ghost btn-sm btn-compare" type="button">Compare</button>
          <button class="btn btn-ghost btn-sm btn-analytics" type="button">Analytics</button>
          <button class="btn btn-danger-ghost btn-sm btn-delete" type="button" aria-label="Delete detection record">Delete</button>
        </div>
      </div>
    `;

    card.querySelector(".btn-reopen").addEventListener("click", () => reopenHistoryRecord(rec.record_id));
    card.querySelector(".btn-compare").addEventListener("click", () => {
      selectedComparisonRecordId = rec.record_id;
      switchView("comparisonView");
    });
    card.querySelector(".btn-analytics").addEventListener("click", () => {
      latestDetectionData = rec;
      analyticsScope = "latest";
      scopeLatestBtn.classList.add("active");
      scopeSessionBtn.classList.remove("active");
      switchView("analyticsView");
    });
    card.querySelector(".btn-delete").addEventListener("click", () => deleteHistoryRecord(rec.record_id));

    historyGrid.appendChild(card);
  });
}

async function loadHistoryFromBackend() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/history`);
    if (!response.ok) return;
    const data = await response.json();
    const records = Array.isArray(data.records) ? data.records : [];

    persistedHistoryRecords = records;
    sessionDetectionsHistory = [...records].reverse();

    updateHistoryClassFilterOptions();
    updateOverviewFromSession();
    renderHistoryCards();
    renderImageComparison();
  } catch {
    // Backend may be offline on initial render; checkBackendHealth reports status
  }
}

function renderReports() {
  if (!reportsGrid || !reportsEmptyState) return;

  reportsGrid.innerHTML = "";

  if (persistedHistoryRecords.length === 0) {
    reportsGrid.classList.add("hidden");
    reportsEmptyState.classList.remove("hidden");
    return;
  }

  reportsEmptyState.classList.add("hidden");
  reportsGrid.classList.remove("hidden");

  persistedHistoryRecords.forEach((rec) => {
    const card = document.createElement("article");
    card.className = "history-card";

    card.innerHTML = `
      <div class="history-card-body">
        <div class="history-card-title-row">
          <span class="history-filename">${escapeHtml(rec.filename)}</span>
          <span class="history-timestamp">
            ${escapeHtml(formatHistoryTimestamp(rec.timestamp))}
          </span>
        </div>

        <div class="history-stats-row">
          <div class="history-stat">
            <span>Total Objects</span>
            <strong>${Number(rec.total_objects || 0)}</strong>
          </div>
          <div class="history-stat">
            <span>Model</span>
            <strong>${escapeHtml(rec.model_name || "YOLO")}</strong>
          </div>
        </div>

        <div class="history-card-actions">
          <button class="btn btn-primary btn-sm btn-download-report" type="button">
            Download PDF
          </button>
        </div>
      </div>
    `;

    card.querySelector(".btn-download-report").addEventListener("click", () => {
      downloadDetectionReport(rec.record_id);
    });

    reportsGrid.appendChild(card);
  });
}
async function downloadDetectionReport(recordId) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/history/${encodeURIComponent(recordId)}/report`
    );

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      throw new Error(
        errData?.detail || `Failed to download PDF (HTTP ${response.status}).`
      );
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `VisionX_Report_${recordId}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  } catch (error) {
    showError(error.message || "Could not download PDF report.");
  }
}

historySearchInput.addEventListener("input", renderHistoryCards);
historyClassFilter.addEventListener("change", renderHistoryCards);
historyDateFilter.addEventListener("change", renderHistoryCards);

function resetHistoryFilters() {
  historySearchInput.value = "";
  historyClassFilter.value = "";
  historyDateFilter.value = "";
  renderHistoryCards();
}

historyClearFiltersBtn.addEventListener("click", resetHistoryFilters);
clearAllHistoryBtn.addEventListener("click", clearAllHistory);
historyEmptyActionBtn.addEventListener("click", () => {
  if (historyEmptyActionBtn.dataset.mode === "reset-filters") {
    resetHistoryFilters();
  } else {
    switchView("studioView");
  }
});

/* -------------------- Phase 4: Before & After Image Comparison -------------------- */

function setComparisonSplit(percent) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percent))));
  compareStage.style.setProperty("--split", `${clamped}%`);
  compareSliderInput.value = String(clamped);
  compareSplitPercentLabel.textContent = `${clamped}%`;
}

function setComparisonMode(mode) {
  comparisonMode = mode === "side-by-side" ? "side-by-side" : "slider";
  const isSlider = comparisonMode === "slider";

  compareModeSliderBtn.classList.toggle("active", isSlider);
  compareModeSideBtn.classList.toggle("active", !isSlider);
  compareSliderPanel.classList.toggle("hidden", !isSlider);
  compareSideBySidePanel.classList.toggle("hidden", isSlider);
}

function getComparisonCandidates() {
  if (persistedHistoryRecords.length > 0) {
    return persistedHistoryRecords;
  }
  return latestDetectionData ? [latestDetectionData] : [];
}

function populateComparisonSelect(records) {
  compareRecordSelect.innerHTML = "";
  if (records.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No detection records available";
    compareRecordSelect.appendChild(opt);
    compareRecordSelect.disabled = true;
    return;
  }

  compareRecordSelect.disabled = false;
  records.forEach((rec) => {
    const opt = document.createElement("option");
    opt.value = rec.record_id || "";
    const count = Number(rec.total_objects ?? (rec.detections || []).length);
    opt.textContent = `${rec.filename} (${count} object${count === 1 ? "" : "s"} • ${formatHistoryTimestamp(rec.timestamp)})`;
    compareRecordSelect.appendChild(opt);
  });
}

function renderImageComparison() {
  const candidates = getComparisonCandidates();
  populateComparisonSelect(candidates);

  if (candidates.length === 0) {
    comparisonEmptyState.classList.remove("hidden");
    comparisonContent.classList.add("hidden");
    return;
  }

  const activeRecord =
    candidates.find((r) => r.record_id === selectedComparisonRecordId) ||
    (latestDetectionData && candidates.find((r) => r.record_id === latestDetectionData.record_id)) ||
    candidates[0];

  selectedComparisonRecordId = activeRecord.record_id || "";
  if (selectedComparisonRecordId) {
    compareRecordSelect.value = selectedComparisonRecordId;
  }

  const originalPath = activeRecord.original_image_url || activeRecord.output_image_url;
  const originalUrl = `${API_BASE_URL}${originalPath}`;
  const annotatedUrl = `${API_BASE_URL}${activeRecord.output_image_url}`;
  const totalObjects = Number(activeRecord.total_objects ?? (activeRecord.detections || []).length);

  compareFilenameLabel.textContent = activeRecord.filename || "Uploaded Image";
  compareObjectsBadge.textContent = `${totalObjects} object${totalObjects === 1 ? "" : "s"}`;
  compareResolutionBadge.textContent = `${activeRecord.image_width}×${activeRecord.image_height}`;
  compareModelBadge.textContent = activeRecord.model_name || "yoloe-26s-seg-pf.pt";

  compareBeforeImage.src = originalUrl;
  compareAfterImage.src = annotatedUrl;
  compareSideOriginalImage.src = originalUrl;
  compareSideAnnotatedImage.src = annotatedUrl;

  compareSideOriginalMeta.innerHTML = `<span>${escapeHtml(activeRecord.original_filename || activeRecord.filename)}</span><span>${activeRecord.image_width} × ${activeRecord.image_height} px</span>`;
  compareSideAnnotatedMeta.innerHTML = `<span>${escapeHtml(activeRecord.output_filename)}</span><span>${totalObjects} detected</span>`;

  downloadCompareOriginalBtn.onclick = () =>
    downloadFileFromUrl(originalUrl, activeRecord.original_filename || activeRecord.filename);
  downloadCompareAnnotatedBtn.onclick = () =>
    downloadFileFromUrl(annotatedUrl, activeRecord.output_filename);

  comparisonEmptyState.classList.add("hidden");
  comparisonContent.classList.remove("hidden");
  setComparisonMode(comparisonMode);
}

function updateSplitFromPointer(clientX) {
  const rect = compareStage.getBoundingClientRect();
  if (!rect.width) return;
  const pct = ((clientX - rect.left) / rect.width) * 100;
  setComparisonSplit(pct);
}

compareStage.addEventListener("pointerdown", (event) => {
  isDraggingComparison = true;
  if (typeof compareStage.setPointerCapture === "function") {
    compareStage.setPointerCapture(event.pointerId);
  }
  updateSplitFromPointer(event.clientX);
});

compareStage.addEventListener("pointermove", (event) => {
  if (!isDraggingComparison) return;
  updateSplitFromPointer(event.clientX);
});

["pointerup", "pointercancel"].forEach((evt) => {
  compareStage.addEventListener(evt, () => {
    isDraggingComparison = false;
  });
});

compareSliderInput.addEventListener("input", () => {
  setComparisonSplit(compareSliderInput.value);
});

compareModeSliderBtn.addEventListener("click", () => setComparisonMode("slider"));
compareModeSideBtn.addEventListener("click", () => setComparisonMode("side-by-side"));
compareRecordSelect.addEventListener("change", () => {
  selectedComparisonRecordId = compareRecordSelect.value;
  renderImageComparison();
});

/* -------------------- Initial Setup -------------------- */

switchView("overviewView");
checkBackendHealth();
loadHistoryFromBackend();
