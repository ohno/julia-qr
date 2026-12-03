// The gallery, shape presets and download flow come from ohno/qr-code-generator.
// This QR Code Styling extension adds the Julia artwork to both export formats.
const juliaColumns = [
  { name: "monochrome", logo: "julia-mono", width: 0.245 },
  { name: "julia-colors" },
  { name: "julia-dots", logo: "julia-dots", width: 0.22 },
  { name: "julia-logo", logo: "julia-logo-color", width: 0.245 },
  { name: "juliacon", logo: "juliacon", width: 0.30 }
];
const logoDirectory = new URL("../logos/", document.currentScript.src);
const svgNamespace = "http://www.w3.org/2000/svg";

async function loadJuliaLogos() {
  await Promise.all(juliaColumns.filter(column => column.logo).map(async column => {
    const response = await fetch(new URL(column.logo + ".svg", logoDirectory));
    if (!response.ok) throw new Error("Could not load logo: " + column.logo);
    const doc = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
    if (doc.documentElement.localName !== "svg") throw new Error("Invalid logo: " + column.logo);
    column.artwork = doc.documentElement;
  }));
}

function svgRect(x, y, width, height) {
  const rect = document.createElementNS(svgNamespace, "rect");
  for (const [name, value] of Object.entries({x, y, width, height, fill: "#fff"})) {
    rect.setAttribute(name, value);
  }
  return rect;
}

function applyJuliaArtwork(svg, column) {
  // QR Code Styling paints the data, finder rings and centers in separate layers.
  const body = svg.querySelector("rect[clip-path*='clip-path-dot-color-']");
  const corner = svg.querySelector("rect[clip-path*='corners-square-color-0-0-']");
  const extent = Number(body.getAttribute("width"));
  const step = Number(corner.getAttribute("width")) / 7;
  const origin = Number(body.getAttribute("x"));
  const edge = origin - 4 * step;
  const side = extent + 8 * step;
  svg.setAttribute("viewBox", [edge, edge, side, side].join(" "));
  svg.prepend(svgRect(edge, edge, side, side));

  if (column.name !== "monochrome") {
    for (const [position, color] of [["0-0", "#389826"], ["1-0", "#9558b2"], ["0-1", "#cb3c33"]]) {
      for (const part of ["square", "dot"]) {
        const layer = svg.querySelector(`rect[clip-path*='corners-${part}-color-${position}-']`);
        layer.setAttribute("fill", color);
      }
    }
  }
  if (!column.artwork) return;

  const logo = document.importNode(column.artwork, true);
  const [, , w, h] = logo.getAttribute("viewBox").split(/\s+/).map(Number);
  const width = extent * column.width;
  const height = width * h / w;
  const x = origin + (extent - width) / 2;
  const y = origin + (extent - height) / 2;
  const padding = step * 0.65;
  for (const [name, value] of Object.entries({x, y, width, height})) logo.setAttribute(name, value);
  svg.append(svgRect(x - padding, y - padding, width + padding * 2, height + padding * 2), logo);

  const credit = document.createElementNS(svgNamespace, "desc");
  credit.textContent = column.name === "juliacon" ? "JuliaCon logo from JuliaCon/www.juliacon.org." :
    "Julia logo by Stefan Karpinski, CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/)." +
    (column.name === "monochrome" ? " Adapted to black." : "");
  svg.prepend(credit);
}
