const juliaBlack = "#000000";
const capacityMessage = "This URL is too long for a QR code. Try a shorter URL.";
let updateTimer;
let revision = 0;

function createSymbol(options) {
  const size = options.width;
  const qrCode = new QRCodeStyling(options);
  const container = document.createElement("div");
  qrCode.append(container);
  const svg = container.firstElementChild;
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  const exportSize = Math.max(200, 4 * qrGrid(svg).count);
  svg.setAttribute("width", exportSize);
  svg.setAttribute("height", exportSize);
  return svg;
}

function colorCorners(svg) {
  const center = svg.viewBox.baseVal.width / 2;
  for (const finder of svg.querySelectorAll('rect[clip-path*="corners-"]')) {
    let color = "#389826"; // top left
    if (finder.x.baseVal.value > center) color = "#9558B2"; // top right
    if (finder.y.baseVal.value > center) color = "#CB3C33"; // bottom left
    finder.setAttribute("fill", color);
  }
  return svg;
}

async function logoBase(options, standard, url) {
  let high;
  try {
    high = colorCorners(createSymbol({ ...options, qrOptions: { errorCorrectionLevel: "H" } }));
  } catch (error) {
    if (!String(error).includes("overflow")) throw error;
    return standard;
  }
  // At 120px, a less dense symbol can read better despite having less redundancy.
  const grid = qrGrid(high);
  if (grid.count > 40 && !await readsPreview(high, url) && await readsPreview(standard, url)) return standard;
  return high;
}

async function withLogo(base, logo, url, cancelled, plain) {
  try {
    const svg = await base;
    if (cancelled()) return;
    const fitted = await fitLogo(svg.cloneNode(true), logo, url, cancelled);
    if (fitted) return fitted;
  } catch (error) {
    console.warn("Could not render or verify the QR logo.", error);
  }
  if (cancelled()) return;
  const fallback = await plain;
  if (fallback) return { ...fallback, logoOmitted: true };
}

async function display(id, pending, cancelled) {
  const result = await pending;
  if (!result || cancelled()) return;
  const slot = document.getElementById(id);
  const image = new Image();
  image.alt = "QR code";
  image.src = result.source;
  slot.replaceChildren(image);
  if (result.logoOmitted) {
    const note = document.createElement("small");
    note.textContent = "Verified without a logo";
    slot.append(note);
  }
  for (const button of slot.parentNode.querySelectorAll("button")) button.disabled = false;
  return result;
}

// get URL
function getURL() {
  let url = document.getElementById('url').value;
  if (url=="") {
    url = "https://github.com/ohno/julia-qr";
  }
  return url;
}

// get design
function getDesign(design_number) {
  let design = "dots";
  design_number % 2 === 0 ? design = "square" : design = "dots";
  return design;
}

// download
async function download(n, m, extension) {
  const version = revision;
  const image = document.querySelector(`#qrcode-${n}-${m} img`);
  if (!image) return;
  const link = document.createElement("a");
  link.href = image.src;
  if (extension === "png") {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1200;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    link.href = canvas.toDataURL("image/png");
  }
  link.download = `QR.${extension}`;
  if (version === revision) link.click();
}

function setStatus(message) {
  const status = document.getElementById("qr-status");
  status.textContent = message;
  status.hidden = !message;
}

function update() {
  const url = getURL();
  const version = ++revision;
  clearTimeout(updateTimer);
  for (const slot of document.querySelectorAll(".qrcode")) {
    slot.replaceChildren();
    for (const button of slot.parentNode.querySelectorAll("button")) button.disabled = true;
  }
  // Version 40 holds at most 7,089 characters, even in numeric mode.
  if (url.length > 7089) {
    setStatus(capacityMessage);
    return;
  }
  setStatus("Checking QR codes…");
  updateTimer = setTimeout(async () => {
    const cancelled = () => version !== revision;
    try {
      const data = Array.from(new TextEncoder().encode(url), byte => String.fromCharCode(byte)).join("");
      const rows = await Promise.all([1, 2].map(row => renderRow(row, url, data, cancelled)));
      if (cancelled()) return;
      const results = rows.flat();
      if (results.some(result => !result)) setStatus("Some designs could not be verified for this URL.");
      else if (results.some(result => result.fullSizeOnly)) setStatus("For this URL, scan the full-size download for the densest designs.");
      else setStatus("");
    } catch (error) {
      if (cancelled()) return;
      setStatus(String(error).includes("overflow")
        ? capacityMessage
        : "QR code verification failed. Reload the page and try again.");
    }
  }, 150);
}

async function renderRow(row, url, data, cancelled) {
  const design = getDesign(row);
  const options = {
    width: 1200,
    height: 1200,
    type: "svg",
    data,
    backgroundOptions: { color: "none" },
    cornersSquareOptions: { color: juliaBlack, type: design === "dots" ? "extra-rounded" : "square" },
    cornersDotOptions: { color: juliaBlack, type: design === "dots" ? "dot" : "square" },
    dotsOptions: { color: juliaBlack, type: design },
  };
  // Preserve Q for ordinary URLs, then use the remaining QR capacity if needed.
  let standard;
  for (const level of ["Q", "M", "L"]) {
    options.qrOptions = { errorCorrectionLevel: level };
    try {
      standard = createSymbol(options);
      break;
    } catch (error) {
      if (level === "L" || !String(error).includes("overflow")) throw error;
    }
  }
  const colored = colorCorners(standard.cloneNode(true));
  const plain = checkPlain(colored, url, cancelled);
  const base = logoBase(options, colored, url);
  const designs = [
    checkPlain(standard, url, cancelled),
    plain,
    ...[qrLogos.dots, qrLogos.julia, qrLogos.juliacon].map(logo => withLogo(base, logo, url, cancelled, plain)),
  ];
  return Promise.all(designs.map((design, index) => display(`qrcode-${index + 1}-${row}`, design, cancelled)));
}

window.onload = update;
