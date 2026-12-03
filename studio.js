"use strict";

const form = document.querySelector("#project-form");
const urlInput = document.querySelector("#url");
const cards = document.querySelector("#cards");
const save = document.querySelector("#download");
const error = document.querySelector("#url-error");
const count = document.querySelector("#results-count");
const exportStatus = document.querySelector("#export-status");
const about = document.querySelector("#about");
let logos;
let images = [];
let selected = 0;
let generation = 0;
let currentInput = "";
let saving = false;

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function makeCard(design, index) {
  const label = document.createElement("label");
  label.className = "card";
  label.innerHTML = '<input type="radio" name="design"><span class="card-art"><img alt=""></span>' +
    '<span class="card-info"><strong class="card-name"></strong><span class="card-desc"></span><span class="selection"></span></span>';
  const radio = label.querySelector("input");
  radio.value = design.id;
  radio.checked = index === selected;
  label.querySelector(".card-name").textContent = design.name;
  label.querySelector(".card-desc").textContent = design.detail;
  label.querySelector(".selection").append(icon("check"));
  radio.addEventListener("change", () => {
    selected = index;
    document.querySelector("#selected-name").textContent = design.name;
    exportStatus.textContent = "";
  });
  cards.append(label);
  return label.querySelector("img");
}
const previews = QRStudio.designs.map(makeCard);

function normalizeURL(value) {
  let parsed;
  try { parsed = new URL(value); } catch { /* handled below */ }
  if (!/^https?:\/\//i.test(value) || !parsed?.hostname) {
    throw new Error("https:// または http:// で始まるURLを入力してください。");
  }
  // URL serializes international host names and paths before the byte-mode encoder.
  if (parsed.href.length > 1273) throw new Error("URLが長すぎます。短いURLでお試しください。");
  return parsed.href;
}

function updateDownload() {
  save.disabled = saving || !images.length || currentInput !== urlInput.value.trim();
}

async function update() {
  const revision = ++generation;
  const input = urlInput.value.trim();
  let url;
  error.hidden = true;
  urlInput.removeAttribute("aria-invalid");
  exportStatus.textContent = "";
  try {
    url = normalizeURL(input);
  } catch (reason) {
    urlInput.setAttribute("aria-invalid", "true");
    error.textContent = reason.message;
    error.hidden = false;
    count.textContent = "URLを確認";
    updateDownload();
    urlInput.focus();
    return;
  }
  currentInput = "";
  updateDownload();
  count.textContent = "生成中…";
  try {
    logos ??= QRStudio.loadLogos().catch(reason => { logos = undefined; throw reason; });
    const assets = await logos;
    if (revision !== generation) return;
    const template = QRStudio.generate(url);
    const blobs = QRStudio.designs.map(design => QRStudio.render(template, design, assets));
    const previous = images;
    images = blobs.map(blob => ({blob, url:URL.createObjectURL(blob)}));
    previews.forEach((preview, index) => { preview.src = images[index].url; });
    for (const image of previous) URL.revokeObjectURL(image.url);
    cards.disabled = false;
    currentInput = input;
    count.textContent = "5 種類を生成済み";
  } catch {
    error.textContent = "QRコードを生成できませんでした。もう一度生成してください。";
    error.hidden = false;
    count.textContent = "生成エラー";
  }
  updateDownload();
}

form.addEventListener("submit", event => { event.preventDefault(); update(); });
urlInput.addEventListener("input", () => {
  generation++;
  urlInput.removeAttribute("aria-invalid");
  error.hidden = true;
  exportStatus.textContent = "";
  count.textContent = images.length && currentInput === urlInput.value.trim() ? "5 種類を生成済み" : "生成待ち";
  updateDownload();
});

save.addEventListener("click", async () => {
  const design = QRStudio.designs[selected];
  const image = images[selected];
  const format = document.querySelector('input[name="format"]:checked').value;
  const revision = generation;
  saving = true;
  updateDownload();
  try {
    const blob = format === "svg" ? image.blob : await QRStudio.png(image.url);
    const link = document.createElement("a");
    link.download = "julia-qr-" + design.id + "." + format;
    link.href = URL.createObjectURL(blob);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    if (revision === generation) exportStatus.textContent = design.name + " の" + format.toUpperCase() + "を書き出しました。";
  } catch {
    exportStatus.textContent = "画像を保存できませんでした。もう一度お試しください。";
  } finally {
    saving = false;
    updateDownload();
  }
});

document.querySelectorAll("[data-about]").forEach(button => button.addEventListener("click", () => about.showModal()));
about.querySelector(".close").addEventListener("click", () => about.close());
about.addEventListener("click", event => {
  if (event.target !== about) return;
  const bounds = about.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) about.close();
});
update();
