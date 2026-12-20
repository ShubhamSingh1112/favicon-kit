import {
  createQuotaExceededError,
  getAuthorizationHeaders,
  QuotaExceededError,
} from "./auth";

const finderForm = document.getElementById("finderForm") as HTMLFormElement;
const finderButton = finderForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const finderDomain = document.getElementById("finderDomain") as HTMLInputElement;
const finderSize = document.getElementById("finderSize") as HTMLSelectElement;
const finderResult = document.getElementById("finderResult") as HTMLElement;
const finderPreview = document.getElementById("finderPreview") as HTMLImageElement;
const finderResultTitle = document.getElementById("finderResultTitle") as HTMLElement;
const finderStatus = document.getElementById("finderStatus") as HTMLElement;
const finderSnippet = document.getElementById("finderSnippet") as HTMLElement;
const copyFinderSnippet = document.getElementById("copyFinderSnippet") as HTMLButtonElement;
const finderError = document.getElementById("finderError") as HTMLElement;
const clearFinder = document.getElementById("clearFinder") as HTMLButtonElement;
const downloadFavicon = document.getElementById("downloadFavicon") as HTMLButtonElement;
const copyImageUrl = document.getElementById("copyImageUrl") as HTMLButtonElement;

let requestId = 0;
let requestController: AbortController | undefined;
let previewObjectUrl: string | undefined;
let activeImageUrl = "";
let activeImageType = "";
let loadedStatus = "";

function setFinderStatus(message: string, kind: "" | "success" | "warning" | "error" = "") {
  finderStatus.textContent = message;
  finderStatus.className = kind ? `finder-status ${kind}` : "finder-status";
}

function describeFailure(status: number, message: string): string {
  if (status === 400) return message || "Enter a valid website domain and try again.";
  if (status === 401) return "Your sign-in expired. Sign in again and retry the lookup.";
  if (status === 503) return "Usage could not be verified right now. Please try again.";
  if (status === 502) {
    return "Our favicon service couldn't complete the lookup. Please try again shortly.";
  }
  return "We couldn't fetch a favicon right now. Please try again shortly.";
}

async function updateFinder(domain: string) {
  const id = ++requestId;
  requestController?.abort();
  requestController = new AbortController();

  const size = finderSize.value;
  const apiUrl = new URL("/icon", window.location.origin);
  apiUrl.searchParams.set("domain", domain);
  apiUrl.searchParams.set("size", size);

  finderResult.hidden = false;
  finderResult.classList.add("is-loading");
  finderButton.disabled = true;
  finderButton.textContent = "Finding…";
  finderPreview.alt = `Favicon preview for ${domain}`;
  finderPreview.dataset.domain = domain;
  finderResultTitle.textContent = domain;
  setFinderStatus("Finding…");

  const escapedDomain = domain.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  finderSnippet.textContent =
    `<img src="${apiUrl.toString()}" alt="${escapedDomain} icon" width="${size}" height="${size}">`;
  activeImageUrl = apiUrl.toString();
  copyFinderSnippet.disabled = true;
  downloadFavicon.disabled = true;
  copyImageUrl.disabled = true;

  try {
    const authorizationHeaders = await getAuthorizationHeaders();
    const response = await fetch(apiUrl, {
      signal: requestController.signal,
      headers: authorizationHeaders,
      cache: "no-store",
    });
    if (id !== requestId) return;

    if (!response.ok) {
      let message = "";
      let code = "";
      try {
        const body = (await response.json()) as { code?: string; error?: string };
        code = body.code ?? "";
        message = body.error ?? "";
      } catch {
        // The endpoint may have returned a non-JSON error page.
      }
      if (response.status === 429 && code === "quota_exhausted") {
        throw await createQuotaExceededError();
      }
      throw new Error(describeFailure(response.status, message));
    }

    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.startsWith("image/")) {
      throw new Error("The favicon service returned an unexpected response. Please try again later.");
    }

    const source = response.headers.get("x-favicon-source") ?? "";
    const isFallback = source === "fallback";
    const format = contentType.split("/")[1]?.split(";")[0] ?? "image";
    const formatLabel = format === "svg+xml" ? "SVG" : format === "x-icon" ? "ICO" : format.toUpperCase();
    loadedStatus = isFallback
      ? `We couldn't fetch a favicon from ${domain}. The site may restrict automated requests, or no supported icon may be available. Showing a generated placeholder instead.`
      : `Found · ${source || "site icon"} · ${size}px · ${formatLabel}`;

    const blob = await response.blob();
    if (id !== requestId) return;
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(blob);
    activeImageType = contentType;
    finderPreview.src = previewObjectUrl;
    setFinderStatus(loadedStatus, isFallback ? "warning" : "success");
    finderResult.classList.remove("is-loading");
    copyFinderSnippet.disabled = false;
    downloadFavicon.disabled = false;
    copyImageUrl.disabled = false;
    finderButton.disabled = false;
    finderButton.textContent = "Find favicon";
  } catch (error) {
    if (id !== requestId || (error instanceof DOMException && error.name === "AbortError")) return;
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = undefined;
    }
    finderPreview.removeAttribute("src");
    finderResult.classList.remove("is-loading");
    finderButton.disabled = false;
    finderButton.textContent = "Find favicon";
    copyFinderSnippet.disabled = true;
    downloadFavicon.disabled = true;
    copyImageUrl.disabled = true;
    const message = error instanceof QuotaExceededError
      ? error.message
      : error instanceof Error
      ? error.message
      : "We couldn't fetch a favicon. Check your connection and try again.";
    setFinderStatus(message, "error");
    if (error instanceof QuotaExceededError && error.requiresSignup) {
      window.dispatchEvent(new Event("favicon-quota-exhausted"));
    }
  }
}

finderForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const rawValue = finderDomain.value.trim();
  if (!rawValue) {
    finderError.textContent = "Enter a site address to search.";
    finderError.hidden = false;
    finderDomain.setAttribute("aria-invalid", "true");
    finderDomain.focus();
    return;
  }
  let domain = "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(rawValue) ? rawValue : `https://${rawValue}`);
    domain = url.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    const validDomain = domain.length <= 253
      && domain.includes(".")
      && domain.split(".").every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label));
    if (!validDomain) domain = "";
  } catch {
    domain = "";
  }
  if (!domain) {
    finderError.textContent = "Enter a valid site address, like github.com.";
    finderError.hidden = false;
    finderDomain.setAttribute("aria-invalid", "true");
    finderDomain.focus();
    return;
  }
  finderError.hidden = true;
  finderDomain.removeAttribute("aria-invalid");
  finderDomain.value = domain;
  void updateFinder(domain);
});

finderPreview.addEventListener("load", () => {
  if (loadedStatus) {
    setFinderStatus(
      loadedStatus,
      loadedStatus.startsWith("We couldn't fetch") ? "warning" : "success"
    );
  }
});

finderPreview.addEventListener("error", () => {
  setFinderStatus("The preview image couldn't be displayed. Please try the lookup again.", "error");
});

finderSize.addEventListener("change", () => {
  const domain = finderPreview.dataset.domain;
  if (domain) void updateFinder(domain);
});

document.querySelectorAll<HTMLAnchorElement>(".finder-example").forEach((example) => {
  example.addEventListener("click", (event) => {
    event.preventDefault();
    const domain = example.dataset.domain;
    if (!domain) return;
    finderDomain.value = domain;
    finderError.hidden = true;
    finderDomain.removeAttribute("aria-invalid");
    void updateFinder(domain);
    finderDomain.focus();
  });

  finderSize.closest(".finder-size-control")?.querySelectorAll<HTMLButtonElement>("[data-size]").forEach((button) => {
    button.addEventListener("click", () => {
      finderSize.value = button.dataset.size ?? "128";
      finderSize.dispatchEvent(new Event("change", { bubbles: true }));
      finderSize.closest(".finder-size-control")?.querySelectorAll("[data-size]").forEach((item) => {
        item.classList.toggle("active", item === button);
        item.setAttribute("aria-pressed", String(item === button));
      });
    });
  });

  clearFinder.addEventListener("click", () => {
    requestController?.abort();
    finderDomain.value = "";
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = undefined;
    }
    finderDomain.removeAttribute("aria-invalid");
    finderError.hidden = true;
    finderResult.hidden = true;
    finderSnippet.textContent = "Search a domain to get a link.";
    copyFinderSnippet.disabled = true;
    downloadFavicon.disabled = true;
    copyImageUrl.disabled = true;
    finderDomain.focus();
  });

  downloadFavicon.addEventListener("click", () => {
    if (!previewObjectUrl) return;
    const link = document.createElement("a");
    link.href = previewObjectUrl;
    const subtype = activeImageType.split("/")[1]?.split(";")[0] ?? "png";
    const extension = subtype === "svg+xml" ? "svg" : subtype === "x-icon" ? "ico" : subtype === "jpeg" ? "jpg" : subtype;
    link.download = `${finderPreview.dataset.domain || "favicon"}-${finderSize.value}.${extension}`;
    link.click();
  });

  copyImageUrl.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(activeImageUrl);
      setFinderStatus("Image URL copied.", "success");
    } catch (error) {
      console.error("Could not copy the favicon URL.", error);
      setFinderStatus("Copy failed. Select and copy the image URL instead.", "error");
    }
  });
});

copyFinderSnippet.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(finderSnippet.textContent ?? "");
    copyFinderSnippet.textContent = "Copied";
    setTimeout(() => {
      copyFinderSnippet.textContent = "Copy HTML";
    }, 1600);
  } catch (error) {
    console.error("Could not copy the favicon embed snippet.", error);
    setFinderStatus("Copy failed. Select and copy the snippet instead.", "error");
  }
});

window.addEventListener("beforeunload", () => {
  requestController?.abort();
  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
});
