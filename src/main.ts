import Pica from "pica";
import { downloadZip } from "client-zip";
import { encodeIco } from "icojs";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/jetbrains-mono";
import { outputFiles, type OutputFileName } from "./data/output-files";
import "./finder";
import {
  authConfigured,
  getAuthClient,
  getCurrentSession,
  onAuthStateChange,
  QuotaExceededError,
  QuotaServiceError,
} from "./auth";

/* ------------------------------------------------------------------ */
/*  DOM references                                                     */
/* ------------------------------------------------------------------ */
const dropZone = document.getElementById("dropZone") as HTMLElement;
const fileInput = document.getElementById("fileInput") as HTMLInputElement;
const pickBtn = document.getElementById("pickBtn") as HTMLButtonElement;
const settings = document.getElementById("settings") as HTMLElement;
const actions = document.getElementById("actions") as HTMLElement;
const generateBtn = document.getElementById("generateBtn") as HTMLButtonElement;
const statusEl = document.getElementById("status") as HTMLElement;
const appNameInput = document.getElementById("appName") as HTMLInputElement;
const shortNameInput = document.getElementById("shortName") as HTMLInputElement;
const appNameError = document.getElementById("appNameError") as HTMLElement;
const shortNameError = document.getElementById("shortNameError") as HTMLElement;
const themeColorInput = document.getElementById("themeColor") as HTMLInputElement;
const bgColorInput = document.getElementById("bgColor") as HTMLInputElement;
const manifestBgColorInput = document.getElementById("manifestBgColor") as HTMLInputElement;
const backgroundModeInput = document.getElementById("backgroundMode") as HTMLSelectElement;
const iconRadiusInput = document.getElementById("iconRadius") as HTMLInputElement;
const gradientStops = document.getElementById("gradientStops") as HTMLElement;
const addGradientStopButton = document.getElementById("addGradientStop") as HTMLButtonElement;
const gradientAngleInput = document.getElementById("gradientAngle") as HTMLInputElement;
const backgroundImageInput = document.getElementById("backgroundImageInput") as HTMLInputElement;
const backgroundImageButton = document.getElementById("backgroundImageButton") as HTMLButtonElement;
const backgroundImageName = document.getElementById("backgroundImageName") as HTMLElement;
const iconTextInput = document.getElementById("iconText") as HTMLInputElement;
const iconTextColorInput = document.getElementById("iconTextColor") as HTMLInputElement;
const iconFontInput = document.getElementById("iconFont") as HTMLSelectElement;
const stickerInput = document.getElementById("stickerInput") as HTMLInputElement;
const stickerList = document.getElementById("stickerList") as HTMLElement;
const stickerSizeInput = document.getElementById("stickerSize") as HTMLInputElement;
const stickerPositionInput = document.getElementById("stickerPosition") as HTMLSelectElement;
const addStickerButton = document.getElementById("addStickerButton") as HTMLButtonElement;
const logoScaleInput = document.getElementById("logoScale") as HTMLInputElement;
const sourceMeta = document.getElementById("sourceMeta") as HTMLElement;
const sourceName = document.getElementById("sourceName") as HTMLElement;
const sourceDimensions = document.getElementById("sourceDimensions") as HTMLElement;
const siteIcon = document.getElementById("siteIcon") as HTMLElement;
const siteTitle = document.getElementById("siteTitle") as HTMLElement;
const snippetCode = document.getElementById("snippetCode") as HTMLElement;
const copySnippet = document.getElementById("copySnippet") as HTMLButtonElement;
const themeToggle = document.getElementById("themeToggle") as HTMLButtonElement;
const themeLabel = themeToggle.querySelector(".theme-label") as HTMLElement;
const brandLogo = document.querySelector<HTMLImageElement>(".brand-logo");
const steps = [...document.querySelectorAll<HTMLElement>(".steps [data-step]")];
const mobileMenu = document.getElementById("mobileMenu") as HTMLButtonElement;
const mainNav = document.querySelector<HTMLElement>(".main-nav")!;
const floatingHeader = document.querySelector<HTMLElement>(".floating-header")!;
const authTrigger = document.getElementById("authTrigger") as HTMLButtonElement;
const authDialog = document.getElementById("authDialog") as HTMLDialogElement;
const authForm = document.getElementById("authForm") as HTMLFormElement;
const authEmailInput = document.getElementById("authEmail") as HTMLInputElement;
const authPasswordInput = document.getElementById("authPassword") as HTMLInputElement;
const authSubmit = document.getElementById("authSubmit") as HTMLButtonElement;
const authMessage = document.getElementById("authMessage") as HTMLElement;
const authModeToggle = document.getElementById("authModeToggle") as HTMLButtonElement;
const authSignOut = document.getElementById("authSignOut") as HTMLButtonElement;
const authClose = document.getElementById("authClose") as HTMLButtonElement;
const mainNavLinks = [...mainNav.querySelectorAll<HTMLAnchorElement>("a")];
const navPill = mainNav.querySelector<HTMLElement>(".nav-pill");
const navSections = mainNavLinks
  .map((link) => ({ link, section: document.querySelector<HTMLElement>(link.hash) }))
  .filter((item): item is { link: HTMLAnchorElement; section: HTMLElement } => item.section !== null);
const previewIcons = [...document.querySelectorAll<HTMLElement>("[data-icon-size]")];
const generatedAssetButtons = [...document.querySelectorAll<HTMLButtonElement>("[data-download]")];
const startUrlInput = document.getElementById("startUrl") as HTMLInputElement;
const displayModeInput = document.getElementById("displayMode") as HTMLSelectElement;
const orientationInputs = [...document.querySelectorAll<HTMLInputElement>('input[name="orientation"]')];
const safeAreaInput = document.getElementById("safeArea") as HTMLInputElement;
const snippetFrameworkInput = document.getElementById("snippetFramework") as HTMLSelectElement;
const cropZoomInput = document.getElementById("cropZoom") as HTMLInputElement;
const cropXInput = document.getElementById("cropX") as HTMLInputElement;
const cropYInput = document.getElementById("cropY") as HTMLInputElement;
const manifestCode = document.getElementById("manifestCode") as HTMLElement;
const phoneAppName = document.getElementById("phoneAppName") as HTMLElement;
const maskableIcon = document.getElementById("maskableIcon") as HTMLElement;
const copyManifest = document.getElementById("copyManifest") as HTMLButtonElement;
const outputFileCount = `${outputFiles.length} files`;
document.querySelector<HTMLElement>(".contents-count")!.textContent = outputFileCount;

const setActiveNavLink = (activeLink: HTMLAnchorElement) => {
  for (const link of mainNavLinks) {
    const isActive = link === activeLink;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  moveNavPill(activeLink);
};

const moveNavPill = (link: HTMLAnchorElement) => {
  if (!navPill) return;
  const navRect = mainNav.getBoundingClientRect();
  const linkRect = link.getBoundingClientRect();
  const borderLeft = Number.parseFloat(getComputedStyle(mainNav).borderLeftWidth) || 0;
  navPill.style.width = `${linkRect.width}px`;
  navPill.style.transform = `translateX(${linkRect.left - navRect.left - borderLeft}px)`;
};

const navObserver = new IntersectionObserver(
  (entries) => {
    const activeEntry = entries.find((entry) => entry.isIntersecting);
    if (!activeEntry) return;
    const active = navSections.find((item) => item.section === activeEntry.target);
    if (active) setActiveNavLink(active.link);
  },
  { rootMargin: "-30% 0px -60% 0px" }
);
navSections.forEach(({ section }) => navObserver.observe(section));

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */
const PNG_SIZES = [16, 32, 48, 180, 192, 512] as const;
const ICO_SIZES = [16, 32, 48] as const;
const APPLE_SIZE = 180;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;

/* ------------------------------------------------------------------ */
/*  Pica instance — use JS as a fallback if WASM is unavailable         */
/* ------------------------------------------------------------------ */
const pica = Pica({ features: ["js", "wasm", "ww"] });

/* ------------------------------------------------------------------ */
/*  State                                                              */
/* ------------------------------------------------------------------ */
let currentSquareCanvas: HTMLCanvasElement | OffscreenCanvas | null = null;
let sourceDimensionsText = "";
let validationAttempted = false;
let sourceBitmap: ImageBitmap | null = null;
let backgroundBitmap: ImageBitmap | null = null;
let stickers: { id: number; name: string; bitmap: ImageBitmap; layer: StudioLayer }[] = [];
let previewUrls: string[] = [];
let generatedFiles: { name: OutputFileName; input: Blob | string }[] = [];
let previewRevision = 0;
let nextStickerId = 0;
type StudioLayer = { x: number; y: number; size: number; rotation: number };
const logoLayer: StudioLayer = { x: 256, y: 256, size: 368, rotation: 0 };
const textLayer: StudioLayer = { x: 256, y: 425, size: 62, rotation: 0 };
let logoInverted = false;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function setStatus(message: string, type: "" | "success" | "error" = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type} ${/loading|generating/i.test(message) ? "loading" : ""}`;
}

function updateThemeControl() {
  const isDark = document.documentElement.dataset.theme === "dark";
  const nextThemeLabel = isDark ? "light" : "dark";
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  themeToggle.setAttribute("aria-label", `Switch to ${nextThemeLabel} theme`);
  themeToggle.title = `Switch to ${nextThemeLabel} theme`;
  themeLabel.textContent = `${isDark ? "Light" : "Dark"} mode`;
  if (brandLogo) brandLogo.src = isDark ? "/FaviconKit-logo.svg" : "/FaviconKit-logo-black.svg";
  themeColorMeta?.setAttribute("content", isDark ? "#0b1020" : "#f3f6ff");
}

function setCurrentStep(currentStep: number) {
  for (const step of steps) {
    const stepNumber = Number(step.dataset.step);
    const isCurrent = stepNumber === currentStep;
    step.classList.toggle("is-current", isCurrent);
    step.classList.toggle("is-complete", stepNumber < currentStep);
    if (isCurrent) {
      step.setAttribute("aria-current", "step");
    } else {
      step.removeAttribute("aria-current");
    }
  }
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  const applyTheme = () => {
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem("favicon-kit-theme", nextTheme);
    } catch {
      console.warn("Theme preference could not be saved in this browser.");
    }
    updateThemeControl();
  };
  const transitionDocument = document as Document & {
    startViewTransition?: (update: () => void) => unknown;
  };
  if (transitionDocument.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const rect = themeToggle.getBoundingClientRect();
    document.documentElement.style.setProperty("--theme-origin", `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`);
    transitionDocument.startViewTransition.call(document, applyTheme);
  } else {
    applyTheme();
  }
});
try {
  const savedTheme = localStorage.getItem("favicon-kit-theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch {
  console.warn("Theme preference could not be read; using the system preference.");
}
updateThemeControl();

function validateInputs(): string | null {
  const errors: string[] = [];

  const validateText = (
    input: HTMLInputElement,
    errorElement: HTMLElement,
    label: string
  ) => {
    const value = input.value;
    let message = "";

    if (input === appNameInput && value.trim().length === 0) {
      message = "App name is required.";
    } else if (value.length > input.maxLength) {
      message = `${label} must be ${input.maxLength} characters or fewer.`;
    } else if (value.length > 0 && value.trim().length === 0) {
      message = `${label} cannot contain only spaces.`;
    }

    input.setAttribute("aria-invalid", String(Boolean(message)));
    errorElement.textContent = message;
    errorElement.hidden = !message;
    if (message) errors.push(message);
  };

  validateText(appNameInput, appNameError, "App name");
  validateText(shortNameInput, shortNameError, "Short name");

  for (const [input, label] of [
    [themeColorInput, "Theme colour"],
    [bgColorInput, "Background colour"],
    [manifestBgColorInput, "Manifest background colour"],
    [iconTextColorInput, "Text colour"],
  ] as const) {
    const validColor = /^#[\da-f]{6}$/i.test(input.value);
    input.setAttribute("aria-invalid", String(!validColor));
    if (!validColor) errors.push(`${label} must be a valid hex colour.`);
  }

  const startUrl = startUrlInput.value.trim();
  let validStartUrl = startUrl.length <= startUrlInput.maxLength;
  if (startUrl && validStartUrl) {
    try {
      const parsed = new URL(startUrl, window.location.origin);
      validStartUrl = (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !startUrl.startsWith("//") && parsed.origin === window.location.origin;
    } catch {
      validStartUrl = false;
    }
  }
  startUrlInput.setAttribute("aria-invalid", String(!validStartUrl));
  if (!validStartUrl) errors.push("Start URL must be a same-origin path or URL.");

  const allowedDisplayModes = ["standalone", "minimal-ui", "fullscreen", "browser"];
  const validDisplayMode = allowedDisplayModes.includes(displayModeInput.value);
  displayModeInput.setAttribute("aria-invalid", String(!validDisplayMode));
  if (!validDisplayMode) errors.push("Choose a valid display mode.");

  const validBackgroundMode = ["solid", "gradient", "image"].includes(backgroundModeInput.value);
  backgroundModeInput.setAttribute("aria-invalid", String(!validBackgroundMode));
  if (!validBackgroundMode) errors.push("Choose a valid background style.");
  if (backgroundModeInput.value === "image" && !backgroundBitmap) {
    errors.push("Choose a background image or switch to another background style.");
  }
  const validStickerPosition = ["top-right", "top-left", "bottom-right", "bottom-left"].includes(stickerPositionInput.value);
  stickerPositionInput.setAttribute("aria-invalid", String(!validStickerPosition));
  if (!validStickerPosition) errors.push("Choose a valid sticker placement.");

  const allowedFrameworks = ["html", "react", "next", "astro"];
  const validFramework = allowedFrameworks.includes(snippetFrameworkInput.value);
  snippetFrameworkInput.setAttribute("aria-invalid", String(!validFramework));
  if (!validFramework) errors.push("Choose a valid setup snippet format.");

  const validRange = (input: HTMLInputElement) => {
    const value = Number(input.value);
    return Number.isFinite(value) && value >= Number(input.min) && value <= Number(input.max);
  };
  for (const [input, label] of [
    [cropZoomInput, "Crop zoom"],
    [cropXInput, "Horizontal position"],
    [cropYInput, "Vertical position"],
    [safeAreaInput, "Maskable safe area"],
    [logoScaleInput, "Logo scale"],
    [stickerSizeInput, "Sticker size"],
  ] as const) {
    const valid = validRange(input);
    input.setAttribute("aria-invalid", String(!valid));
    if (!valid) errors.push(`${label} is outside its allowed range.`);
  }

  const validOrientation = orientationInputs.some((input) => input.checked && ["any", "portrait", "landscape"].includes(input.value));
  if (!validOrientation) errors.push("Choose a valid icon orientation.");

  return errors[0] ?? null;
}

/**
 * Create an OffscreenCanvas if supported, otherwise a hidden canvas.
 */
function createCanvas(
  width: number,
  height: number
): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Centre-crop an ImageBitmap to a square canvas.
 * This prevents distortion when Pica resizes non-square logos.
 */
function cropToSquare(bitmap: ImageBitmap): HTMLCanvasElement | OffscreenCanvas {
  const baseSize = Math.min(bitmap.width, bitmap.height);
  const zoom = Number(cropZoomInput?.value || 1);
  const size = baseSize / zoom;
  const horizontal = Number(cropXInput?.value || 0) / 100;
  const vertical = Number(cropYInput?.value || 0) / 100;
  const x = (bitmap.width - size) / 2 + horizontal * (bitmap.width - size) / 2;
  const y = (bitmap.height - size) / 2 + vertical * (bitmap.height - size) / 2;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    bitmap,
    x,
    y,
    size,
    size,
    0,
    0,
    size,
    size
  );
  return canvas;
}

function getGradientColors(): string[] {
  return [...gradientStops.querySelectorAll<HTMLInputElement>('input[type="color"]')]
    .map((input) => input.value);
}

function getStickerAnchor(index: number): readonly [number, number] {
  const placementsByAnchor: Record<string, readonly (readonly [number, number])[]> = {
    "top-right": [[0.76, 0.23], [0.24, 0.76], [0.78, 0.76], [0.22, 0.23], [0.5, 0.2]],
    "top-left": [[0.24, 0.23], [0.76, 0.76], [0.22, 0.76], [0.78, 0.23], [0.5, 0.2]],
    "bottom-right": [[0.76, 0.77], [0.24, 0.24], [0.78, 0.24], [0.22, 0.77], [0.5, 0.8]],
    "bottom-left": [[0.24, 0.77], [0.76, 0.24], [0.22, 0.24], [0.78, 0.77], [0.5, 0.8]],
  };
  const placements = placementsByAnchor[stickerPositionInput.value] ?? placementsByAnchor["top-right"];
  return placements[index] ?? placements[0];
}

function renderCompositionCanvas(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  const radius = size * Number(iconRadiusInput.value) / 100;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius);
  ctx.clip();

  if (backgroundModeInput.value === "gradient") {
    const angle = Number(gradientAngleInput.value) * Math.PI / 180;
    const center = size / 2;
    const extent = Math.abs(Math.cos(angle)) * center + Math.abs(Math.sin(angle)) * center;
    const dx = Math.cos(angle) * extent;
    const dy = Math.sin(angle) * extent;
    const gradient = ctx.createLinearGradient(center - dx, center - dy, center + dx, center + dy);
    const colors = getGradientColors();
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  } else if (backgroundModeInput.value === "image" && backgroundBitmap) {
    const scale = Math.max(size / backgroundBitmap.width, size / backgroundBitmap.height);
    const width = backgroundBitmap.width * scale;
    const height = backgroundBitmap.height * scale;
    ctx.drawImage(backgroundBitmap, (size - width) / 2, (size - height) / 2, width, height);
  } else {
    ctx.fillStyle = bgColorInput.value;
    ctx.fillRect(0, 0, size, size);
  }

  if (currentSquareCanvas) {
    const logoSize = logoLayer.size * Number(logoScaleInput.value) / 72;
    ctx.save();
    ctx.translate(logoLayer.x, logoLayer.y);
    ctx.rotate(logoLayer.rotation);
    ctx.shadowColor = "rgba(12, 19, 38, 0.16)";
    ctx.shadowBlur = size * 0.018;
    ctx.shadowOffsetY = size * 0.008;
    ctx.filter = logoInverted ? "invert(1)" : "none";
    ctx.drawImage(currentSquareCanvas, -logoSize / 2, -logoSize / 2, logoSize, logoSize);
    ctx.restore();
  }

  if (iconTextInput.value.trim()) {
    ctx.save();
    ctx.translate(textLayer.x, textLayer.y);
    ctx.rotate(textLayer.rotation);
    ctx.font = `700 ${textLayer.size}px ${iconFontInput.value}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(15, 23, 42, 0.24)";
    ctx.lineWidth = size * 0.012;
    ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
    ctx.shadowBlur = size * 0.02;
    ctx.strokeText(iconTextInput.value.trim(), 0, 0, size * 0.82);
    ctx.fillStyle = iconTextColorInput.value;
    ctx.fillText(iconTextInput.value.trim(), 0, 0, size * 0.82);
    ctx.restore();
  }

  stickers.forEach(({ bitmap, layer }) => {
    ctx.save();
    ctx.translate(layer.x, layer.y);
    ctx.rotate(layer.rotation);
    ctx.shadowColor = "rgba(15, 23, 42, 0.24)";
    ctx.shadowBlur = size * 0.018;
    ctx.drawImage(bitmap, -layer.size / 2, -layer.size / 2, layer.size, layer.size);
    ctx.restore();
  });

  return canvas;
}

/**
 * Resize the square source to `size` and return a PNG Blob.
 * Handles opaque backgrounds (iOS) and optional padding (maskable icons).
 */
async function renderPng(
  source: HTMLCanvasElement | OffscreenCanvas,
  size: number,
  options: { opaque?: boolean; padding?: number } = {}
): Promise<Blob> {
  const { opaque = false, padding = 0 } = options;

  // 1. Resize with Pica (Lanczos, WASM/Worker accelerated)
  const resized = createCanvas(size, size);
  await pica.resize(source, resized, { filter: "lanczos3" });

  // 2. Composite background if opaque, or add padding
  let finalCanvas: HTMLCanvasElement | OffscreenCanvas = resized;

  if (opaque || padding > 0) {
    const output = createCanvas(size, size);
    const ctx = output.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    if (opaque) {
      ctx.fillStyle = bgColorInput.value;
      ctx.fillRect(0, 0, size, size);
    }

    const drawSize = size - padding * 2;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(resized as CanvasImageSource, padding, padding, drawSize, drawSize);
    finalCanvas = output;
  }

  // 3. Export as PNG
  if ("convertToBlob" in finalCanvas) {
    return finalCanvas.convertToBlob({ type: "image/png" });
  }

  return new Promise<Blob>((resolve, reject) => {
    (finalCanvas as HTMLCanvasElement).toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))),
      "image/png"
    );
  });
}

/**
 * Escape user-controlled strings before embedding in the HTML snippet.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ------------------------------------------------------------------ */
/*  File loading                                                       */
/* ------------------------------------------------------------------ */

async function loadBitmap(file: File): Promise<ImageBitmap> {
  const buffer = await file.arrayBuffer();
  return createImageBitmap(new Blob([buffer], { type: file.type }));
}

async function handleFile(file: File | undefined) {
  if (!file) return;

  const allowed = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
  if (file.size === 0) {
    setStatus("That file is empty. Choose a valid image.", "error");
    fileInput.value = "";
    return;
  }
  if (file.size > MAX_FILE_SIZE) {
    setStatus("That image is over 10 MB. Choose a smaller file.", "error");
    fileInput.value = "";
    return;
  }
  if (!allowed.includes(file.type)) {
    setStatus("Unsupported file type. Use PNG, JPEG, SVG, or WebP.", "error");
    fileInput.value = "";
    return;
  }

  setStatus("Loading image…");

  try {
    const bitmap = await loadBitmap(file);
    if (bitmap.width < 1 || bitmap.height < 1 || bitmap.width * bitmap.height > MAX_IMAGE_PIXELS) {
      bitmap.close();
      throw new Error("Image dimensions are invalid or too large.");
    }
    sourceBitmap?.close();
    sourceBitmap = bitmap;
    selectedStudioLayer = "logo";
    document.getElementById("variantToggle")!.removeAttribute("disabled");
    sourceDimensionsText = `${bitmap.width} × ${bitmap.height} px`;
    currentSquareCanvas = cropToSquare(bitmap);
    sourceName.textContent = file.name;
    sourceDimensions.textContent = sourceDimensionsText;
    sourceMeta.hidden = false;
    settings.hidden = false;
    actions.hidden = false;
    copySnippet.disabled = false;
    setCurrentStep(2);
    await refreshPreview();

    setStatus("Image ready. Adjust details and generate.", "success");
  } catch (error) {
    console.error("Image processing failed:", error);
    setStatus("Could not process this image. Try another file.", "error");
  } finally {
    fileInput.value = "";
  }
}

/* ------------------------------------------------------------------ */
/*  Preview                                                            */
/* ------------------------------------------------------------------ */

function updateDetailsPreview() {
  generatedFiles = [];
  generatedAssetButtons.forEach((button) => button.disabled = true);
  const name = appNameInput.value.trim() || "Your app";
  siteTitle.textContent = name;
  phoneAppName.textContent = name;
  siteIcon.style.backgroundColor = themeColorInput.value;
  document.getElementById("themeHex")!.textContent = themeColorInput.value;
  document.getElementById("bgHex")!.textContent = bgColorInput.value;
  document.getElementById("manifestBgHex")!.textContent = manifestBgColorInput.value;
  document.getElementById("iconTextHex")!.textContent = iconTextColorInput.value;
  snippetCode.textContent = generateSetupSnippet();
  manifestCode.textContent = generateManifest();
  document.getElementById("fileCount")!.textContent = outputFileCount;
  document.querySelector<HTMLElement>(".contents-count")!.textContent = outputFileCount;
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);
    const linear = channels.map((channel) =>
      channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
    / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
}

function updateContrastPreview() {
  let background = bgColorInput.value;
  if (backgroundModeInput.value === "gradient") background = getGradientColors()[0] ?? background;
  const ratio = contrastRatio(iconTextColorInput.value, background);
  const ratioElement = document.getElementById("contrastRatio");
  if (ratioElement) {
    const verdict = ratio >= 4.5 ? "Pass" : ratio >= 3 ? "Borderline" : "Fail";
    ratioElement.textContent = `${ratio.toFixed(1)}:1 · ${verdict}`;
    ratioElement.setAttribute("aria-label", `Contrast ratio ${ratio.toFixed(1)} to 1, ${verdict}`);
  }
  const autoFixButton = document.getElementById("autoFixContrast");
  if (autoFixButton) autoFixButton.hidden = ratio >= 4.5;
}

let selectedStudioLayer: "logo" | "text" | number = "text";
let safeZoneVisible = false;
let studioInteraction: "move" | "resize" | "rotate" | null = null;
type StudioSnapshot = { logo: StudioLayer; text: StudioLayer; stickers: Map<number, StudioLayer> };
let studioSnapshot: StudioSnapshot[] = [];
const studioRedo: StudioSnapshot[] = [];

function captureStudioSnapshot(): StudioSnapshot {
  return {
    logo: { ...logoLayer },
    text: { ...textLayer },
    stickers: new Map(stickers.map(({ id, layer }) => [id, { ...layer }])),
  };
}

function updateHistoryButtons() {
  const undoButton = document.getElementById("undoCanvas") as HTMLButtonElement | null;
  const redoButton = document.getElementById("redoCanvas") as HTMLButtonElement | null;
  if (undoButton) undoButton.disabled = studioSnapshot.length === 0;
  if (redoButton) redoButton.disabled = studioRedo.length === 0;
}

function snapshotStudioLayers() {
  studioSnapshot.push(captureStudioSnapshot());
  if (studioSnapshot.length > 40) studioSnapshot.shift();
  studioRedo.length = 0;
  updateHistoryButtons();
}

function getSelectedStudioLayer() {
  if (selectedStudioLayer === "logo") return logoLayer;
  if (selectedStudioLayer === "text") return textLayer;
  return stickers.find(({ id }) => id === selectedStudioLayer)?.layer ?? logoLayer;
}

function applyStudioSnapshot(snapshot: StudioSnapshot) {
  Object.assign(logoLayer, snapshot.logo);
  Object.assign(textLayer, snapshot.text);
  for (const sticker of stickers) {
    const layer = snapshot.stickers.get(sticker.id);
    if (layer) Object.assign(sticker.layer, layer);
  }
}

function drawInteractiveStudioCanvas(artwork: HTMLCanvasElement) {
  const canvas = document.getElementById("studioCanvas") as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, 512, 512);
  ctx.drawImage(artwork, 0, 0);

  if (safeZoneVisible) {
    ctx.save();
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(256, 256, 204.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const layer = getSelectedStudioLayer();
  const selectionSize = selectedStudioLayer === "logo"
    ? layer.size * Number(logoScaleInput.value) / 72
    : layer.size;
  ctx.save();
  ctx.translate(layer.x, layer.y);
  ctx.rotate(layer.rotation);
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  const half = selectionSize / 2;
  ctx.setLineDash([]);
  ctx.strokeRect(-half, -half, layer.size, layer.size);
  for (const [x, y] of [
    [-half, -half], [0, -half], [half, -half],
    [half, 0], [half, half], [0, half],
    [-half, half], [-half, 0],
  ]) {
    ctx.beginPath();
    ctx.rect(x - 5, y - 5, 10, 10);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, -half);
  ctx.lineTo(0, -half - 34);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -half - 34, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

async function refreshPreview() {
  if (sourceBitmap) currentSquareCanvas = cropToSquare(sourceBitmap);
  const revision = ++previewRevision;
  try {
    const artwork = renderCompositionCanvas();
    drawInteractiveStudioCanvas(artwork);
    const [blobs, maskableBlob] = await Promise.all([
      Promise.all(PNG_SIZES.map((size) => renderPng(artwork, size, {
        opaque: size === APPLE_SIZE,
      }))),
      renderPng(artwork, 512, {
        padding: Math.round(512 * (1 - Number(safeAreaInput.value) / 100) / 2),
      }),
    ]);
    if (revision !== previewRevision) return;
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    previewUrls = [...blobs.map((blob) => URL.createObjectURL(blob)), URL.createObjectURL(maskableBlob)];
    const urlsBySize = new Map<number, string>(PNG_SIZES.map((size, index) => [size as number, previewUrls[index]]));
    for (const icon of previewIcons) {
      const url = urlsBySize.get(Number(icon.dataset.iconSize));
      if (url) {
        icon.style.backgroundImage = `url("${url}")`;
        icon.textContent = "";
      }
    }

    const appIcon = previewIcons.find((icon) => icon.dataset.iconSize === "192");
    if (appIcon) siteIcon.style.backgroundImage = appIcon.style.backgroundImage;
    maskableIcon.style.backgroundImage = `url("${previewUrls[previewUrls.length - 1]}")`;
    updateDetailsPreview();
  } catch (error) {
    console.error("Could not refresh the icon preview.", error);
    setStatus("The preview could not be updated. Try a smaller image.", "error");
  }
}

/* ------------------------------------------------------------------ */
/*  Manifest & Snippet Generators                                      */
/* ------------------------------------------------------------------ */

function generateManifest(): string {
  const name = appNameInput.value.trim() || "My App";
  const shortName = shortNameInput.value.trim() || name.slice(0, 12);

  return JSON.stringify(
    {
      name,
      short_name: shortName,
      theme_color: themeColorInput.value,
      background_color: manifestBgColorInput.value,
      display: displayModeInput.value,
      orientation: orientationInputs.find((input) => input.checked)?.value || "any",
      start_url: startUrlInput.value.trim() || "/",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        {
          src: "/icon-512-maskable.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    null,
    2
  );
}

function generateHtmlSnippet(): string {
  const theme = escapeHtml(themeColorInput.value);

  return [
    "<!-- Add these links inside your page's <head> -->",
    '<link rel="icon" type="image/x-icon" href="/favicon.ico">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    `<meta name="theme-color" content="${theme}">`,
  ].join("\n");
}

function generateSetupSnippet(): string {
  const html = generateHtmlSnippet();
  const framework = snippetFrameworkInput.value;
  if (framework === "react") {
    return html;
  }
  if (framework === "next") {
    return `// app/layout.tsx\nexport const metadata = {\n  title: ${JSON.stringify(appNameInput.value.trim() || "My App")},\n  manifest: "/site.webmanifest",\n  icons: {\n    icon: [\n      { url: "/favicon.ico" },\n      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },\n      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },\n    ],\n    apple: "/apple-touch-icon.png",\n  },\n};\n\n// Place generated icon files in the public/ directory.`;
  }
  if (framework === "astro") {
    return `---\n// src/layouts/Base.astro\nconst themeColor = ${JSON.stringify(themeColorInput.value)};\n---\n<head>\n  <link rel="icon" href="/favicon.ico" sizes="any" />\n  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />\n  <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />\n  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />\n  <link rel="manifest" href="/site.webmanifest" />\n  <meta name="theme-color" content={themeColor} />\n</head>`;
  }
  return html;
}

function generateReadme(): string {
  return [
    "Favicon Kit – generated entirely in your browser.",
    "",
    "Files:",
    "  favicon.ico             – multi-size (16/32/48) legacy fallback",
    "  favicon-16x16.png       – Google search results",
    "  favicon-32x32.png       – modern PNG fallback",
    "  apple-touch-icon.png    – iOS home screen (180×180, opaque)",
    "  icon-192.png            – Android launcher",
    "  icon-512.png            – PWA install / splash",
    "  icon-512-maskable.png   – Android adaptive icon (safe zone)",
    "  site.webmanifest        – Web App Manifest",
    "  head-snippet.html       – copy-paste into your <head>",
    "  framework-setup.txt    – setup snippet for your selected framework",
    "",
    "Place the generated files in your site's public root.",
    "Then paste head-snippet.html inside the <head> of your page.",
    "If the old icon remains, open a private window or clear the browser's favicon cache.",
    "",
    "— Generated with the Asset-to-Favicon & Manifest Generator",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/*  Generate & Download                                                */
/* ------------------------------------------------------------------ */

async function generateAndDownload() {
  if (!currentSquareCanvas && !iconTextInput.value.trim() && stickers.length === 0) {
    setStatus("Add an image, text or sticker before generating your icon.", "error");
    return;
  }

  const validationError = validateInputs();
  if (validationError) {
    validationAttempted = true;
    setStatus(validationError, "error");
    const invalidInput = document.querySelector<HTMLInputElement>('[aria-invalid="true"]');
    invalidInput?.focus();
    return;
  }
  validationAttempted = false;

  generateBtn.disabled = true;
  generateBtn.classList.add("is-loading");
  generateBtn.querySelector("span")!.textContent = "Building your kit";
  setStatus("Generating assets…");

  try {
    const source = renderCompositionCanvas();

    // 1. Render all PNG sizes in parallel (Pica uses WASM/Worker)
    const [pngBlobs, maskableBlob] = await Promise.all([
      Promise.all(
      PNG_SIZES.map((size) =>
        renderPng(source, size, {
          opaque: size === APPLE_SIZE,
        })
      )
      ),
      renderPng(source, 512, { padding: Math.round(512 * (1 - Number(safeAreaInput.value) / 100) / 2) }),
    ]);

    const blobBySize = Object.fromEntries(
      PNG_SIZES.map((size, i) => [size, pngBlobs[i]])
    ) as Record<number, Blob>;

    // 2. Build favicon.ico with icojs
    const icoBuffers = await Promise.all(
      ICO_SIZES.map(async (size) => ({
        buffer: await blobBySize[size].arrayBuffer(),
      }))
    );
    const icoArray = await encodeIco(icoBuffers);
    const icoArrayBuffer = new ArrayBuffer(icoArray.byteLength);
    new Uint8Array(icoArrayBuffer).set(icoArray);
    const icoBlob = new Blob([icoArrayBuffer], { type: "image/x-icon" });

    // 3. Text assets
    const manifest = generateManifest();
    const htmlSnippet = generateHtmlSnippet();
    const frameworkSnippet = generateSetupSnippet();
    const readme = generateReadme();

    // 4. Bundle with client-zip (streaming, no JSZip)
    const fileContents = new Map<string, Blob | string>([
      ["favicon.ico", icoBlob],
      ["favicon-16x16.png", blobBySize[16]],
      ["favicon-32x32.png", blobBySize[32]],
      ["apple-touch-icon.png", blobBySize[180]],
      ["icon-192.png", blobBySize[192]],
      ["icon-512.png", blobBySize[512]],
      ["icon-512-maskable.png", maskableBlob],
      ["site.webmanifest", manifest],
      ["head-snippet.html", htmlSnippet],
      ["framework-setup.txt", frameworkSnippet],
      ["README.txt", readme],
    ]);
    if (fileContents.size !== outputFiles.length) {
      throw new Error("Generated file contents do not match the output file list.");
    }

    const files = outputFiles.map(({ name }) => {
      const input = fileContents.get(name);
      if (input === undefined) {
        throw new Error(`No generated content found for ${name}.`);
      }
      return { name, input };
    });
    generatedFiles = files;
    for (const button of generatedAssetButtons) button.disabled = false;

    const zipBlob = await downloadZip(files).blob();

    // 5. Trigger download
    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "favicons-kit.zip";
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setStatus(`Kit downloaded · ${outputFiles.length} files`, "success");
    setCurrentStep(3);
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      setStatus(error.message, "error");
      if (error.requiresSignup) window.dispatchEvent(new Event("favicon-quota-exhausted"));
      return;
    }
    if (error instanceof QuotaServiceError) {
      console.error("Could not authorize favicon creation.", error);
      setStatus(error.message, "error");
      return;
    }
    console.error(error);
    setStatus(
      `Generation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      "error"
    );
  } finally {
    generateBtn.disabled = false;
    generateBtn.classList.remove("is-loading");
    copySnippet.disabled = false;
    generateBtn.querySelector("span")!.textContent = "Download all (.zip)";
  }
}

/* ------------------------------------------------------------------ */
/*  Event wiring                                                       */
/* ------------------------------------------------------------------ */

type AuthMode = "sign-in" | "sign-up";
let authMode: AuthMode = "sign-in";
let currentSession: Awaited<ReturnType<typeof getCurrentSession>> = null;

const setAuthMessage = (message: string, isError = false) => {
  authMessage.textContent = message;
  authMessage.classList.toggle("error", isError);
};

const setAuthMode = (mode: AuthMode) => {
  authMode = mode;
  authSubmit.textContent = mode === "sign-up" ? "Create account" : "Sign in";
  authModeToggle.textContent = mode === "sign-up"
    ? "Already have an account? Sign in"
    : "New here? Create a free account";
  authPasswordInput.autocomplete = mode === "sign-up" ? "new-password" : "current-password";
  setAuthMessage("");
};

const updateAuthControls = (session: typeof currentSession) => {
  currentSession = session;
  authTrigger.textContent = session ? "Account" : "Sign in";
  authForm.hidden = Boolean(session);
  authModeToggle.hidden = Boolean(session);
  authSignOut.hidden = !session;
  if (session) {
    setAuthMessage(`Signed in as ${session.user.email ?? "your account"}.`);
  }
};

authTrigger.addEventListener("click", () => {
  if (currentSession) {
    setAuthMessage(`Signed in as ${currentSession.user.email ?? "your account"}.`);
  } else if (!authConfigured) {
    setAuthMessage("Sign-in is not configured yet. Add the public Supabase settings and reload.", true);
  } else {
    setAuthMode("sign-in");
  }
  authDialog.showModal();
});
authClose.addEventListener("click", () => authDialog.close());
authDialog.addEventListener("click", (event) => {
  if (event.target === authDialog) authDialog.close();
});
authModeToggle.addEventListener("click", () => {
  setAuthMode(authMode === "sign-in" ? "sign-up" : "sign-in");
});
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const authClient = getAuthClient();
  if (!authClient) {
    setAuthMessage("Sign-in is not configured yet. Add the public Supabase settings and reload.", true);
    return;
  }

  authSubmit.disabled = true;
  setAuthMessage(authMode === "sign-up" ? "Creating your account…" : "Signing in…");
  try {
    const result = authMode === "sign-up"
      ? await authClient.auth.signUp({
        email: authEmailInput.value.trim(),
        password: authPasswordInput.value,
        options: { emailRedirectTo: window.location.origin },
      })
      : await authClient.auth.signInWithPassword({
        email: authEmailInput.value.trim(),
        password: authPasswordInput.value,
      });

    if (result.error) {
      console.error("Supabase authentication failed.", result.error);
      setAuthMessage(
        "We couldn't complete that request. Check your email, password, and email verification, then try again.",
        true
      );
    } else if (authMode === "sign-up" && !result.data.session) {
      setAuthMessage("Check your inbox for a confirmation link to finish creating your account.");
    } else {
      updateAuthControls(result.data.session);
      authDialog.close();
    }
  } catch (error) {
    console.error("Supabase authentication request failed.", error);
    setAuthMessage("Sign-in is temporarily unavailable. Please try again.", true);
  } finally {
    authSubmit.disabled = false;
  }
});
authSignOut.addEventListener("click", async () => {
  const authClient = getAuthClient();
  if (!authClient) return;
  const { error } = await authClient.auth.signOut();
  if (error) {
    console.error("Could not sign out.", error);
    setAuthMessage("Sign-out failed. Please try again.", true);
    return;
  }
  updateAuthControls(null);
  authDialog.close();
});

onAuthStateChange(updateAuthControls);
void getCurrentSession()
  .then(updateAuthControls)
  .catch((error: unknown) => {
    console.error("Could not restore the Supabase session.", error);
    setAuthMessage("Your sign-in status could not be checked. Reload the page and try again.", true);
  });
window.addEventListener("favicon-quota-exhausted", () => {
  if (currentSession || !authConfigured) return;
  setAuthMode("sign-up");
  setAuthMessage("Daily limit reached. Sign up for a free account to continue.");
  if (!authDialog.open) authDialog.showModal();
});

pickBtn.addEventListener("click", () => fileInput.click());
const setMobileMenuOpen = (open: boolean) => {
  mobileMenu.setAttribute("aria-expanded", String(open));
  mobileMenu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  mainNav.classList.toggle("mobile-open", open);
};
mobileMenu.addEventListener("click", () => {
  setMobileMenuOpen(mobileMenu.getAttribute("aria-expanded") !== "true");
});
mainNavLinks.forEach((link) => link.addEventListener("click", () => {
  setMobileMenuOpen(false);
}));
document.addEventListener("pointerdown", (event) => {
  if (event.target instanceof Node && !floatingHeader.contains(event.target)) setMobileMenuOpen(false);
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMobileMenuOpen(false);
});
document.querySelector(".contents-panel")?.setAttribute("open", "");
document.getElementById("changeImage")!.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
  void handleFile(fileInput.files?.[0]);
});

const setBackgroundControlVisibility = () => {
  document.getElementById("solidBackgroundControl")!.hidden = backgroundModeInput.value !== "solid";
  document.getElementById("gradientBackgroundControl")!.hidden = backgroundModeInput.value !== "gradient";
  document.getElementById("imageBackgroundControl")!.hidden = backgroundModeInput.value !== "image";
};

let compositionRefreshFrame = 0;
const scheduleCompositionRefresh = () => {
  if (compositionRefreshFrame) return;
  compositionRefreshFrame = window.requestAnimationFrame(() => {
    compositionRefreshFrame = 0;
    void refreshPreview();
  });
};

const refreshValidationFeedback = () => {
  if (!validationAttempted) return;
  const validationError = validateInputs();
  if (validationError) {
    setStatus(validationError, "error");
  } else {
    validationAttempted = false;
    setStatus("Image ready. Adjust details and generate.", "success");
  }
};

const refreshDesignStatus = () => {
  if (validationAttempted) {
    refreshValidationFeedback();
    return;
  }
  if (sourceBitmap) {
    setStatus("Image ready. Adjust details and generate.", "success");
  } else if (iconTextInput.value.trim() || stickers.length > 0) {
    setStatus("Design ready. Add an app name and generate.", "success");
  } else {
    setStatus("Add an image, text or sticker to start designing.");
  }
};

const syncGradientStopControls = () => {
  const stops = [...gradientStops.querySelectorAll<HTMLInputElement>('input[type="color"]')];
  gradientStops.querySelectorAll<HTMLButtonElement>("button").forEach((button) => {
    button.disabled = stops.length <= 2;
  });
  addGradientStopButton.disabled = stops.length >= 5;
};

const updateStickerList = () => {
  stickerList.replaceChildren();
  if (stickers.length === 0) {
    const empty = document.createElement("span");
    empty.className = "empty-stickers";
    empty.textContent = "No stickers yet";
    stickerList.append(empty);
    return;
  }
  for (const sticker of stickers) {
    const row = document.createElement("div");
    row.className = `sticker-item${selectedStudioLayer === sticker.id ? " is-selected" : ""}`;
    const name = document.createElement("button");
    name.type = "button";
    name.className = "sticker-select";
    name.textContent = sticker.name;
    name.setAttribute("aria-pressed", String(selectedStudioLayer === sticker.id));
    const selectSticker = () => {
      selectedStudioLayer = sticker.id;
      updateStickerList();
      void refreshPreview();
    };
    name.addEventListener("click", selectSticker);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove sticker ${sticker.name}`);
    remove.addEventListener("click", () => {
      const index = stickers.findIndex((entry) => entry.id === sticker.id);
      if (index < 0) return;
      stickers[index].bitmap.close();
      stickers.splice(index, 1);
      if (selectedStudioLayer === sticker.id) selectedStudioLayer = "logo";
      updateStickerList();
      refreshDesignStatus();
      scheduleCompositionRefresh();
    });
    row.append(name, remove);
    stickerList.append(row);
  }
};

const replaceGradientStops = (colors: string[]) => {
  gradientStops.replaceChildren();
  colors.forEach((color, index) => {
    const label = document.createElement("label");
    label.className = "gradient-stop";
    const title = document.createElement("span");
    title.textContent = index === 0 ? "Start" : index === colors.length - 1 ? "End" : `Stop ${index + 1}`;
    const input = document.createElement("input");
    input.type = "color";
    input.value = color;
    input.setAttribute("aria-label", `Gradient ${title.textContent.toLowerCase()} colour`);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove gradient stop ${index + 1}`);
    remove.addEventListener("click", () => {
      if (gradientStops.querySelectorAll('input[type="color"]').length <= 2) return;
      const updated = getGradientColors();
      updated.splice(index, 1);
      replaceGradientStops(updated);
      scheduleCompositionRefresh();
    });
    label.append(title, input, remove);
    gradientStops.append(label);
  });
  syncGradientStopControls();
};

backgroundModeInput.addEventListener("change", () => {
  setBackgroundControlVisibility();
  updateDetailsPreview();
  refreshValidationFeedback();
  refreshDesignStatus();
  scheduleCompositionRefresh();
});
bgColorInput.addEventListener("input", () => {
  document.getElementById("bgHex")!.textContent = bgColorInput.value;
});
iconRadiusInput.addEventListener("input", () => {
  document.getElementById("iconRadiusValue")!.textContent = `${iconRadiusInput.value}%`;
  document.documentElement.style.setProperty("--icon-radius", `${iconRadiusInput.value}%`);
  scheduleCompositionRefresh();
});
gradientStops.addEventListener("input", (event) => {
  if ((event.target as HTMLElement).matches('input[type="color"]')) scheduleCompositionRefresh();
});
addGradientStopButton.addEventListener("click", () => {
  const colors = getGradientColors();
  if (colors.length >= 5) return;
  const firstHex = colors[colors.length - 2] ?? "#000000";
  const secondHex = colors[colors.length - 1] ?? "#ffffff";
  const midpoint = [1, 3, 5]
    .map((offset) => {
      const first = Number.parseInt(firstHex.slice(offset, offset + 2), 16);
      const second = Number.parseInt(secondHex.slice(offset, offset + 2), 16);
      return Math.round((first + second) / 2).toString(16).padStart(2, "0");
    })
    .join("");
  colors.splice(colors.length - 1, 0, `#${midpoint}`);
  replaceGradientStops(colors);
  scheduleCompositionRefresh();
});
gradientAngleInput.addEventListener("input", () => {
  document.getElementById("gradientAngleValue")!.textContent = `${gradientAngleInput.value}°`;
  scheduleCompositionRefresh();
});
backgroundImageButton.addEventListener("click", () => backgroundImageInput.click());
backgroundImageInput.addEventListener("change", async () => {
  const file = backgroundImageInput.files?.[0];
  backgroundImageInput.value = "";
  if (!file) return;
  if (file.size === 0 || file.size > MAX_FILE_SIZE || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setStatus("Choose a PNG, JPEG or WebP background under 10 MB.", "error");
    return;
  }
  try {
    const bitmap = await loadBitmap(file);
    if (bitmap.width < 1 || bitmap.height < 1 || bitmap.width * bitmap.height > MAX_IMAGE_PIXELS) {
      bitmap.close();
      throw new Error("Background image dimensions are invalid or too large.");
    }
    backgroundBitmap?.close();
    backgroundBitmap = bitmap;
    backgroundImageName.textContent = file.name;
    backgroundModeInput.value = "image";
    setBackgroundControlVisibility();
    updateDetailsPreview();
    refreshValidationFeedback();
    refreshDesignStatus();
    scheduleCompositionRefresh();
  } catch (error) {
    console.error("Background image could not be loaded.", error);
    setStatus("Could not process that background image. Try another file.", "error");
  }
});
document.querySelectorAll<HTMLButtonElement>("[data-template]").forEach((button) => {
  button.addEventListener("click", () => {
    const templates: Record<string, { colors: string[]; theme: string }> = {
      aurora: { colors: ["#635bff", "#ff7a90"], theme: "#635bff" },
      sunset: { colors: ["#ff6b4a", "#ffbf5e"], theme: "#f15b42" },
      ocean: { colors: ["#087eaa", "#56d9c5"], theme: "#087eaa" },
      mono: { colors: ["#111827", "#64748b"], theme: "#334155" },
    };
    const template = templates[button.dataset.template ?? ""];
    if (!template) return;
    document.querySelectorAll<HTMLButtonElement>("[data-template]").forEach((item) => {
      const selected = item === button;
      item.classList.toggle("is-selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    backgroundModeInput.value = "gradient";
    themeColorInput.value = template.theme;
    replaceGradientStops(template.colors);
    setBackgroundControlVisibility();
    updateDetailsPreview();
    refreshValidationFeedback();
    scheduleCompositionRefresh();
  });
});
addStickerButton.addEventListener("click", () => stickerInput.click());
stickerInput.addEventListener("change", async () => {
  const files = [...(stickerInput.files ?? [])];
  stickerInput.value = "";
  if (stickers.length + files.length > 5) {
    setStatus("Add up to five stickers to one icon.", "error");
    return;
  }
  for (const file of files) {
    if (file.size === 0 || file.size > MAX_FILE_SIZE || !["image/png", "image/jpeg", "image/svg+xml", "image/webp"].includes(file.type)) {
      setStatus(`Could not add ${file.name}. Use a PNG, JPEG, SVG or WebP under 10 MB.`, "error");
      continue;
    }
    try {
      const bitmap = await loadBitmap(file);
      if (bitmap.width < 1 || bitmap.height < 1 || bitmap.width * bitmap.height > MAX_IMAGE_PIXELS) {
        bitmap.close();
        throw new Error("Sticker dimensions are invalid or too large.");
      }
      const id = nextStickerId++;
      const [x, y] = getStickerAnchor(stickers.length);
      stickers.push({
        id,
        name: file.name,
        bitmap,
        layer: { x: x * 512, y: y * 512, size: 512 * Number(stickerSizeInput.value) / 100, rotation: 0 },
      });
      selectedStudioLayer = id;
    } catch (error) {
      console.error(`Sticker image could not be loaded: ${file.name}`, error);
      setStatus(`Could not process ${file.name}. Try another image.`, "error");
    }
  }
  updateStickerList();
  refreshDesignStatus();
  scheduleCompositionRefresh();
});
stickerSizeInput.addEventListener("input", () => {
  document.getElementById("stickerSizeValue")!.textContent = `${stickerSizeInput.value}%`;
  stickers.forEach(({ layer }) => { layer.size = 512 * Number(stickerSizeInput.value) / 100; });
  scheduleCompositionRefresh();
});
stickerPositionInput.addEventListener("change", () => {
  stickers.forEach((sticker, index) => {
    const [x, y] = getStickerAnchor(index);
    sticker.layer.x = x * 512;
    sticker.layer.y = y * 512;
  });
  scheduleCompositionRefresh();
});
logoScaleInput.addEventListener("input", () => {
  document.getElementById("logoScaleValue")!.textContent = `${logoScaleInput.value}%`;
  scheduleCompositionRefresh();
});

["dragenter", "dragover"].forEach((event) =>
  dropZone.addEventListener(event, (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  })
);

["dragleave", "drop"].forEach((event) =>
  dropZone.addEventListener(event, (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
  })
);

dropZone.addEventListener("drop", (e) => {
  const file = (e as DragEvent).dataTransfer?.files?.[0];
  void handleFile(file);
});

generateBtn.addEventListener("click", () => void generateAndDownload());

document.querySelectorAll<HTMLButtonElement>("[data-preview]").forEach((tab) => {
  tab.addEventListener("click", () => {
    const panel = tab.dataset.preview;
    document.querySelectorAll("[data-preview]").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll("[data-pane]").forEach((item) => item.classList.toggle("active", item.getAttribute("data-pane") === panel));
  });
});

generatedAssetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const file = generatedFiles.find((entry) => entry.name === button.dataset.download);
    if (!file) return;
    const blob = file.input instanceof Blob ? file.input : new Blob([file.input], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
});

copyManifest.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(generateManifest());
    copyManifest.textContent = "Copied";
    setTimeout(() => { copyManifest.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg> Copy'; }, 1600);
  } catch {
    setStatus("Clipboard access is unavailable in this browser.", "error");
  }
});

[appNameInput, shortNameInput, themeColorInput, bgColorInput, manifestBgColorInput, startUrlInput, displayModeInput, snippetFrameworkInput, ...orientationInputs].forEach((input) =>
  input.addEventListener("input", () => {
    const shouldValidate = input === appNameInput || input === shortNameInput || validationAttempted;
    const validationError = shouldValidate ? validateInputs() : null;
    if (validationAttempted) {
      if (validationError) {
        setStatus(validationError, "error");
      } else {
        validationAttempted = false;
        setStatus("Image ready. Adjust details and generate.", "success");
      }
    }
    updateDetailsPreview();
    if (input === bgColorInput) scheduleCompositionRefresh();
  })
);

[iconTextColorInput, iconTextInput, iconFontInput].forEach((input) => {
  input.addEventListener("input", () => {
    updateDetailsPreview();
    if (input === iconTextInput) refreshDesignStatus();
    scheduleCompositionRefresh();
  });
  input.addEventListener("change", scheduleCompositionRefresh);
});

[cropZoomInput, cropXInput, cropYInput].forEach((input) => input.addEventListener("input", () => {
  document.getElementById("zoomValue")!.textContent = `${Number(cropZoomInput.value).toFixed(2).replace(/0$/, "").replace(/\.0$/, "")}×`;
  document.getElementById("cropXValue")!.textContent = cropXInput.value === "0" ? "Center" : `${cropXInput.value}%`;
  document.getElementById("cropYValue")!.textContent = cropYInput.value === "0" ? "Center" : `${cropYInput.value}%`;
  scheduleCompositionRefresh();
}));

safeAreaInput.addEventListener("input", () => {
  document.getElementById("safeAreaValue")!.textContent = `${safeAreaInput.value}%`;
  scheduleCompositionRefresh();
});

setBackgroundControlVisibility();
replaceGradientStops(getGradientColors());
updateStickerList();
document.getElementById("autoFixContrast")?.addEventListener("click", () => {
  let background = bgColorInput.value;
  if (backgroundModeInput.value === "gradient") background = getGradientColors()[0] ?? background;
  iconTextColorInput.value = contrastRatio("#ffffff", background) >= contrastRatio("#111827", background)
    ? "#ffffff"
    : "#111827";
  document.getElementById("iconTextHex")!.textContent = iconTextColorInput.value;
  updateContrastPreview();
  scheduleCompositionRefresh();
});
iconTextColorInput.addEventListener("input", updateContrastPreview);
bgColorInput.addEventListener("input", updateContrastPreview);
gradientStops.addEventListener("input", updateContrastPreview);
updateContrastPreview();
void refreshPreview();

copySnippet.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(generateSetupSnippet());
    copySnippet.textContent = "Copied";
    setTimeout(() => (copySnippet.textContent = "Copy"), 1600);
  } catch {
    setStatus("Clipboard access is unavailable in this browser.", "error");
  }
});

generateBtn.disabled = false;
generateBtn.classList.remove("is-loading");

document.querySelectorAll<HTMLButtonElement>(".preview-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".preview-tab").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll<HTMLButtonElement>(".preview-tab").forEach((item) => {
      item.setAttribute("aria-selected", String(item === tab));
    });
    document.querySelectorAll<HTMLElement>(".preview-pane").forEach((pane) => {
      pane.classList.toggle("active", pane.dataset.pane === tab.dataset.preview);
    });
  });
});

document.querySelectorAll<HTMLButtonElement>("[data-framework]").forEach((tab) => {
  tab.addEventListener("click", () => {
    snippetFrameworkInput.value = tab.dataset.framework === "react" ? "react" : tab.dataset.framework === "next" ? "next" : tab.dataset.framework === "astro" ? "astro" : "html";
    document.querySelectorAll<HTMLButtonElement>("[data-framework]").forEach((item) => {
      item.classList.toggle("active", item === tab);
      item.setAttribute("aria-selected", String(item === tab));
    });
    snippetCode.textContent = generateSetupSnippet();
    const language = tab.textContent?.trim() ?? "HTML";
    document.getElementById("snippetLanguage")!.textContent = language;
    document.getElementById("setupLocation")!.textContent =
      tab.dataset.framework === "next"
        ? "Place generated files in public/; use the app/layout.tsx metadata shown."
        : tab.dataset.framework === "astro"
          ? "Put the files in public/; add this snippet to your layout."
          : tab.dataset.framework === "react"
            ? "Put the files in public/; add the snippet to index.html."
            : "Put the files in the site root; paste the snippet into <head>.";
  });
});

const frameworkTabs = [...document.querySelectorAll<HTMLButtonElement>("[data-framework]")];
const frameworkPill = document.querySelector<HTMLElement>(".snippet-pill");
const moveFrameworkPill = (tab: HTMLButtonElement) => {
  if (!frameworkPill) return;
  frameworkPill.style.width = `${tab.offsetWidth}px`;
  frameworkPill.style.transform = `translateX(${tab.offsetLeft}px)`;
};
frameworkTabs.forEach((tab) => {
  tab.addEventListener("pointerenter", () => moveFrameworkPill(tab));
  tab.addEventListener("focus", () => moveFrameworkPill(tab));
});
const snippetTabs = document.querySelector<HTMLElement>(".snippet-tabs");
snippetTabs?.addEventListener("pointerleave", () => {
  const activeTab = frameworkTabs.find((tab) => tab.classList.contains("active"));
  if (activeTab) moveFrameworkPill(activeTab);
});
snippetTabs?.addEventListener("focusout", (event) => {
  if ((event.relatedTarget as Node | null)?.parentElement?.closest(".snippet-tabs")) return;
  const activeTab = frameworkTabs.find((tab) => tab.classList.contains("active"));
  if (activeTab) moveFrameworkPill(activeTab);
});
frameworkTabs.forEach((tab) => {
  tab.addEventListener("click", () => moveFrameworkPill(tab));
});
window.addEventListener("resize", () => {
  const activeTab = frameworkTabs.find((tab) => tab.classList.contains("active"));
  if (activeTab) moveFrameworkPill(activeTab);
});

const studioCanvas = document.getElementById("studioCanvas") as HTMLCanvasElement | null;
const canvasFrame = document.querySelector<HTMLElement>(".canvas-clay-frame");
const studioAccordions = [...document.querySelectorAll<HTMLDetailsElement>(".tool-accordion")];
const activateFirstStudioAccordion = () => {
  studioAccordions.forEach((accordion, index) => { accordion.open = index === 0; });
};
studioAccordions.forEach((accordion) => accordion.addEventListener("toggle", () => {
  if (!accordion.open) return;
  studioAccordions.forEach((other) => {
    if (other !== accordion) other.open = false;
  });
}));
activateFirstStudioAccordion();
window.addEventListener("pageshow", activateFirstStudioAccordion);
let dragOffset = { x: 0, y: 0 };

function canvasPoint(event: PointerEvent) {
  if (!studioCanvas) return { x: 256, y: 256 };
  const rect = studioCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (512 / rect.width),
    y: (event.clientY - rect.top) * (512 / rect.height),
  };
}

function layerPoint(point: { x: number; y: number }, layer: StudioLayer) {
  const dx = point.x - layer.x;
  const dy = point.y - layer.y;
  const cosine = Math.cos(layer.rotation);
  const sine = Math.sin(layer.rotation);
  return { x: dx * cosine + dy * sine, y: -dx * sine + dy * cosine };
}

if (studioCanvas) {
  studioCanvas.addEventListener("pointerdown", (event) => {
    const point = canvasPoint(event);
    let target: "logo" | "text" | number | null = null;
    for (const sticker of [...stickers].reverse()) {
      const local = layerPoint(point, sticker.layer);
      if (Math.abs(local.x) <= sticker.layer.size / 2 && Math.abs(local.y) <= sticker.layer.size / 2) {
        target = sticker.id;
        break;
      }
    }
    if (target === null && iconTextInput.value.trim()) {
      const local = layerPoint(point, textLayer);
      if (Math.abs(local.x) <= textLayer.size / 2 && Math.abs(local.y) <= textLayer.size / 2) target = "text";
    }
    if (target === null && currentSquareCanvas) {
      const local = layerPoint(point, logoLayer);
      const halfLogo = logoLayer.size * Number(logoScaleInput.value) / 144;
      if (Math.abs(local.x) <= halfLogo && Math.abs(local.y) <= halfLogo) target = "logo";
    }
    if (target !== null) selectedStudioLayer = target;
    const layer = getSelectedStudioLayer();
    const selectionSize = selectedStudioLayer === "logo"
      ? layer.size * Number(logoScaleInput.value) / 72
      : layer.size;
    const local = layerPoint(point, layer);
    const half = selectionSize / 2;
    if (Math.hypot(local.x, local.y + half + 34) < 24) {
      studioInteraction = "rotate";
      snapshotStudioLayers();
    } else if (Math.hypot(local.x - half, local.y - half) < 24) {
      studioInteraction = "resize";
      snapshotStudioLayers();
    } else {
      if (target === null) return;
      studioInteraction = "move";
      dragOffset = { x: layer.x - point.x, y: layer.y - point.y };
      snapshotStudioLayers();
    }
    updateStickerList();
    void refreshPreview();
    studioCanvas.setPointerCapture(event.pointerId);
  });

  studioCanvas.addEventListener("pointermove", (event) => {
    if (!studioInteraction) return;
    const point = canvasPoint(event);
    const layer = getSelectedStudioLayer();
    if (studioInteraction === "move") {
      let nextX = Math.max(0, Math.min(512, point.x + dragOffset.x));
      let nextY = Math.max(0, Math.min(512, point.y + dragOffset.y));
      canvasFrame?.classList.remove("snap-x", "snap-y");
      if (Math.abs(nextX - 256) < 14) {
        nextX = 256;
        canvasFrame?.classList.add("snap-x");
      }
      if (Math.abs(nextY - 256) < 14) {
        nextY = 256;
        canvasFrame?.classList.add("snap-y");
      }
      layer.x = nextX;
      layer.y = nextY;
    } else if (studioInteraction === "resize") {
      layer.size = Math.max(36, Math.min(460, Math.hypot(point.x - layer.x, point.y - layer.y) * 2));
    } else if (studioInteraction === "rotate") {
      layer.rotation = Math.atan2(point.y - layer.y, point.x - layer.x) + Math.PI / 2;
    }
    void refreshPreview();
  });

  const endCanvasInteraction = () => {
    studioInteraction = null;
    dragOffset = { x: 0, y: 0 };
    canvasFrame?.classList.remove("snap-x", "snap-y");
  };
  studioCanvas.addEventListener("pointerup", endCanvasInteraction);
  studioCanvas.addEventListener("pointercancel", endCanvasInteraction);
}

document.getElementById("undoCanvas")?.addEventListener("click", () => {
  if (studioSnapshot.length === 0) return;
  studioRedo.push(captureStudioSnapshot());
  applyStudioSnapshot(studioSnapshot.pop()!);
  updateHistoryButtons();
  updateStickerList();
  void refreshPreview();
});
document.getElementById("redoCanvas")?.addEventListener("click", () => {
  if (studioRedo.length === 0) return;
  studioSnapshot.push(captureStudioSnapshot());
  applyStudioSnapshot(studioRedo.pop()!);
  updateHistoryButtons();
  updateStickerList();
  void refreshPreview();
});
document.getElementById("centerLayer")?.addEventListener("click", () => {
  const layer = getSelectedStudioLayer();
  snapshotStudioLayers();
  layer.x = 256;
  layer.y = selectedStudioLayer === "text" ? 425 : 256;
  void refreshPreview();
});
document.getElementById("autoTrim")?.addEventListener("click", () => {
  snapshotStudioLayers();
  logoLayer.x = 256;
  logoLayer.y = 256;
  logoLayer.size = Math.min(410, logoLayer.size);
  void refreshPreview();
});
document.getElementById("toggleSafeZone")?.addEventListener("click", (event) => {
  safeZoneVisible = !safeZoneVisible;
  const button = event.currentTarget as HTMLButtonElement;
  button.classList.toggle("active", safeZoneVisible);
  button.setAttribute("aria-pressed", String(safeZoneVisible));
  void refreshPreview();
});
document.getElementById("rotateLayer")?.addEventListener("click", () => {
  snapshotStudioLayers();
  getSelectedStudioLayer().rotation += Math.PI / 2;
  void refreshPreview();
});
document.getElementById("variantToggle")?.addEventListener("click", (event) => {
  if (!currentSquareCanvas) {
    setStatus("Add a logo image before inverting it.", "error");
    return;
  }
  logoInverted = !logoInverted;
  const button = event.currentTarget as HTMLButtonElement;
  button.classList.toggle("active", logoInverted);
  button.setAttribute("aria-pressed", String(logoInverted));
  void refreshPreview();
});
updateHistoryButtons();

const heroShowcase = document.querySelector<HTMLElement>(".hero-showcase");
const hero = document.querySelector<HTMLElement>(".hero");
const heroStage = document.querySelector<HTMLElement>(".showcase-stage");
const heroIcons = [...document.querySelectorAll<HTMLButtonElement>(".floating-icon")];
const deviceIconStage = document.querySelector<HTMLElement>(".device-icon-stage");
const deviceIcons = [...(deviceIconStage?.querySelectorAll<HTMLButtonElement>(".device-motion-icon") ?? [])];
let heroMotionFrame = 0;
const updateHeroMotion = () => {
  heroMotionFrame = 0;
  const mobile = window.matchMedia("(max-width: 767px)").matches;
  const easeProgress = (progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    return clamped * clamped * (3 - 2 * clamped);
  };
  const updateStage = (
    stage: HTMLElement | null,
    icons: HTMLButtonElement[],
    progress: number
  ) => {
    if (!stage || icons.length === 0) return;
    const eased = easeProgress(progress);
    if (mobile) {
      icons.forEach((icon) => {
        icon.style.setProperty("--scroll-x", "0px");
        icon.style.setProperty("--scroll-y", `${eased * 24}px`);
        icon.classList.remove("is-gathered");
      });
      return;
    }

    const gap = stage === deviceIconStage ? 4 : 18;
    const totalWidth = icons.reduce((total, icon) => total + icon.offsetWidth, 0) + gap * (icons.length - 1);
    let targetLeft = (stage.clientWidth - totalWidth) / 2;
    const targetTop = stage.clientHeight * 0.9;
    icons.forEach((icon) => {
      const startX = icon.offsetLeft;
      const startY = icon.offsetTop;
      const targetX = targetLeft;
      const targetY = targetTop - icon.offsetHeight / 2;
      icon.style.setProperty("--scroll-x", `${(targetX - startX) * eased}px`);
      icon.style.setProperty("--scroll-y", `${(targetY - startY) * eased}px`);
      const gathered = eased === 1;
      icon.classList.toggle("is-gathered", gathered);
      if (gathered) {
        icon.style.setProperty("--tilt-x", "0deg");
        icon.style.setProperty("--tilt-y", "0deg");
      }
      targetLeft += icon.offsetWidth + gap;
    });
  };

  if (hero && heroStage) {
    updateStage(heroStage, heroIcons, window.scrollY / (hero.offsetHeight * 0.72));
  }
  if (deviceIconStage) {
    const stageTop = deviceIconStage.getBoundingClientRect().top + window.scrollY;
    const start = stageTop - window.innerHeight * 0.75;
    updateStage(deviceIconStage, deviceIcons, (window.scrollY - start) / (window.innerHeight * 0.75));
  }
};
const scheduleHeroMotion = () => {
  if (heroMotionFrame) return;
  heroMotionFrame = window.requestAnimationFrame(updateHeroMotion);
};
const bindIconMotion = (stage: HTMLElement | null, icons: HTMLButtonElement[]) => {
  if (!stage) return;
  stage.addEventListener("pointermove", (event) => {
    const pointer = event as PointerEvent;
    const stageRect = stage.getBoundingClientRect();
    const sharedX = pointer.clientX - (stageRect.left + stageRect.width / 2);
    const sharedY = pointer.clientY - (stageRect.top + stageRect.height / 2);
    const distance = Math.hypot(sharedX, sharedY);
    const directionX = distance > 0 ? sharedX / distance : 0;
    const directionY = distance > 0 ? sharedY / distance : 0;
    icons.forEach((icon) => {
      const rect = icon.getBoundingClientRect();
      const iconDistance = Math.hypot(
        pointer.clientX - (rect.left + rect.width / 2),
        pointer.clientY - (rect.top + rect.height / 2)
      );
      const proximity = Math.exp(-iconDistance / Math.max(stageRect.width * 0.45, 180));
      icon.style.setProperty("--tilt-x", `${directionX * proximity * 12}deg`);
      icon.style.setProperty("--tilt-y", `${directionY * proximity * 12}deg`);
    });
  });
  stage.addEventListener("pointerleave", () => {
    icons.forEach((icon) => {
      icon.style.setProperty("--tilt-x", "0deg");
      icon.style.setProperty("--tilt-y", "0deg");
    });
  });
};
bindIconMotion(heroShowcase, heroIcons);
bindIconMotion(deviceIconStage, deviceIcons);
[...heroIcons, ...deviceIcons].forEach((icon) => icon.addEventListener("click", () => {
  icon.animate(
    [{ scale: "1" }, { scale: "1.16" }, { scale: "1" }],
    { duration: 440, easing: "cubic-bezier(.2,.8,.2,1)" }
  );
}));
window.addEventListener("scroll", scheduleHeroMotion, { passive: true });
window.addEventListener("resize", () => {
  scheduleHeroMotion();
  if (window.innerWidth > 980) setMobileMenuOpen(false);
  const activeLink = mainNavLinks.find((link) => link.classList.contains("active"));
  if (activeLink) moveNavPill(activeLink);
});
mainNavLinks.forEach((link) => {
  link.addEventListener("pointerenter", () => moveNavPill(link));
  link.addEventListener("focus", () => moveNavPill(link));
  link.addEventListener("click", () => setActiveNavLink(link));
});
mainNav.addEventListener("pointerleave", () => {
  const activeLink = mainNavLinks.find((link) => link.classList.contains("active"));
  if (activeLink) moveNavPill(activeLink);
});
mainNav.addEventListener("focusout", (event: FocusEvent) => {
  if ((event.relatedTarget as Node | null)?.parentElement?.closest(".main-nav")) return;
  const activeLink = mainNavLinks.find((link) => link.classList.contains("active"));
  if (activeLink) moveNavPill(activeLink);
});
mobileMenu.addEventListener("click", () => {
  window.requestAnimationFrame(() => {
    const activeLink = mainNavLinks.find((link) => link.classList.contains("active"));
    if (activeLink) moveNavPill(activeLink);
  });
});
const activeFrameworkTab = frameworkTabs.find((tab) => tab.classList.contains("active"));
if (activeFrameworkTab) moveFrameworkPill(activeFrameworkTab);
const activeMainNavLink = mainNavLinks.find((link) => link.classList.contains("active"));
if (activeMainNavLink) moveNavPill(activeMainNavLink);
document.documentElement.style.setProperty("--icon-radius", `${iconRadiusInput.value}%`);
scheduleHeroMotion();

window.addEventListener("beforeunload", () => {
  if (sourceBitmap) sourceBitmap.close();
  if (backgroundBitmap) backgroundBitmap.close();
  stickers.forEach(({ bitmap }) => bitmap.close());
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
});
