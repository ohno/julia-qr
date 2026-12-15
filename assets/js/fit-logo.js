// Search in QR-module steps. Decode the final arrangement at preview and export sizes.
const preparedLogos = new Map();
ZXingWASM.prepareZXingModule({
  overrides: { locateFile: () => new URL("./assets/js/vendor/zxing_reader.wasm", document.baseURI).href },
});

async function prepareLogo(markup) {
  const art = new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;
  const image = await renderSymbol(art);
  // Index only the painted silhouette, including the gaps in the lettering.
  const mask = document.createElement("canvas");
  const width = mask.width = 1200;
  const height = width * art.viewBox.baseVal.height / art.viewBox.baseVal.width;
  mask.height = Math.ceil(height);
  const context = mask.getContext("2d");
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, mask.height).data;
  const stride = width + 1;
  const rowSums = new Uint16Array(stride * mask.height);
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * stride + x;
      rowSums[i + 1] = rowSums[i] + Number(pixels[(y * width + x) * 4 + 3] > 0);
    }
  }

  // A padded circle is a circle. A padded square has four rounded corners.
  // core is the half-side of the square inside the rounded footprint (zero for circles).
  function intersects(cx, cy, core, radius) {
    const reach = core + radius;
    if (cx + reach < 0 || cx - reach >= width) return false;
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(mask.height, cy + reach); y++) {
      const dy = Math.max(0, Math.abs(y + 0.5 - cy) - 0.5 - core);
      const dx = core + Math.sqrt(Math.max(0, radius * radius - dy * dy));
      const left = Math.max(0, Math.floor(cx - dx));
      const right = Math.min(width, Math.ceil(cx + dx));
      if (left < right && rowSums[y * stride + right] > rowSums[y * stride + left]) return true;
    }
    return false;
  }
  return { image, art, width, intersects };
}

function svgSource(svg) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}

async function renderSymbol(svg) {
  const xml = new XMLSerializer().serializeToString(svg);
  const source = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  const image = new Image();
  try {
    image.src = source;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(source);
  }
}

function qrGrid(svg) {
  const layer = svg.querySelector('rect[clip-path*="clip-path-dot-color"]');
  const nodes = svg.querySelector("#clip-path-dot-color").children;
  const round = nodes[0].localName === "circle";
  const pitch = round ? 2 * nodes[0].r.baseVal.value : nodes[0].width.baseVal.value;
  const count = Math.round(layer.width.baseVal.value / pitch);
  return { layer, nodes, round, pitch, count };
}

const scan = document.createElement("canvas");
const ctx = scan.getContext("2d", { willReadFrequently: true });

async function readable(rendered, url, side, count, border = Math.ceil(4 * side / count), background = "white") {
  scan.width = scan.height = side + 2 * border;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, scan.width, scan.height);
  ctx.fillStyle = background;
  ctx.fillRect(border, border, side, side);
  ctx.drawImage(rendered, border, border, side, side);
  const frame = ctx.getImageData(0, 0, scan.width, scan.height);
  const results = await ZXingWASM.readBarcodes(frame, { formats: ["QRCode"], maxNumberOfSymbols: 1 });
  return results.some(result => result.text === url);
}

async function readsPreview(svg, url) {
  const image = await renderSymbol(svg);
  const count = qrGrid(svg).count;
  return readable(image, url, 120, count, 32);
}

// The SVG and PNG use this same validated arrangement. Very dense symbols need
// more pixels than the gallery thumbnail can provide.
async function verifiedAtSizes(image, svg, url, previewSize, count, cancelled) {
  const exportWidth = Number(svg.getAttribute("width"));
  const sizes = new Set([previewSize, exportWidth, Math.max(600, exportWidth), svg.viewBox.baseVal.width]);
  for (const side of sizes) {
    if (cancelled() || !await readable(image, url, side, count, side === 120 ? 32 : undefined)) return false;
  }
  return true;
}

async function checkPlain(svg, url, cancelled) {
  const rendered = await renderSymbol(svg);
  const count = qrGrid(svg).count;
  const fullSizeOnly = !await readable(rendered, url, 120, count, 32);
  const previewSize = fullSizeOnly ? Number(svg.getAttribute("width")) : 120;
  if (await verifiedAtSizes(rendered, svg, url, previewSize, count, cancelled)) {
    return { source: svgSource(svg), fullSizeOnly };
  }
}

async function fitLogo(svg, markup, url, cancelled) {
  if (!preparedLogos.has(markup)) preparedLogos.set(markup, prepareLogo(markup));
  const logo = await preparedLogos.get(markup);
  if (cancelled()) return;
  const size = svg.viewBox.baseVal.width;
  const { layer, nodes, round, pitch, count } = qrGrid(svg);
  const half = pitch / 2;
  const dotClip = nodes[0].parentNode;
  const dots = Array.from(nodes, node => ({
    node,
    x: round ? node.cx.baseVal.value : node.x.baseVal.value + half,
    y: round ? node.cy.baseVal.value : node.y.baseVal.value + half,
  }));
  const base = await renderSymbol(svg);
  const fullSizeOnly = !await readable(base, url, 120, count, 32);
  const small = fullSizeOnly ? Number(svg.getAttribute("width")) : 120;
  const clearance = 0.7 * pitch;
  // Reuse a raster of the untouched QR while trying different logo sizes.
  const basePixels = document.createElement("canvas");
  basePixels.width = basePixels.height = size;
  basePixels.getContext("2d").drawImage(base, 0, 0, size, size);
  const trial = document.createElement("canvas");
  trial.width = trial.height = size;
  const paint = trial.getContext("2d");
  const finderSize = 8 * pitch; // Includes the one-module separator.
  const near = layer.x.baseVal.value + finderSize / 2;
  const far = near + (count - 8) * pitch;
  const finders = [[near, near], [far, near], [near, far]];
  const artwork = svg.ownerDocument.importNode(logo.art, true);
  svg.append(artwork);
  const viewBox = artwork.viewBox.baseVal;

  for (let cells = count; cells >= 1; cells--) {
    if (cancelled()) return;
    const width = pitch * cells;
    const scale = width / viewBox.width;
    const height = scale * viewBox.height;
    const x = (size - width) / 2;
    const y = (size - height) / 2;
    const toMask = logo.width / width;
    const intersects = (cx, cy, core, radius) => logo.intersects(
      (cx - x) * toMask, (cy - y) * toMask, core * toMask, (radius + clearance) * toMask,
    );
    if (finders.some(([fx, fy]) => intersects(fx, fy, finderSize / 2, 0))) continue;

    const removed = dots.filter(dot => intersects(dot.x, dot.y, round ? 0 : half, round ? half : 0));
    paint.clearRect(0, 0, size, size);
    paint.drawImage(basePixels, 0, 0);
    for (const dot of removed) paint.clearRect(dot.x - half, dot.y - half, pitch, pitch);
    paint.drawImage(logo.image, x, y, width, height);
    if (!await readable(trial, url, Math.max(200, 4 * count), count)) {
      await new Promise(resolve => setTimeout(resolve, 0));
      continue;
    }

    for (const dot of removed) dot.node.remove();
    artwork.setAttribute("x", x);
    artwork.setAttribute("y", y);
    artwork.setAttribute("width", width);
    artwork.setAttribute("height", height);
    const rendered = await renderSymbol(svg);
    if (cancelled()) return;
    // A logo that scans on white must also scan on the darker preview card.
    if ((fullSizeOnly || await readable(rendered, url, small, count, 32, "#e0e0e0")) &&
        await verifiedAtSizes(rendered, svg, url, small, count, cancelled)) {
      return { source: svgSource(svg), fullSizeOnly };
    }
    dotClip.append(...removed.map(dot => dot.node));
  }
}
