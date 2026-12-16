const API = "https://nyc-airbnb-room-type-predictor-ng0i.onrender.com/predict";
const $ = id => document.getElementById(id);

// borough: [latitude, longitude, neighbourhoods known to the model]
const AREAS = {
"Manhattan":[40.776,-73.971,"Battery Park City|Chelsea|Chinatown|Civic Center|East Harlem|East Village|Financial District|Flatiron District|Gramercy|Greenwich Village|Harlem|Hell's Kitchen|Inwood|Kips Bay|Little Italy|Lower East Side|Marble Hill|Midtown|Morningside Heights|Murray Hill|NoHo|Nolita|Roosevelt Island|SoHo|Stuyvesant Town|Theater District|Tribeca|Two Bridges|Upper East Side|Upper West Side|Washington Heights|West Village"],
"Brooklyn":[40.678,-73.944,"Bath Beach|Bay Ridge|Bedford-Stuyvesant|Bensonhurst|Bergen Beach|Boerum Hill|Borough Park|Brighton Beach|Brooklyn Heights|Brownsville|Bushwick|Canarsie|Carroll Gardens|Clinton Hill|Cobble Hill|Columbia St|Coney Island|Crown Heights|Cypress Hills|DUMBO|Downtown Brooklyn|Dyker Heights|East Flatbush|East New York|Flatbush|Flatlands|Fort Greene|Fort Hamilton|Gowanus|Gravesend|Greenpoint|Kensington|Manhattan Beach|Midwood|Mill Basin|Navy Yard|Park Slope|Prospect Heights|Prospect-Lefferts Gardens|Red Hook|Sea Gate|Sheepshead Bay|South Slope|Sunset Park|Vinegar Hill|Williamsburg|Windsor Terrace"],
"Queens":[40.728,-73.795,"Arverne|Astoria|Bay Terrace|Bayside|Bayswater|Belle Harbor|Bellerose|Breezy Point|Briarwood|Cambria Heights|College Point|Corona|Ditmars Steinway|Douglaston|East Elmhurst|Edgemere|Elmhurst|Far Rockaway|Flushing|Forest Hills|Fresh Meadows|Glendale|Hollis|Holliswood|Howard Beach|Jackson Heights|Jamaica|Jamaica Estates|Jamaica Hills|Kew Gardens|Kew Gardens Hills|Laurelton|Little Neck|Long Island City|Maspeth|Middle Village|Neponsit|Ozone Park|Queens Village|Rego Park|Richmond Hill|Ridgewood|Rockaway Beach|Rosedale|South Ozone Park|Springfield Gardens|St. Albans|Sunnyside|Whitestone|Woodhaven|Woodside"],
"Bronx":[40.845,-73.865,"Allerton|Baychester|Belmont|Bronxdale|Castle Hill|City Island|Claremont Village|Clason Point|Co-op City|Concourse|Concourse Village|East Morrisania|Eastchester|Edenwald|Fieldston|Fordham|Highbridge|Hunts Point|Kingsbridge|Longwood|Melrose|Morris Heights|Morris Park|Morrisania|Mott Haven|Mount Eden|Mount Hope|North Riverdale|Norwood|Olinville|Parkchester|Pelham Bay|Pelham Gardens|Port Morris|Riverdale|Schuylerville|Soundview|Spuyten Duyvil|Throgs Neck|Tremont|Unionport|University Heights|Van Nest|Wakefield|West Farms|Westchester Square|Williamsbridge|Woodlawn"],
"Staten Island":[40.579,-74.151,"Arden Heights|Arrochar|Bay Terrace, Staten Island|Bull's Head|Castleton Corners|Clifton|Concord|Dongan Hills|Eltingville|Emerson Hill|Graniteville|Grant City|Great Kills|Grymes Hill|Howland Hook|Huguenot|Mariners Harbor|Midland Beach|New Brighton|New Dorp|New Dorp Beach|New Springville|Oakwood|Port Richmond|Prince's Bay|Randall Manor|Richmond Hill|Rosebank|Rossville|Shore Acres|Silver Lake|South Beach|St. George|Stapleton|Todt Hill|Tompkinsville|Tottenville|West Brighton|Westerleigh|Willowbrook"]
};
const TYPES = [["Entire home/apt","🏡","var(--amber)"],["Private room","🛏️","var(--teal)"],["Shared room","👥","var(--rose)"]];

// skyline
for (let t = 0; t < 26; t++) {
  const tower = document.createElement("div");
  tower.className = "tower";
  tower.style.height = 50 + Math.random() * 95 + "px";
  tower.style.animationDelay = t * 30 + "ms";
  for (let w = 0; w < 30; w++) {
    const win = document.createElement("i");
    if (Math.random() < .3) { win.className = "on"; win.style.animationDelay = .8 + Math.random() * 2 + "s"; }
    tower.append(win);
  }
  $("skyline").append(tower);
}

// dropdowns
const form = $("form");
Object.keys(AREAS).forEach(b => $("borough").add(new Option(b)));
function fillHoods() {
  const [lat, lng, names] = AREAS[$("borough").value];
  $("hood").replaceChildren(...names.split("|").map(n => new Option(n)));
  form.latitude.value = lat;
  form.longitude.value = lng;
}
$("borough").onchange = fillHoods;
fillHoods();

// price slider
const sync = v => { $("priceOut").textContent = "$" + v; };
$("slider").oninput = e => { $("price").value = e.target.value; sync(e.target.value); };
$("price").oninput = e => { $("slider").value = e.target.value; sync(e.target.value); };

form.onsubmit = async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  for (const k in data) if (!k.startsWith("neighbourhood")) data[k] = Number(data[k]);
  const box = $("result");
  box.className = "loading";
  $("btn").disabled = true;
  $("icon").textContent = "🔍";
  $("title").textContent = "Checking the listing…";
  $("note").textContent = "";
  $("bars").innerHTML = "";
  try {
    const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const out = await res.json();
    if (!res.ok) throw new Error(out.detail?.map(d => d.loc.at(-1) + ": " + d.msg).join(", ") || "Server error " + res.status);
    const i = TYPES.findIndex(t => t[0] === out.Predicted_room_type);
    box.className = "done";
    $("icon").textContent = TYPES[i][1];
    $("title").textContent = TYPES[i][0];
    $("note").textContent = `The model gives this ${(out.Probability[i] * 100).toFixed(1)}% probability.`;
    $("bars").innerHTML = TYPES.map(([name, , c], n) => `<div class="row"><div><span>${name}</span><b>${(out.Probability[n] * 100).toFixed(1)}%</b></div><div class="track"><div class="fill" style="--c:${c}" data-w="${out.Probability[n] * 100}"></div></div></div>`).join("");
    setTimeout(() => document.querySelectorAll(".fill").forEach(f => f.style.width = f.dataset.w + "%"), 50);
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    box.className = "";
    $("icon").textContent = "⚠️";
    $("title").textContent = "Couldn't get a prediction";
    $("note").textContent = err instanceof TypeError ? "Start the API with: uvicorn main:app --reload" : err.message;
  }
  $("btn").disabled = false;
};
