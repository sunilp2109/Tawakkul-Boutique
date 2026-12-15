const colors = {
  "burnt-maroon": { label: "Burnt Maroon", hex: "#642f40", top: "48%", right: "19%" },
  "royal-blue": { label: "Royal Blue", hex: "#315566", top: "32%", right: "14%" },
  "mint-green": { label: "Mint Green", hex: "#747b44", top: "31%", right: "15%" },
  "cloudy-blue": { label: "Cloudy Blue", hex: "#548182", top: "29%", right: "15%" },
  "rose-red": { label: "Rose Red", hex: "#8c223b", top: "31%", right: "16%" },
  "royal-pink": { label: "Royal Pink", hex: "#ad7675", top: "35%", right: "14%" },
};
const demoPrice = 1299;
const priceFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const money = (amount) => priceFormat.format(amount);
const asset = (color, view) => `assets/${color}-${view}.webp`;
const get = (id) => document.getElementById(id);


const options = get("color-options");
const form = get("personalizer-form");
const input = get("name-input");
const preview = get("preview-stage");
const previewImage = get("preview-image");
const previewName = get("preview-name");
const bagDialog = get("bag-dialog");
const bagItems = get("bag-items");
const bagSummary = get("bag-summary");
const confirmation = get("demo-confirmation");
const checkout = get("complete-demo");
const returnToSite = get("return-to-site");
const bagButton = get("open-bag");
const bagStorage = "tawakkul-demo-bag-v1";
const segmenter = "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
let selected = "burnt-maroon";
let bag = readBag();
let dialogTrigger = bagButton;

function readBag() {
  try {
    const saved = JSON.parse(localStorage.getItem(bagStorage));
    return Array.isArray(saved) ? saved.filter((item) =>
      item && Object.hasOwn(colors, item.color) && typeof item.name === "string" &&
      item.name.trim().length > 0 && item.name.length <= 24
    ) : [];
  } catch {
    return [];
  }
}

function updateBag() {
  get("bag-count").textContent = bag.length;
  bagButton.setAttribute("aria-label", `Demo bag, ${bag.length} ${bag.length === 1 ? "item" : "items"}`);
  try {
    localStorage.setItem(bagStorage, JSON.stringify(bag));
  } catch {
    // The bag still works in memory when storage is unavailable.
  }
}

for (const [id, color] of Object.entries(colors)) {
  const label = document.createElement("label");
  label.title = color.label;
  label.innerHTML = `<input type="radio" id="color-${id}" name="mat-color" value="${id}" aria-label="${color.label}">
    <span class="color-chip" style="--chip:${color.hex}" aria-hidden="true"></span>`;
  options.append(label);
}
options.addEventListener("change", (event) => selectColor(event.target.value));

function selectColor(id) {
  const color = colors[id];
  selected = id;
  get(`color-${id}`).checked = true;
  get("selected-color").textContent = color.label;
  get("preview-color").textContent = color.label;
  preview.style.setProperty("--name-top", color.top);
  preview.style.setProperty("--name-right", color.right);
  previewImage.src = asset(id, "preview");
  previewImage.alt = `${color.label} prayer mat`;
}

function renderName() {
  const arabicExample = form.elements.script.value === "ar";
  const example = arabicExample ? "مريم" : "Maryam";
  const name = input.value.trim() || example;
  const length = segmenter ? [...segmenter.segment(name)].length : Array.from(name).length;
  const isArabic = /\p{Script=Arabic}/u.test(name);
  const maximumSize = isArabic ? 9.4 : 6.7;
  const size = Math.min(maximumSize, 83 / Math.max(length, 1));
  input.placeholder = arabicExample ? "مثال: مريم" : "e.g. Maryam";
  previewName.textContent = name;
  previewName.lang = isArabic ? "ar" : "en";
  previewName.style.setProperty("--name-size", `${size}cqw`);
  get("name-length").textContent = `${input.value.length} / ${input.maxLength}`;
}
input.addEventListener("input", () => {
  input.setCustomValidity("");
  renderName();
});
form.querySelector(".script-options").addEventListener("change", renderName);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) {
    input.setCustomValidity("Enter a name for your mat.");
    input.reportValidity();
    return;
  }

  bag.push({ color: selected, name });
  updateBag();
  openBag(event.submitter);
});

function renderBag() {
  bagItems.replaceChildren();
  bagSummary.hidden = bag.length === 0;
  confirmation.hidden = true;
  if (!bag.length) {
    const empty = document.createElement("p");
    empty.textContent = "Your bag is empty.";
    bagItems.append(empty);
    return;
  }

  bag.forEach((item, index) => {
    const color = colors[item.color];
    const row = document.createElement("article");
    row.className = "bag-item";
    row.innerHTML = `<img src="${asset(item.color, "preview")}" alt="" width="74" height="74">
      <div><strong>${color.label}</strong><bdi dir="auto"></bdi></div>
      <div class="bag-item-price"><strong>${money(demoPrice)}</strong><button type="button" class="remove-item">Remove</button></div>`;
    row.querySelector("bdi").textContent = item.name;
    const remove = row.querySelector("button");
    remove.setAttribute("aria-label", `Remove ${color.label} mat for ${item.name}`);
    remove.addEventListener("click", () => {
      bag.splice(index, 1);
      updateBag();
      renderBag();
      const removeButtons = bagItems.querySelectorAll("button");
      const nextButton = removeButtons[Math.min(index, removeButtons.length - 1)];
      (nextButton ?? bagDialog.querySelector(".close-bag")).focus();
    });
    bagItems.append(row);
  });
  get("bag-total").textContent = money(demoPrice * bag.length);
}

function openBag(trigger) {
  dialogTrigger = trigger;
  renderBag();
  bagDialog.showModal();
}
bagButton.addEventListener("click", () => openBag(bagButton));
bagDialog.querySelector(".close-bag").addEventListener("click", () => bagDialog.close());
bagDialog.addEventListener("click", (event) => {
  if (event.target === bagDialog && event.clientX < bagDialog.getBoundingClientRect().left) {
    bagDialog.close();
  }
});
bagDialog.addEventListener("close", () => dialogTrigger?.focus());
returnToSite.addEventListener("click", () => bagDialog.close());
checkout.addEventListener("click", () => {
  bag = [];
  updateBag();
  bagItems.replaceChildren();
  bagSummary.hidden = true;
  confirmation.hidden = false;
  returnToSite.focus();
});

renderName();
updateBag();
get("demo-price").textContent = money(demoPrice);

// The top trim and fabric samples are taken from each colour's folded mat photo.
// Coordinates are fractions of the original image, starting just below the tassels.
const samples = {
  "burnt-maroon": [.15, .81, .34, .36, .46, .5, .71],
  "royal-blue": [.12, .84, .21, .16, .33, .37, .79],
  "mint-green": [.19, .86, .16, .17, .27, .31, .82],
  "cloudy-blue": [.2, .85, .14, .16, .26, .32, .81],
  "rose-red": [.15, .86, .1, .15, .25, .31, .84],
  "royal-pink": [.18, .84, .22, .19, .34, .39, .81],
};

function drawMat(canvas, photo, id) {
  const [start, end, left, right, bottom, from, to] = samples[id];
  const ctx = canvas.getContext("2d");
  const w = photo.naturalWidth;
  const h = photo.naturalHeight;
  const silver = ["cloudy-blue","royal-pink"].includes(id);
  const silk = silver ? ["#958b80","#fff9e5","#ddd5c6"] : ["#ac793f","#ffe4a2","#d3ae6f"];
  for (let x = 0; x < 540; x++) {
    const u = x / 540;
    const sx = (start + u * (end - start)) * w;
    const crest = Math.sin(u * 13) + .5 * Math.cos(u * 27);
    const y = 64 + 8 * crest + 8 * Math.sin(Math.PI * u);
    const trim = left + (right - left) * u;
    ctx.save();
    ctx.translate(x + 8, Math.round(y));
    if (id === "burnt-maroon") {
      const detail = get("velvet");
      ctx.drawImage(detail, 240 + u*560, 535, 1, 210, 0, 38, 1, 720);
      ctx.fillStyle = "rgba(68,0,19,.39)";
      ctx.fillRect(0,38,1,720);
    } else {
      ctx.drawImage(photo,sx,from*h,1,(to-from)*h,0,38,1,720);
    }
    ctx.drawImage(photo,sx,trim*h,1,(bottom-left)*h,0,0,1,39);
    ctx.save();
    ctx.translate(0,796);
    ctx.scale(1,-1);
    ctx.drawImage(photo,sx,trim*h,1,(bottom-left)*h,0,0,1,39);
    ctx.restore();
    const shade = .18 + .14 * Math.cos(u * 13) + .06 * Math.sin(u * 27);
    ctx.fillStyle = "rgba(29,9,9," + shade + ")";
    ctx.fillRect(0,0,1,796);
    for (const side of [-1,1]) {
      ctx.fillStyle = silk[Math.floor(Math.random()*3)];
      ctx.beginPath();
      ctx.moveTo(0,side < 0 ? 1 : 795);
      ctx.lineTo(Math.sin(u*43)*3 + Math.random()*4 - 2, side < 0 ? -42-Math.random()*11 : 838+Math.random()*11);
      ctx.lineWidth = 1.35;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
    }
    ctx.restore();
  }
}

const stage = document.querySelector(".stage");
const room = get("home");
const rail = document.querySelector(".rail");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const shades = Object.keys(colors);
const wrap = n => (n % shades.length + shades.length) % shades.length;
let position = 0;
let target = 0;
let active = -1;
let frame = 0;
let drag = null;
const mats = shades.map((id, index) => {
  const label = colors[id].label;
  const button = document.createElement("button");
  button.className = "rug";
  button.type = "button";
  button.tabIndex = -1;
  button.setAttribute("aria-label",label);
  const canvas = document.createElement("canvas");
  canvas.width = 556;
  canvas.height = 920;
  const lettering = document.createElement("bdi");
  lettering.className = "sample";
  lettering.dir = "auto";
  lettering.textContent = index % 2 ? "مريم" : "Maryam";
  input.addEventListener("input", () => {
    lettering.textContent = input.value.trim() || (index % 2 ? "مريم" : "Maryam");
  });
  button.append(canvas,lettering);
  rail.append(button);
  const photo = new Image();
  photo.onload = async () => {
    if (id === "burnt-maroon") await get("velvet").decode();
    drawMat(canvas,photo,id);
  };
  photo.src = asset(id,"preview");
  const dot = document.createElement("button");
  dot.type = "button";
  dot.style.setProperty("--chip",colors[id].hex);
  dot.setAttribute("aria-label","View " + label);
  dot.title = label;
  dot.onclick = () => choose(index);
  get("dots").append(dot);
  return {button,dot};
});

function animateGallery() {
  frame = 0;
  const delta = target - position;
  position = reduced.matches || drag || Math.abs(delta) < .002 ? target : position + delta * .16;
  const center = wrap(Math.round(position));
  if (active !== center) {
    active = center;
    get("shade").textContent = colors[shades[center]].label;
    selectColor(shades[center]);
    mats.forEach(({dot},i) => dot.setAttribute("aria-pressed",i === center));
  }
  const mobile = innerWidth <= 760;
  const step = mobile ? Math.max(innerWidth*.53,rail.offsetHeight*.52) : Math.max(innerWidth*.19,rail.offsetHeight*.54);
  mats.forEach(({button},i) => {
    const distance = wrap(i - position + 3) - 3;
    const depth = Math.abs(distance);
    const scale = 1 - .155 * depth;
    button.style.transform = 'translateX(-50%) translateX(' + distance*step + 'px) translateY(' + depth*2 + '%) rotateY(' + -distance*17 + 'deg) scale(' + scale + ')';
    button.style.opacity = Math.min(1, (3-depth)*1.8);
    button.style.zIndex = Math.round(10-depth*3);
    button.style.visibility = depth > 2.97 ? "hidden" : "visible";
  });
  if (position !== target) scheduleGallery();
}
function scheduleGallery() {
  if (!frame) frame = requestAnimationFrame(animateGallery);
}
function choose(index) {
  target += wrap(index - target + 3) - 3;
  scheduleGallery();
}
get("previous").onclick = () => choose(Math.round(target)-1);
get("next").onclick = () => choose(Math.round(target)+1);
rail.onpointerdown = event => {
  if (event.button !== 0) return;
  drag = {x:event.clientX, start:position, item:event.target.closest(".rug")};
  rail.setPointerCapture(event.pointerId);
};
rail.onpointermove = event => {
  if (!drag) return;
  target = drag.start + (drag.x - event.clientX) / Math.min(250,innerWidth*.42);
  scheduleGallery();
};
rail.onpointerup = event => {
  if (!drag) return;
  const {x,item} = drag;
  drag = null;
  if (Math.abs(x-event.clientX)<7 && item) {
    const index = mats.findIndex(mat => mat.button === item);
    if (index === active) document.querySelector(".design").click();
    choose(index);
  } else choose(Math.round(target));
};
rail.onpointercancel = () => { drag = null; choose(Math.round(target)); };
stage.addEventListener("keydown",event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    choose(Math.round(target) + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
let lastScroll = -1;
let navigating = false;
document.querySelectorAll('a[href="#personalize"],a[href="#craft"]').forEach(link => {
  link.addEventListener("click", () => {
    navigating = true;
    if (active >= 0) choose(active);
  });
});
function resumeTour() {
  navigating = false;
}
for (const event of ["scrollend","wheel","touchstart","keydown","pointerdown"]) {
  window.addEventListener(event,resumeTour,{passive:true});
}
function tour() {
  const range = room.offsetHeight - stage.offsetHeight;
  const progress = reduced.matches ? 0 : Math.min(1,Math.max(0,(room.offsetTop-scrollY)*-1 / Math.max(1,range)));
  stage.style.setProperty("--zoom",1 + progress*.46);
  const index = Math.round(progress*5);
  if (index !== lastScroll) {
    lastScroll = index;
    if (!navigating) choose(index);
  }
  scheduleGallery();
}
addEventListener("scroll",tour,{passive:true});
addEventListener("resize",tour);
reduced.addEventListener("change",tour);
options.addEventListener("change",() => choose(shades.indexOf(selected)));
function reveal() {
  if (reduced.matches) return;
  for (const curtain of document.querySelectorAll(".drape")) {
    const right = curtain.classList.contains("right");
    curtain.animate([
      { transform:"translateX(0) skewY(0)" },
      { transform:"translateX(-86%) skewY(-12deg)", offset:.77 },
      { transform:"translateX(-112%) skewY(-2deg)" }
    ], {duration:1650,easing:"cubic-bezier(.65,0,.26,1)"});
  }
  rail.animate([{transform:"scale(.45)",opacity:0},{transform:"scale(1)",opacity:1}],
    {duration:1750,easing:"cubic-bezier(.4,0,.15,1)"});
}
document.querySelector(".replay").onclick = reveal;
tour();
animateGallery();
if (!location.hash) reveal();
