// generate // https://github.com/oblakstudio/qr-code-styling
function generate(extension="canvas", url="https://ohno.github.io/qr-code-generator/", color="#1B1817", design="dots") {

  const width = (extension === "svg") ? 200 : 1200;
  const height = (extension === "svg") ? 200 : 1200;
  const cornersSquareType = (design === "dots") ? "extra-rounded" : "square";
  const cornersDotType = (design === "dots") ? "dot" : "square";
  const dotsType = (design === "dots") ? "dots" : "square";
  // let logoImage = logo_string(logo);

  const qrCode = new QRCodeStyling({
    width: width,
    height: height,
    type: extension,
    data: url,
    // image: logoImage,
    backgroundOptions: {
      color: "transparent",
    },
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
    imageOptions: {
      imageSize: 0.5,
      margin: 10
    },
  });
  
  // return
  return qrCode;
}

// display
function display(id, qrcode, background="#FFFFFF") {
  // reset
  let parent = document.getElementById(id);
  while (parent.lastChild) {
    parent.removeChild(parent.lastChild);
  }
  // show
  qrcode.append(parent);
  // resize
  let child = parent.children[0];
  let qrSize = getComputedStyle(document.querySelector(':root')).getPropertyValue('--qr-size');
  child.style.width  = qrSize;
  child.style.height = qrSize;
  parent.parentNode.style.background = background;
  // return
  return child;
}

// get URL
function getURL() {
  let url = document.getElementById('url').value;
  if (url=="") {
    url = "https://ohno.github.io/qr-code-generator/";
  }
  return url;
}

// get color
function getColor(color_number) {
  let color = document.getElementById(`color-${color_number}`).value;
  if (!/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(color)) {
    color = getComputedStyle(document.querySelector(':root')).getPropertyValue(`--qr-color-${color_number}`);
  }
  return color;
}

// get design
function getDesign(design_number) {
  let design = "dots";
  design_number % 2 === 0 ? design = "square" : design = "dots";
  return design;
}

// template
function template(n, m, extension="canvas") {
  let url = getURL();
  let color = getColor(n);
  let design = getDesign(m);
  return generate(extension, url, color, design);
}

// download
function download(n, m, extension="canvas") {
  template(n, m, extension).download({ name: "QR", extension: extension });
  return 0;
}

// update
function update(n) {
  if (n === 0) {
    for (let i = 1; i <= 5; i++) {
      for (let j = 1; j <= 2; j++) {
        display(`qrcode-${i}-${j}`, template(i, j, "canvas"), "#FFFFFF90");
      }
      document.querySelector(':root').style.setProperty(`--qr-color-${i}`, getColor(i));
    }
  } else {
    display(`qrcode-${n}-${1}`, template(n, 1, "canvas"), "#FFFFFF90");
    display(`qrcode-${n}-${2}`, template(n, 2, "canvas"), "#FFFFFF90");
    document.querySelector(':root').style.setProperty(`--qr-color-${n}`, getColor(n));
  }
  return 0;
  // #00000040
}

// on load
window.onload = function() {
  // set colors
  for (let i = 1; i <= 5; i++) {
    let color = window.getComputedStyle(document.querySelector(':root')).getPropertyValue(`--qr-color-${i}`);
    document.getElementById(`color-${i}`).value = color;
  }
  // update QR codes
  update(0);
}