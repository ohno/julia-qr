// Adapted from ohno/qr-code-generator, assets/js/script.js (MIT).
const previews = new Map();
let ready = false;
let lastURL = "";
let inputTimer;

const messages = document.documentElement.lang === "ja" ? {
  invalid: "https:// または http:// で始まるURLを入力してください。",
  long: "URLが長すぎます。短いURLでお試しください。",
  generation: "生成できませんでした。URLを確認してください。",
  assets: "ロゴを読み込めませんでした。ページを再読み込みしてください。",
  save: "画像を保存できませんでした。もう一度お試しください。"
} : {
  invalid: "Enter a URL starting with https:// or http://.",
  long: "This URL is too long. Try a shorter URL.",
  generation: "Could not generate the QR codes. Check the URL.",
  assets: "Could not load the logos. Please reload this page.",
  save: "Could not save the image. Please try again."
};

function generate(extension, url, color, design, column) {
  const width = 1200;
  const height = 1200;
  const cornersSquareType = (design === "dots") ? "extra-rounded" : "square";
  const cornersDotType = (design === "dots") ? "dot" : "square";
  const dotsType = (design === "dots") ? "dots" : "square";

  const qrCode = new QRCodeStyling({
    width: width,
    height: height,
    type: extension,
    qrOptions: { errorCorrectionLevel: "H" },
    backgroundOptions: { color: "#fff" },
    cornersSquareOptions: {
      color: color,
      type: cornersSquareType,
    },
    cornersDotOptions: {
      color: color,
      type: cornersDotType,
    },
    dotsOptions: {
      color: color,
      type: dotsType,
    },
  });
  qrCode.applyExtension(svg => applyJuliaArtwork(svg, column));
  qrCode.update({data: url});
  return qrCode;
}

// display
function display(id, qrcode) {
  const parent = document.getElementById(id);
  while (parent.lastChild) parent.removeChild(parent.lastChild);
  qrcode.append(parent);
  previews.set(id, qrcode);
}

function getURL() {
  const raw = document.getElementById("url").value.trim();
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(messages.invalid);
  }
  if (!/^https?:\/\//i.test(raw) || !parsed.hostname) throw new Error(messages.invalid);
  // Serializing encodes international domains and paths for the byte-mode encoder.
  if (parsed.href.length > 1273) throw new Error(messages.long);
  return parsed.href;
}

// get color
function getColor(color_number) {
  let color = document.getElementById(`color-${color_number}`).value.trim();
  if (!/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(color)) {
    color = getComputedStyle(document.documentElement).getPropertyValue(`--qr-color-${color_number}`).trim();
  }
  return color;
}

// get design
function getDesign(design_number) {
  return design_number % 2 === 0 ? "square" : "dots";
}

// template
function template(n, m, extension = "svg") {
  const url = getURL();
  const color = getColor(n);
  const design = getDesign(m);
  return generate(extension, url, color, design, juliaColumns[n - 1]);
}

// download the same instance that was displayed in this cell
async function download(n, m, extension) {
  const qrCode = previews.get(`qrcode-${n}-${m}`);
  if (!qrCode || inputTimer) return;
  const name = `julia-qr-${juliaColumns[n - 1].name}-${getDesign(m)}`;
  try {
    await qrCode.download({ name, extension });
  } catch {
    document.getElementById("status").textContent = messages.save;
  }
}

function enableDownloads(enabled) {
  document.querySelectorAll("button.download").forEach(button => { button.disabled = !enabled; });
}

// update all five pairs after a URL edit, or just the pair whose color changed
function update(n) {
  if (!ready) return;
  clearTimeout(inputTimer);
  inputTimer = undefined;
  const status = document.getElementById("status");
  const input = document.getElementById("url");
  try {
    const url = getURL();
    if (url !== lastURL) n = 0;
    for (let i = n || 1; i <= (n || 5); i++) {
      for (let j = 1; j <= 2; j++) {
        display(`qrcode-${i}-${j}`, template(i, j));
      }
      document.documentElement.style.setProperty(`--qr-color-${i}`, getColor(i));
    }
    lastURL = url;
    status.textContent = "";
    input.removeAttribute("aria-invalid");
    enableDownloads(true);
  } catch (error) {
    lastURL = "";
    previews.clear();
    document.querySelectorAll(".qrcode").forEach(container => container.replaceChildren());
    status.textContent = [messages.invalid, messages.long].includes(error.message) ? error.message : messages.generation;
    input.setAttribute("aria-invalid", "true");
    enableDownloads(false);
  }
}

function scheduleUpdate() {
  clearTimeout(inputTimer);
  enableDownloads(false);
  inputTimer = setTimeout(() => update(0), 160);
}

// on load
window.addEventListener("DOMContentLoaded", async () => {
  try {
    await loadJuliaLogos();
    ready = true;
    update(0);
  } catch {
    document.getElementById("status").textContent = messages.assets;
  }
});
