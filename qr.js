// Generation and SVG display adapted from ohno/qr-code-generator (MIT).
// QR Code Styling 1.5.0 is the build distributed with that project.
"use strict";

const QRStudio = (() => {
  const size = 1200;
  const ink = "#000000";
  const colors = ["#389826", "#9558b2", "#cb3c33"];
  const designs = [
    {id:"mono", name:"Monochrome", detail:"黒一色のJuliaロゴ", logo:"julia-mono", logoWidth:0.245},
    {id:"colors", name:"Julia Colors", detail:"3色のコーナー"},
    {id:"dots", name:"Julia Dots", detail:"3つのドットロゴ", logo:"julia-dots", logoWidth:0.22},
    {id:"julia", name:"Julia Logo", detail:"Juliaのワードマーク", logo:"julia-logo-color", logoWidth:0.245},
    {id:"juliacon", name:"JuliaCon", detail:"JuliaConのロゴ", logo:"juliacon", logoWidth:0.30}
  ];
  const svgNS = "http://www.w3.org/2000/svg";

  function element(tag, attributes = {}) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  async function loadLogos() {
    const entries = await Promise.all(designs.filter(design => design.logo).map(async ({logo}) => {
      const response = await fetch("./assets/logos/" + logo + ".svg");
      if (!response.ok) throw new Error("Logo unavailable");
      const svg = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
      if (svg.localName !== "svg") throw new Error("Invalid logo");
      return [logo, svg];
    }));
    return Object.fromEntries(entries);
  }

  function generate(url) {
    const qrCode = new QRCodeStyling({
      width:size, height:size, type:"svg", data:url,
      qrOptions:{errorCorrectionLevel:"H"},
      backgroundOptions:{color:"#fff"},
      cornersSquareOptions:{color:ink, type:"extra-rounded"},
      cornersDotOptions:{color:ink, type:"square"},
      dotsOptions:{color:ink, type:"square"}
    });
    const parent = document.createElement("div");
    qrCode.append(parent);
    const drawing = parent.firstElementChild;
    const modules = drawing.querySelectorAll("#clip-path-dot-color rect");
    const step = Number(modules[0].getAttribute("width"));
    const origin = Number(drawing.querySelector("[clip-path*='corners-square-color-0-0']").getAttribute("x"));
    const extent = Number(drawing.querySelector("[clip-path*='dot-color']").getAttribute("width"));

    // The upstream renderer uses rows as x coordinates. Transpose the modules
    // back to normal scan orientation and combine them into one compact path.
    const cells = Array.from(modules, rect => {
      const x = rect.getAttribute("y");
      const y = rect.getAttribute("x");
      return 'M' + x + ' ' + y + 'h' + step + 'v' + step + 'h-' + step + 'z';
    }).join("");
    const corners = ["0-0","1-0","0-1"].map(position =>
      ["square","dot"].map(type => drawing.querySelector("#clip-path-corners-" + type + "-color-" + position).firstElementChild)
    );
    return {cells, corners, step, origin, extent};
  }

  function render(template, design, logos) {
    const {cells, corners, step, origin, extent} = template;
    const edge = origin - 4 * step;
    const side = extent + 8 * step;
    const svg = element("svg", {width:size, height:size, viewBox:[edge, edge, side, side].join(" ")});
    svg.append(element("rect", {x:edge, y:edge, width:side, height:side, fill:"#fff"}));
    const monochrome = design.id === "mono";
    svg.append(element("path", {d:cells, fill:monochrome ? ink : "#344e9c", "shape-rendering":"crispEdges"}));
    corners.forEach((shapes, index) => {
      const group = element("g", {fill:monochrome ? ink : colors[index], "fill-rule":"evenodd"});
      shapes.forEach(shape => group.append(shape.cloneNode(true)));
      svg.append(group);
    });

    if (design.logo) {
      const logo = document.importNode(logos[design.logo], true);
      const [, , w, h] = logo.getAttribute("viewBox").split(/\s+/).map(Number);
      const width = extent * design.logoWidth;
      const height = width * h / w;
      const x = origin + (extent - width) / 2;
      const y = origin + (extent - height) / 2;
      const pad = step * 0.65;
      svg.append(element("rect", {x:x-pad, y:y-pad, width:width+pad*2, height:height+pad*2, rx:step*0.6, fill:"#fff"}));
      for (const [attr, value] of Object.entries({x, y, width, height})) logo.setAttribute(attr, value);
      svg.append(logo);
      const credit = element("desc");
      credit.textContent = design.id === "juliacon" ? "JuliaCon logo from JuliaCon/www.juliacon.org." :
        "Julia logo © Stefan Karpinski, CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/)." +
        (monochrome ? " Adapted to black." : "");
      svg.prepend(credit);
    }
    const source = new XMLSerializer().serializeToString(svg);
    return new Blob([source], {type:"image/svg+xml;charset=utf-8"});
  }

  async function png(imageUrl) {
    const image = new Image();
    image.src = imageUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d").drawImage(image, 0, 0, size, size);
    return new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error("PNG export failed")), "image/png"
    ));
  }
  return {designs, generate, render, loadLogos, png};
})();
