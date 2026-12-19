const API_URL = "https://nyc-airbnb-room-type-predictor-3-erdc.onrender.com"; // your FastAPI server
const $ = s => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- data (borough -> neighbourhoods the model knows) ---------- */
const HOODS = {
  "Bronx": "Allerton|Baychester|Belmont|Bronxdale|Castle Hill|City Island|Claremont Village|Clason Point|Co-op City|Concourse|Concourse Village|East Morrisania|Eastchester|Edenwald|Fieldston|Fordham|Highbridge|Hunts Point|Kingsbridge|Longwood|Melrose|Morris Heights|Morris Park|Morrisania|Mott Haven|Mount Eden|Mount Hope|North Riverdale|Norwood|Olinville|Parkchester|Pelham Bay|Pelham Gardens|Port Morris|Riverdale|Schuylerville|Soundview|Spuyten Duyvil|Throgs Neck|Tremont|Unionport|University Heights|Van Nest|Wakefield|West Farms|Westchester Square|Williamsbridge|Woodlawn",
  "Brooklyn": "Bath Beach|Bay Ridge|Bedford-Stuyvesant|Bensonhurst|Bergen Beach|Boerum Hill|Borough Park|Brighton Beach|Brooklyn Heights|Brownsville|Bushwick|Canarsie|Carroll Gardens|Clinton Hill|Cobble Hill|Columbia St|Coney Island|Crown Heights|Cypress Hills|DUMBO|Downtown Brooklyn|Dyker Heights|East Flatbush|East New York|Flatbush|Flatlands|Fort Greene|Fort Hamilton|Gowanus|Gravesend|Greenpoint|Kensington|Manhattan Beach|Midwood|Mill Basin|Navy Yard|Park Slope|Prospect Heights|Prospect-Lefferts Gardens|Red Hook|Sea Gate|Sheepshead Bay|South Slope|Sunset Park|Vinegar Hill|Williamsburg|Windsor Terrace",
  "Manhattan": "Battery Park City|Chelsea|Chinatown|Civic Center|East Harlem|East Village|Financial District|Flatiron District|Gramercy|Greenwich Village|Harlem|Hell's Kitchen|Inwood|Kips Bay|Little Italy|Lower East Side|Marble Hill|Midtown|Morningside Heights|Murray Hill|NoHo|Nolita|Roosevelt Island|SoHo|Stuyvesant Town|Theater District|Tribeca|Two Bridges|Upper East Side|Upper West Side|Washington Heights|West Village",
  "Queens": "Arverne|Astoria|Bay Terrace|Bayside|Bayswater|Belle Harbor|Bellerose|Breezy Point|Briarwood|Cambria Heights|College Point|Corona|Ditmars Steinway|Douglaston|East Elmhurst|Edgemere|Elmhurst|Far Rockaway|Flushing|Forest Hills|Fresh Meadows|Glendale|Hollis|Holliswood|Howard Beach|Jackson Heights|Jamaica|Jamaica Estates|Jamaica Hills|Kew Gardens|Kew Gardens Hills|Laurelton|Little Neck|Long Island City|Maspeth|Middle Village|Neponsit|Ozone Park|Queens Village|Rego Park|Richmond Hill|Ridgewood|Rockaway Beach|Rosedale|South Ozone Park|Springfield Gardens|St. Albans|Sunnyside|Whitestone|Woodhaven|Woodside",
  "Staten Island": "Arden Heights|Arrochar|Bay Terrace, Staten Island|Bull's Head|Castleton Corners|Clifton|Concord|Dongan Hills|Eltingville|Emerson Hill|Graniteville|Grant City|Great Kills|Grymes Hill|Howland Hook|Huguenot|Mariners Harbor|Midland Beach|New Brighton|New Dorp|New Dorp Beach|New Springville|Oakwood|Port Richmond|Prince's Bay|Randall Manor|Rosebank|Rossville|Shore Acres|Silver Lake|South Beach|St. George|Stapleton|Todt Hill|Tompkinsville|Tottenville|West Brighton|Westerleigh|Willowbrook"
};
const CENTRE = {"Bronx":[40.8448,-73.8648],"Brooklyn":[40.6782,-73.9442],"Manhattan":[40.7265,-73.9815],"Queens":[40.7282,-73.7949],"Staten Island":[40.5795,-74.1502]};
const DEFAULTS = {neighbourhood_group:"Manhattan",neighbourhood:"East Village",latitude:40.7265,longitude:-73.9815,price:150,minimum_nights:3,availability_365:90,number_of_reviews:12,reviews_per_month:0.8,calculated_host_listings_count:1};
const TYPES = {"Entire home/apt":"var(--amb)","Private room":"var(--cy)","Shared room":"var(--cor)"};
const NUM = ["latitude","longitude","price","minimum_nights","availability_365","number_of_reviews","reviews_per_month","calculated_host_listings_count"];
const INT = ["minimum_nights","availability_365","number_of_reviews","calculated_host_listings_count"];

/* ---------- helpers ---------- */
function tween(from, to, ms, fn){
  if (reduce) return fn(to);
  const t0 = performance.now();
  (function f(t){ const k = Math.min(1,(t-t0)/ms); fn(from+(to-from)*(1-Math.pow(1-k,3))); if (k<1) requestAnimationFrame(f); })(t0);
}
const rng = s => () => (s = s*16807 % 2147483647) / 2147483647;

/* ---------- skyline ---------- */
function layer(el, seed, h0, h1, fill, density, extra=""){
  const r = rng(seed); let x = -20, b = "", w = "";
  while (x < 1620){
    const bw = 28 + r()*70, bh = h0 + r()*(h1-h0);
    b += `<rect x="${x|0}" y="${(420-bh)|0}" width="${bw|0}" height="${bh|0}"/>`;
    for (let wy = 420-bh+12; wy < 408; wy += 14)
      for (let wx = x+6; wx < x+bw-8; wx += 11)
        if (r() < density) w += `<rect class="w" x="${wx|0}" y="${wy|0}" width="4" height="6" rx="1" style="opacity:${r()<.7?.9:.15}"/>`;
    x += bw + r()*8;
  }
  el.innerHTML = `<svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice"><g fill="${fill}">${b}</g>${extra}<g fill="#FFC45C">${w}</g></svg>`;
}
function landmarks(){
  const r = rng(7); let w = "";
  for (let y = 270; y < 410; y += 14) for (let x = 388; x < 474; x += 12) if (r()<.6) w += `<rect class="w" x="${x}" y="${y}" width="4" height="6" rx="1"/>`;
  for (let y = 200; y < 410; y += 16){ const hw = 28 - (410-y)*0 ; for (let x = 1076; x < 1126; x += 11) if (r()<.55) w += `<rect class="w" x="${x}" y="${y}" width="4" height="7" rx="1"/>`; }
  return `<g fill="#0a1026" stroke="#8B5CF6" stroke-opacity=".55" stroke-width="1.2">
    <polygon points="380,420 380,262 396,262 396,232 408,232 408,206 416,206 416,178 424,178 424,150 428,150 428,96 429,96 429,70 431,70 431,96 432,96 432,150 436,150 436,178 444,178 444,206 452,206 452,232 464,232 464,262 480,262 480,420"/>
    <polygon points="1064,420 1068,170 1092,140 1099,40 1101,40 1108,140 1132,170 1136,420"/></g>
    <circle class="beacon" cx="430" cy="70" r="3.5" fill="#FB7185"/><circle class="beacon" cx="1100" cy="40" r="3.5" fill="#fff"/>
    <g fill="#FFC45C">${w}</g>`;
}
layer(L1, 11, 40, 150, "#16204a", .22);
layer(L2, 23, 60, 190, "#101839", .26);
layer(L3, 37, 50, 230, "#0a1026", .3, landmarks());

const sky = $("#sky");
for (let i = 0; i < 46; i++){
  const s = document.createElement("i"); s.className = "star";
  s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*55}%;animation-delay:-${Math.random()*4}s;opacity:${.3+Math.random()*.7}`;
  sky.appendChild(s);
}
for (let i = 0; i < 4; i++){
  const c = document.createElement("i"); c.className = "cloud";
  c.style.cssText = `top:${10+i*14}%;width:${220+i*60}px;animation-duration:${90+i*35}s;animation-delay:-${i*28}s`;
  sky.appendChild(c);
}
if (!reduce){
  const wins = [...document.querySelectorAll(".w")];
  setInterval(() => { for (let i = 0; i < 8; i++) wins[Math.random()*wins.length|0].style.opacity = Math.random()<.5 ? .12 : .95; }, 650);
  const lys = [...document.querySelectorAll(".ly")]; let tx = 0, ty = 0, cx = 0, cy = 0, run = false;
  const loop = () => {
    cx += (tx-cx)*.08; cy += (ty-cy)*.08;
    lys.forEach(l => l.style.transform = `translate3d(${cx*l.dataset.d}px,${cy*l.dataset.d*.4}px,0)`);
    if (Math.abs(tx-cx) > .001 || Math.abs(ty-cy) > .001) requestAnimationFrame(loop); else run = false;
  };
  if (matchMedia("(pointer:fine)").matches) $("#hero").addEventListener("mousemove", e => {
    tx = e.clientX/innerWidth - .5; ty = e.clientY/innerHeight - .5; if (!run){ run = true; requestAnimationFrame(loop); }
  });
}

/* ---------- form ---------- */
const form = $("#form"), boro = $("#neighbourhood_group"), hood = $("#neighbourhood");
const range = $("#priceRange"), price = $("#price"), big = $("#priceBig");
Object.keys(HOODS).forEach(b => boro.add(new Option(b, b)));

function fillHoods(sel){
  hood.innerHTML = "";
  HOODS[boro.value].split("|").forEach(n => hood.add(new Option(n, n)));
  if (sel) hood.value = sel;
}
let shown = 0;
function showPrice(v){
  const p = Math.min(1000, Math.max(10, v||10));
  range.style.setProperty("--p", ((p-10)/990*100).toFixed(1));
  range.value = p;
  const to = Math.round(v||0); tween(shown, to, 400, n => big.textContent = Math.round(n).toLocaleString()); shown = to;
}
function setDefaults(){
  boro.value = DEFAULTS.neighbourhood_group; fillHoods(DEFAULTS.neighbourhood);
  NUM.forEach(k => $("#"+k).value = DEFAULTS[k]);
  showPrice(DEFAULTS.price); clearErrors();
}
boro.addEventListener("change", () => { fillHoods(); const c = CENTRE[boro.value]; $("#latitude").value = c[0]; $("#longitude").value = c[1]; });
range.addEventListener("input", () => { price.value = range.value; showPrice(+range.value); });
price.addEventListener("input", () => showPrice(parseFloat(price.value)));

function clearErrors(){ form.querySelectorAll(".f.bad").forEach(f => f.classList.remove("bad")); }
function validate(){
  clearErrors(); let first = null;
  NUM.forEach(k => {
    const el = $("#"+k), v = el.value.trim(), n = Number(v); let msg = "";
    if (v === "" || isNaN(n)) msg = "Enter a number.";
    else if (INT.includes(k) && !Number.isInteger(n)) msg = "Use a whole number.";
    else if (el.min !== "" && n < +el.min) msg = `Must be at least ${el.min}.`;
    else if (el.max !== "" && n > +el.max) msg = `Must be at most ${el.max}.`;
    if (k === "price" && n <= 0) msg = "Price must be above 0.";
    if (msg){ const f = el.closest(".f"); f.classList.add("bad"); f.querySelector(".err").textContent = msg; first = first || el; }
  });
  if (first) first.focus();
  return !first;
}

/* ---------- studio ---------- */
const studio = $("#studio"), stage = $("#stage"), arc = $("#arc"), go = $("#go");
function setState(s, chip){ studio.dataset.state = s; $("#chip").textContent = chip; }

async function predict(e){
  e.preventDefault();
  if (go.disabled || !validate()) return;
  const payload = {neighbourhood_group: boro.value, neighbourhood: hood.value};
  NUM.forEach(k => payload[k] = Number($("#"+k).value));
  go.disabled = true; go.querySelector(".sp").hidden = false; go.querySelector("span").textContent = "Analyzing…";
  stage.dataset.type = ""; arc.style.transition = "none"; arc.style.strokeDashoffset = 100;
  setState("load", "Analyzing");
  try {
    const [res] = await Promise.all([fetch(API_URL + "/predict", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)}), new Promise(r => setTimeout(r, reduce ? 0 : 1100))]);
    if (!res.ok){
      let d = null; try { d = await res.json(); } catch {}
      const m = d && Array.isArray(d.detail) && d.detail[0];
      throw new Error(m ? `${m.loc[m.loc.length-1]}: ${m.msg}` : `The server answered with status ${res.status}.`);
    }
    render(await res.json());
  } catch (err) {
    $("#failMsg").textContent = err instanceof TypeError ? `Can't reach the API at ${API_URL}. Start it with: uvicorn main:app --reload` : err.message;
    setState("fail", "Error");
  } finally {
    go.disabled = false; go.querySelector(".sp").hidden = true; go.querySelector("span").textContent = "Predict Room Type";
  }
}

function render(data){
  const label = data.Predicted_room_type, probs = data.Probability;
  // sklearn orders predict_proba by classes_, which are sorted alphabetically
  const classes = ["Entire home/apt","Private room","Shared room"];
  const color = TYPES[label] || "var(--vio)";
  const top = Math.max(...probs);
  stage.dataset.type = label; studio.style.setProperty("--tc", color);
  $("#label").textContent = label;
  $("#bars").innerHTML = probs.map((p,i) => {
    const n = classes[i] || `Class ${i+1}`;
    return `<div class="bar ${p===top?"win":""}" style="--c:${TYPES[n]||"var(--vio)"}"><div class="top"><span>${n}</span><b data-p="${p*100}">0.0%</b></div><div class="track"><div class="fill" data-p="${p}"></div></div></div>`;
  }).join("");
  setState("done", "Complete");
  const res = $(".result"); res.classList.remove("in-r"); void res.offsetWidth; res.classList.add("in-r");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    arc.style.transition = ""; arc.style.strokeDashoffset = 100 - top*100;
    tween(0, top*100, 1400, v => $("#pct").textContent = v.toFixed(1));
    document.querySelectorAll(".bar").forEach((bar,i) => setTimeout(() => {
      bar.querySelector(".fill").style.transform = `scaleX(${bar.querySelector(".fill").dataset.p})`;
      const b = bar.querySelector("b"); tween(0, +b.dataset.p, 1100, v => b.textContent = v.toFixed(1) + "%");
    }, reduce ? 0 : 350 + i*180));
  }));
}

form.addEventListener("submit", predict);
form.addEventListener("input", e => { const f = e.target.closest(".f.bad"); if (f) f.classList.remove("bad"); });
$("#reset").addEventListener("click", () => { setDefaults(); stage.dataset.type = ""; arc.style.strokeDashoffset = 100; setState("idle", "Ready"); });
setDefaults();
