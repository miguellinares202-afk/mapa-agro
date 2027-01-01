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
    const nombreMapa = e.packing || e.nombre || e.id;
    const marker = L.marker([e.lat, e.lng], { icon })
      .bindPopup(popup(e))
      .bindTooltip(escapar(nombreMapa), {
        permanent: true,
        direction: "right",
        offset: [10, -7],
        opacity: 0.96,
        // Leaflet usa 200 px por defecto y puede forzar el salto de línea.
        // El nombre más largo del catálogo cabe en este ancho sin partirse.
        minWidth: 55,
        maxWidth: 520,
        className: "agro-map-label"
      });
    capaMarcadores.addLayer(marker);
    marcadoresPorId.set(e.id, marker);
  });
  document.getElementById("visibleCount").textContent = lista.length;
  document.getElementById("totalCount").textContent = ESTABLECIMIENTOS.length;
  document.getElementById("mapSubtitle").textContent =
    `${lista.length} establecimiento${lista.length === 1 ? "" : "s"} según los filtros seleccionados`;
  // La lista general es solo de consulta. Las paradas de ruta se eligen
  // exclusivamente desde la sección «Zonas asignadas».
  document.getElementById("results").innerHTML = lista.length ? lista.map(e =>
    `<button type="button" class="result-item" data-result-id="${escapar(e.id)}"><strong>${escapar(e.packing || e.nombre)}</strong><small>${escapar(e.provincia)} · ${escapar(e.distrito)} · ${escapar(e.id)}</small></button>`
  ).join("") : `<div class="empty">No se encontraron establecimientos con estos filtros.</div>`;
  document.querySelectorAll("[data-result-id]").forEach(button => button.addEventListener("click", () => {
    const e = ESTABLECIMIENTOS.find(x => x.id === button.dataset.resultId);
    if (!e) return;
    const marker = marcadoresPorId.get(e.id);
    map.setView([e.lat, e.lng], 14);
    if (marker) marker.openPopup();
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
function limpiarTodosLosFiltros() {
  // Restablece los filtros generales de búsqueda, provincia y cultivo.
  provinciaActiva = "all";
  cultivoActivo = "all";
  busqueda = "";
  cropSelect.value = "all";
  document.getElementById("searchInput").value = "";
  document.querySelectorAll(".province").forEach(b =>
    b.classList.toggle("active", b.dataset.province === "all")
  );

  // Limpia también las casillas de selección de ZONAS ASIGNADAS.
  // Las asignaciones guardadas se conservan; solo se desmarcan para la ruta.
  if (typeof routeSelectedIds !== "undefined") {
    routeSelectedIds.clear();
    if (typeof renderAssignedZones === "function") renderAssignedZones();
    if (typeof clearCalculatedRoute === "function") clearCalculatedRoute();
    if (typeof updateRouteSelectionUI === "function") updateRouteSelectionUI();
  }

  actualizar();
}
document.getElementById("clearFilters").addEventListener("click", limpiarTodosLosFiltros);
document.getElementById("resetMap").addEventListener("click", limpiarTodosLosFiltros);

// ---------------------------------------------------------------------------
// ASIGNACIÓN DE ZONAS POR RADIO (versión web)
// ---------------------------------------------------------------------------
const zoneColors = { Ica: "#2563eb", Pisco: "#059669", Chincha: "#d97706", Nazca: "#7c3aed" };
let zoneMode = false;
let zoneCenterMarker = null;
let zoneCircle = null;
let savedZoneReference = null;
try { savedZoneReference = JSON.parse(localStorage.getItem("mapaAgroPuntoReferencia") || "null"); } catch { savedZoneReference = null; }
let zonePreviewLayer = L.layerGroup().addTo(map);
let zoneSavedLayer = L.layerGroup().addTo(map);
let clientsInRadius = [];
let assignedZones = {};
try { assignedZones = JSON.parse(localStorage.getItem("mapaAgroAsignaciones") || "{}"); } catch { assignedZones = {}; }
// Por defecto, todos los establecimientos actualmente asignados quedan
// seleccionados para incluirse en la próxima ruta.
const routeSelectedIds = new Set(Object.keys(assignedZones));

// Conserva el orden de la última ruta calculada para mostrarlo también
// en la lista «ZONAS ASIGNADAS» y recuperarlo al volver a abrir el sitio.
let lastRouteOrderIds = [];
try {
  const savedOrder = JSON.parse(localStorage.getItem("mapaAgroOrdenRuta") || "[]");
  if (Array.isArray(savedOrder)) {
    lastRouteOrderIds = savedOrder.filter(id => Object.prototype.hasOwnProperty.call(assignedZones, id));
  }
} catch { lastRouteOrderIds = []; }

function clearRouteOrder() {
  lastRouteOrderIds = [];
  localStorage.removeItem("mapaAgroOrdenRuta");
}

function renderAssignedZones() {
  const container = document.getElementById("assignedZonesList");
  const totalElement = document.getElementById("assignedTotal");
  if (!container || !totalElement) return;

  const grouped = { Ica: [], Pisco: [], Chincha: [], Nazca: [] };
  Object.entries(assignedZones).forEach(([id, zone]) => {
    const establishment = ESTABLECIMIENTOS.find(e => e.id === id);
    if (establishment && grouped[zone]) grouped[zone].push(establishment);
  });

  // Si ya se calculó una ruta, ordenar la lista según su secuencia de visita.
  // Los establecimientos no incluidos en esa ruta quedan después, conservando
  // el orden en que fueron guardados en la zona.
  const routeOrderIndex = new Map(lastRouteOrderIds.map((id, index) => [id, index]));
  Object.values(grouped).forEach(entries => {
    entries.sort((a, b) => {
      const orderA = routeOrderIndex.has(a.id) ? routeOrderIndex.get(a.id) : Number.MAX_SAFE_INTEGER;
      const orderB = routeOrderIndex.has(b.id) ? routeOrderIndex.get(b.id) : Number.MAX_SAFE_INTEGER;
      return orderA - orderB;
    });
  });

  const subtitle = document.querySelector(".assigned-subtitle");
  if (subtitle) subtitle.textContent = lastRouteOrderIds.length
    ? "Orden de visita de la última ruta calculada"
    : "Establecimientos guardados por zona";

  const total = Object.values(grouped).reduce((sum, entries) => sum + entries.length, 0);
  totalElement.textContent = total;

  const sections = Object.entries(grouped).filter(([, entries]) => entries.length > 0);
  if (!sections.length) {
    container.innerHTML = '<div class="empty">Todavía no hay establecimientos asignados.</div>';
    return;
  }

  container.innerHTML = sections.map(([zone, entries]) => `
    <section class="assigned-zone-group">
      <button class="assigned-zone-title" type="button" data-zone-toggle="${escapar(zone)}" aria-expanded="true">
        <span><i class="assigned-dot" style="--zone-color:${zoneColors[zone]}"></i>Zona ${escapar(zone)}</span>
        <span class="assigned-zone-count">${entries.length} <span class="assigned-chevron">▾</span></span>
      </button>
      <div class="assigned-zone-items" data-zone-items="${escapar(zone)}">
        ${entries.map(e => {
          const stopIndex = routeOrderIndex.has(e.id) ? routeOrderIndex.get(e.id) : -1;
          const stopBadge = stopIndex >= 0
            ? `<span class="assigned-route-number" title="Orden de visita">${stopIndex + 1}</span>`
            : "";
          return `
          <div class="assigned-item-row">
            <input type="checkbox" class="route-assigned-check" data-route-id="${escapar(e.id)}" aria-label="Incluir ${escapar(e.packing || e.nombre)} en la ruta" ${routeSelectedIds.has(e.id) ? "checked" : ""}>
            <button class="assigned-item" type="button" data-assigned-id="${escapar(e.id)}">
              <strong>${stopBadge}${escapar(e.packing || e.nombre)}</strong>
              <small>${escapar(e.provincia)} · ${escapar(e.distrito)} · ${escapar(e.id)}</small>
            </button>
          </div>`;
        }).join("")}
      </div>
    </section>`).join("");

  container.querySelectorAll(".assigned-zone-title").forEach(button => {
    button.addEventListener("click", () => {
      const zone = button.dataset.zoneToggle;
      const items = container.querySelector(`[data-zone-items="${zone}"]`);
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      if (items) items.classList.toggle("collapsed", expanded);
      const chevron = button.querySelector(".assigned-chevron");
      if (chevron) chevron.textContent = expanded ? "▸" : "▾";
    });
  });

  container.querySelectorAll(".route-assigned-check").forEach(check => {
    check.addEventListener("change", () => {
      if (check.checked) routeSelectedIds.add(check.dataset.routeId);
      else routeSelectedIds.delete(check.dataset.routeId);
      // Al cambiar las paradas, el orden anterior deja de representar la ruta actual.
      clearRouteOrder();
      updateRouteSelectionUI();
      clearCalculatedRoute();
      renderAssignedZones();
    });
  });

  container.querySelectorAll(".assigned-item").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.assignedId;
      const establishment = ESTABLECIMIENTOS.find(e => e.id === id);
      if (!establishment) return;

      // Quita filtros para que el marcador asignado siempre pueda localizarse.
      provinciaActiva = "all";
      cultivoActivo = "all";
      busqueda = "";
      cropSelect.value = "all";
      document.getElementById("searchInput").value = "";
      document.querySelectorAll(".province").forEach(b => b.classList.toggle("active", b.dataset.province === "all"));
      actualizar();
      const marker = marcadoresPorId.get(id);
      if (marker) {
        map.setView([establishment.lat, establishment.lng], 14);
        marker.openPopup();
      }
    });
  });
}

function getRadiusKm() { return Number(document.getElementById("radiusSlider").value); }
function evaluateZoneRadius() {
  if (!zoneCenterMarker || !zoneCircle) return;
  const center = zoneCenterMarker.getLatLng();
  const radius = zoneCircle.getRadius();
  clientsInRadius = ESTABLECIMIENTOS.filter(e => map.distance(center, [e.lat, e.lng]) <= radius);
  document.getElementById("zonePreviewCount").textContent = clientsInRadius.length;
  zonePreviewLayer.clearLayers();
  clientsInRadius.forEach(e => {
    L.circleMarker([e.lat, e.lng], { radius: 8, color: "#e11d48", weight: 2, fillColor: "#fecdd3", fillOpacity: .85 }).addTo(zonePreviewLayer);
  });
}
function updateRadius() {
  const km = getRadiusKm();
  document.getElementById("radiusValue").textContent = `${km.toFixed(1)} km`;
  if (zoneCircle) { zoneCircle.setRadius(km * 1000); evaluateZoneRadius(); }
}
function activateZoneMode() {
  if (zoneMode) return;
  zoneMode = true;
  document.getElementById("zonePanel").classList.remove("hidden");
  document.getElementById("btnZoneMode").classList.add("active");
  const center = savedZoneReference && Number.isFinite(savedZoneReference.lat) && Number.isFinite(savedZoneReference.lng)
    ? L.latLng(savedZoneReference.lat, savedZoneReference.lng) : map.getCenter();
  const color = zoneColors[document.getElementById("zoneSelect").value] || "#2563eb";
  zoneCenterMarker = L.marker(center, { draggable: true, zIndexOffset: 2000 }).addTo(map);
  zoneCircle = L.circle(center, { radius: getRadiusKm() * 1000, color, fillColor: color, fillOpacity: .13, weight: 2, dashArray: "6 6" }).addTo(map);
  zoneCenterMarker.on("drag", e => { zoneCircle.setLatLng(e.target.getLatLng()); evaluateZoneRadius(); });
  evaluateZoneRadius();
}
function deactivateZoneMode() {
  zoneMode = false;
  document.getElementById("zonePanel").classList.add("hidden");
  document.getElementById("btnZoneMode").classList.remove("active");
  if (zoneCenterMarker) map.removeLayer(zoneCenterMarker);
  if (zoneCircle) map.removeLayer(zoneCircle);
  zoneCenterMarker = null; zoneCircle = null; clientsInRadius = [];
  zonePreviewLayer.clearLayers();
}
function saveZoneAssignment() {
  if (!clientsInRadius.length) { alert("No hay establecimientos dentro del radio seleccionado."); return; }
  const zone = document.getElementById("zoneSelect").value;
  const assignedCount = clientsInRadius.length;
  // El centro usado para asignar la zona será también el origen de la ruta.
  const reference = zoneCenterMarker.getLatLng();
  savedZoneReference = { lat: reference.lat, lng: reference.lng };
  localStorage.setItem("mapaAgroPuntoReferencia", JSON.stringify(savedZoneReference));
  setRouteOrigin(reference, true);

  // REEMPLAZO TOTAL: cada guardado elimina las asignaciones anteriores
  // y conserva únicamente los establecimientos incluidos en el nuevo radio.
  assignedZones = {};
  clientsInRadius.forEach(e => { assignedZones[e.id] = zone; });
  localStorage.setItem("mapaAgroAsignaciones", JSON.stringify(assignedZones));
  // La nueva asignación requiere calcular una nueva secuencia de visita.
  clearRouteOrder();

  // El nuevo conjunto asignado se selecciona automáticamente para la ruta.
  routeSelectedIds.clear();
  Object.keys(assignedZones).forEach(id => routeSelectedIds.add(id));
  renderAssignedZones();
  updateRouteSelectionUI();
  drawSavedZones();
  deactivateZoneMode();
  alert(`${assignedCount} establecimientos asignados a la zona ${zone}. Se eliminaron las asignaciones anteriores y se guardó únicamente esta nueva asignación en este navegador.`);
}
function drawSavedZones() {
  zoneSavedLayer.clearLayers();
  const grouped = {};
  Object.entries(assignedZones).forEach(([id, zone]) => {
    const e = ESTABLECIMIENTOS.find(x => x.id === id);
    if (!e) return;
    (grouped[zone] ||= []).push(e);
  });
  // No se trazan líneas entre establecimientos: una asignación por zona
  // no representa una ruta ni un polígono geográfico.
}

document.getElementById("btnZoneMode").addEventListener("click", () => zoneMode ? deactivateZoneMode() : activateZoneMode());
document.getElementById("closeZone").addEventListener("click", deactivateZoneMode);
document.getElementById("cancelZone").addEventListener("click", deactivateZoneMode);
document.getElementById("saveZone").addEventListener("click", saveZoneAssignment);
document.getElementById("radiusSlider").addEventListener("input", updateRadius);
document.getElementById("zoneSelect").addEventListener("change", () => {
  if (zoneCircle) { const c = zoneColors[document.getElementById("zoneSelect").value] || "#2563eb"; zoneCircle.setStyle({ color: c, fillColor: c }); }
});
drawSavedZones();
renderAssignedZones();
// Limpieza defensiva de capas antiguas de asignación/ruta al cargar esta versión.
zoneSavedLayer.clearLayers();
zonePreviewLayer.clearLayers();


// ---------------------------------------------------------------------------
// RUTA EN AUTOMÓVIL: selección manual + origen en mapa + orden automático
// ---------------------------------------------------------------------------
let routeChoosingOrigin = false;
let routeOrigin = null;
let routeOriginMarker = null;
let routeLine = null;
let routeStopsLayer = L.layerGroup().addTo(map);
const routePanel = document.getElementById("routePanel");

function setRouteOrigin(latlng, fit = false) {
  routeOrigin = L.latLng(latlng.lat, latlng.lng);
  if (routeOriginMarker) map.removeLayer(routeOriginMarker);
  routeOriginMarker = L.marker(routeOrigin, { icon: L.divIcon({className:"",html:'<div class="route-origin-marker"></div>',iconSize:[22,22],iconAnchor:[11,11]}), zIndexOffset:3000 }).addTo(map).bindPopup("Punto de referencia: centro de asignación de zona");
  const originText = document.getElementById("routeOriginText");
  if (originText) originText.textContent = `Origen compartido con la asignación: ${routeOrigin.lat.toFixed(5)}, ${routeOrigin.lng.toFixed(5)}`;
  if (fit) map.panTo(routeOrigin);
}

function updateRouteSelectionUI() {
  document.getElementById("routeSelectedCount").textContent = routeSelectedIds.size;
  document.getElementById("routeSelectedCount").parentElement.querySelector("span").textContent = routeSelectedIds.size === 1 ? "establecimiento asignado seleccionado" : "establecimientos asignados seleccionados";
  const calculateButton = document.getElementById("calculateRoute");
  if (calculateButton) calculateButton.disabled = !(routeOrigin && routeSelectedIds.size > 0);
}
function openRoutePanel() {
  routePanel.classList.remove("hidden");
  document.getElementById("btnRouteMode").classList.add("active");
  updateRouteSelectionUI();
}
function closeRoutePanel() {
  routePanel.classList.add("hidden");
  document.getElementById("btnRouteMode").classList.remove("active");
  routeChoosingOrigin = false;
  map.getContainer().style.cursor = "";
}
function clearCalculatedRoute() {
  if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
  routeStopsLayer.clearLayers();
  const results = document.getElementById("routeResults");
  if (results) { results.classList.add("hidden"); results.innerHTML = ""; }
}
function clearAllRoutes() {
  // Elimina el recorrido calculado, sus paradas y el origen temporal.
  clearCalculatedRoute();
  if (routeOriginMarker) { map.removeLayer(routeOriginMarker); routeOriginMarker = null; }
  routeOrigin = null;
  routeChoosingOrigin = false;
  map.getContainer().style.cursor = "";
  // Conserva el punto de referencia compartido y las selecciones de zonas.
  routeSelectedIds.clear();
  Object.keys(assignedZones).forEach(id => routeSelectedIds.add(id));
  document.querySelectorAll(".route-assigned-check").forEach(check => { check.checked = true; });
  document.getElementById("routeOriginText").textContent = routeOrigin ? `Origen compartido con la asignación: ${routeOrigin.lat.toFixed(5)}, ${routeOrigin.lng.toFixed(5)}` : "Primero guarda una zona para establecer el punto de referencia.";
  updateRouteSelectionUI();
}
document.getElementById("btnRouteMode").addEventListener("click", openRoutePanel);
document.getElementById("closeRoute").addEventListener("click", closeRoutePanel);
document.getElementById("clearRoutes").addEventListener("click", () => {
  clearAllRoutes();
  alert("Se borraron la ruta, el punto de partida y las paradas seleccionadas. Las zonas asignadas no se modificaron.");
});
document.getElementById("chooseOrigin").addEventListener("click", () => {
  if (savedZoneReference) { setRouteOrigin(savedZoneReference, true); updateRouteSelectionUI(); }
  else alert("Primero asigna y guarda una zona. Su centro será automáticamente el punto de partida de la ruta.");
});
map.on("click", event => {
  if (!routeChoosingOrigin) return;
  routeChoosingOrigin = false;
  map.getContainer().style.cursor = "";
  // El clic manual ya no cambia el origen: se comparte el centro guardado de la zona.
  if (savedZoneReference) setRouteOrigin(savedZoneReference);
  updateRouteSelectionUI();
});
function distanceMeters(a,b) { return map.distance([a.lat,a.lng],[b.lat,b.lng]); }
function optimizeStopsNearest(origin, stops) {
  const remaining = [...stops], ordered = [];
  let current = origin;
  while (remaining.length) {
    let bestIndex = 0, bestDistance = Infinity;
    remaining.forEach((stop,index) => { const d = distanceMeters(current, stop); if (d < bestDistance) { bestDistance=d; bestIndex=index; } });
    current = remaining.splice(bestIndex,1)[0]; ordered.push(current);
  }
  return ordered;
}
function formatDistance(m) { return m >= 1000 ? `${(m/1000).toFixed(1)} km` : `${Math.round(m)} m`; }
function formatDuration(sec) { const mins=Math.round(sec/60); const h=Math.floor(mins/60), m=mins%60; return h ? `${h} h ${m} min` : `${mins} min`; }
async function calculateDrivingRoute() {
  const button = document.getElementById("calculateRoute");
  const chosen = [...routeSelectedIds].filter(id => Object.prototype.hasOwnProperty.call(assignedZones, id)).map(id => ESTABLECIMIENTOS.find(e => e.id === id)).filter(Boolean);
  if (!routeOrigin) { alert("Primero selecciona el punto de partida en el mapa."); return; }
  if (!chosen.length) { alert("Marca al menos un establecimiento en la sección Zonas asignadas."); return; }
  if (chosen.length > 25) { alert("Selecciona como máximo 25 establecimientos por recorrido."); return; }
  button.disabled = true; button.textContent = "Calculando recorrido…";
  try {
    clearCalculatedRoute();
    const ordered = optimizeStopsNearest(routeOrigin, chosen);
    const coords = [[routeOrigin.lng,routeOrigin.lat], ...ordered.map(e => [e.lng,e.lat])].map(p => p.join(",")).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=false`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("El servicio de rutas no respondió correctamente.");
    const data = await response.json();
    if (data.code !== "Ok" || !data.routes?.length) throw new Error("No se pudo calcular una ruta por carretera para todos los puntos seleccionados.");
    const route = data.routes[0];

    // Guardar y reflejar en «ZONAS ASIGNADAS» el mismo orden optimizado
    // usado para numerar las paradas y construir el recorrido por carretera.
    lastRouteOrderIds = ordered.map(e => e.id);
    localStorage.setItem("mapaAgroOrdenRuta", JSON.stringify(lastRouteOrderIds));
    renderAssignedZones();

    if (routeLine) map.removeLayer(routeLine);
    routeStopsLayer.clearLayers();
    routeLine = L.geoJSON(route.geometry,{style:{color:"#2563eb",weight:5,opacity:.85}}).addTo(map);
    ordered.forEach((e,index) => L.marker([e.lat,e.lng],{icon:L.divIcon({className:"",html:`<div class="route-stop-marker">${index+1}</div>`,iconSize:[26,26],iconAnchor:[13,13]}),zIndexOffset:2500}).bindPopup(`<b>Parada ${index+1}</b><br>${escapar(e.packing||e.nombre)}<br>${escapar(e.distrito)}, ${escapar(e.provincia)}`).addTo(routeStopsLayer));
    const bounds = routeLine.getBounds(); if (routeOriginMarker) bounds.extend(routeOriginMarker.getLatLng()); map.fitBounds(bounds,{padding:[45,45]});
    const results = document.getElementById("routeResults");
    results.classList.remove("hidden");
    results.innerHTML = `<strong>Ruta optimizada</strong><div class="route-metrics"><div class="route-metric"><strong>${ordered.length}</strong><span>PARADAS</span></div><div class="route-metric"><strong>${formatDistance(route.distance)}</strong><span>DISTANCIA</span></div><div class="route-metric"><strong>${formatDuration(route.duration)}</strong><span>TIEMPO ESTIMADO</span></div></div><div><b>Orden de visita</b></div>${ordered.map((e,i)=>`<div class="route-stop">${i+1}. ${escapar(e.packing||e.nombre)} · ${escapar(e.distrito)}</div>`).join("")}`;
  } catch (error) { alert(`${error.message} Comprueba tu conexión a internet e inténtalo nuevamente.`); }
  finally { button.disabled = false; button.textContent = "Calcular ruta optimizada"; }
}
document.getElementById("calculateRoute").addEventListener("click", calculateDrivingRoute);

// Recupera el mismo punto de referencia guardado para la asignación y la ruta.
if (savedZoneReference && Number.isFinite(savedZoneReference.lat) && Number.isFinite(savedZoneReference.lng)) {
  setRouteOrigin(savedZoneReference);
} else {
  document.getElementById("routeOriginText").textContent = "Primero guarda una zona para establecer el punto de referencia.";
}

// Render inicial después de inicializar filtros, zonas y selección de ruta.
actualizar();
updateRouteSelectionUI();
