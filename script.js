const map = L.map("map", { zoomControl: true }).setView([-14.05, -75.75], 9);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

const COLORES = { Ica: "#2563eb", Pisco: "#059669", Chincha: "#d97706", Nazca: "#7c3aed" };
let provinciaActiva = "all";
let cultivoActivo = "all";
let busqueda = "";
const capaMarcadores = L.layerGroup().addTo(map);
const marcadoresPorId = new Map();

const escapar = (valor) => String(valor ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
);

const cultivos = [...new Set(ESTABLECIMIENTOS.flatMap(e => e.cultivos))].sort((a,b) => a.localeCompare(b, "es"));
const cropSelect = document.getElementById("cropSelect");
cultivos.forEach(c => {
  const option = document.createElement("option");
  option.value = c; option.textContent = c; cropSelect.appendChild(option);
});

function filtrados() {
  const q = busqueda.trim().toLocaleLowerCase("es");
  return ESTABLECIMIENTOS.filter(e => {
    const provinciaOk = provinciaActiva === "all" || e.provincia.toLowerCase() === provinciaActiva.toLowerCase();
    const cultivoOk = cultivoActivo === "all" || e.cultivos.some(c => c.toLowerCase() === cultivoActivo.toLowerCase());
    const texto = [e.packing, e.nombre, e.fundo, e.distrito, e.provincia, e.id].join(" ").toLocaleLowerCase("es");
    return provinciaOk && cultivoOk && (!q || texto.includes(q));
  });
}

function popup(e) {
  const tags = e.cultivos.length
    ? `<div class="crop-tags">${e.cultivos.map(c => `<span class="crop-tag">${escapar(c)}</span>`).join("")}</div>`
    : "No especificado";
  return `<div class="popup-title">${escapar(e.packing || e.nombre)}</div>
    <div class="popup-row"> <b>Provincia:</b> ${escapar(e.provincia)}</div>
    <div class="popup-row"><b>Departamento:</b> ${escapar(e.departamento)}</div>
    <div class="popup-row"><b>Distrito:</b> ${escapar(e.distrito)}</div>
    <div class="popup-row"><b>Fundo / Planta:</b> ${escapar(e.fundo || "No especificado")}</div>
    <div class="popup-row"><b>Cultivos:</b> ${tags}</div>
    <div class="popup-row"><b>Coordenadas:</b> ${e.lat.toFixed(6)}, ${e.lng.toFixed(6)}</div>`;
}

function actualizar() {
  const lista = filtrados();
  capaMarcadores.clearLayers();
  marcadoresPorId.clear();
  lista.forEach(e => {
    const color = COLORES[e.provincia] || "#2563eb";
    const icon = L.divIcon({
      className: "",
      html: `<div class="marker-pin" style="--pin:${color}"><span>🌱</span></div>`,
      iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -25]
    });
    const marker = L.marker([e.lat, e.lng], { icon }).bindPopup(popup(e)).bindTooltip(escapar(e.packing));
    capaMarcadores.addLayer(marker);
    marcadoresPorId.set(e.id, marker);
  });
  document.getElementById("visibleCount").textContent = lista.length;
  document.getElementById("totalCount").textContent = ESTABLECIMIENTOS.length;
  document.getElementById("mapSubtitle").textContent =
    `${lista.length} establecimiento${lista.length === 1 ? "" : "s"} según los filtros seleccionados`;
  document.getElementById("results").innerHTML = lista.length ? lista.map(e =>
    `<button class="result-item" data-id="${escapar(e.id)}"><strong>${escapar(e.packing || e.nombre)}</strong><small>${escapar(e.provincia)} · ${escapar(e.distrito)} · ${escapar(e.id)}</small></button>`
  ).join("") : `<div class="empty">No se encontraron establecimientos con estos filtros.</div>`;

  document.querySelectorAll(".result-item").forEach(btn => btn.addEventListener("click", () => {
    const e = ESTABLECIMIENTOS.find(x => x.id === btn.dataset.id);
    const marker = marcadoresPorId.get(btn.dataset.id);
    if (e && marker) { map.setView([e.lat, e.lng], 13); marker.openPopup(); }
  }));

  ["all", "Ica", "Pisco", "Chincha", "Nazca"].forEach(p => {
    const n = p === "all" ? ESTABLECIMIENTOS.length : ESTABLECIMIENTOS.filter(e => e.provincia === p).length;
    const id = p === "all" ? "count-all" : `count-${p.toLowerCase()}`;
    document.getElementById(id).textContent = n;
  });
  if (lista.length) {
    const bounds = L.latLngBounds(lista.map(e => [e.lat, e.lng]));
    map.fitBounds(bounds, { padding: [35, 35], maxZoom: 11 });
  }
}

document.querySelectorAll(".province").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".province").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  provinciaActiva = btn.dataset.province;
  actualizar();
}));
cropSelect.addEventListener("change", () => { cultivoActivo = cropSelect.value; actualizar(); });
document.getElementById("searchInput").addEventListener("input", e => { busqueda = e.target.value; actualizar(); });
document.getElementById("clearFilters").addEventListener("click", () => {
  provinciaActiva = "all"; cultivoActivo = "all"; busqueda = "";
  cropSelect.value = "all"; document.getElementById("searchInput").value = "";
  document.querySelectorAll(".province").forEach(b => b.classList.toggle("active", b.dataset.province === "all"));
  actualizar();
});
document.getElementById("resetMap").addEventListener("click", () => {
  provinciaActiva = "all"; cultivoActivo = "all"; busqueda = "";
  cropSelect.value = "all"; document.getElementById("searchInput").value = "";
  document.querySelectorAll(".province").forEach(b => b.classList.toggle("active", b.dataset.province === "all"));
  actualizar();
});
actualizar();
