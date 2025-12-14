let leafletMap, routeLine, adviceControl;

// Icons
const startIcon = L.icon({
  iconUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 64 64"><g fill="none" stroke="none"><rect x="10" y="12" width="44" height="30" rx="8" fill="%23ffd54f"/><rect x="14" y="16" width="36" height="14" rx="3" fill="%23bbdefb"/><circle cx="24" cy="24" r="2.2" fill="%23000" opacity="0.85"/><circle cx="40" cy="24" r="2.2" fill="%23000" opacity="0.85"/><path d="M28 28q4 3 8 0" stroke="%23000" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/><rect x="10" y="38" width="44" height="6" rx="3" fill="%23ffca28"/><circle cx="22" cy="48" r="4" fill="%23333"/><circle cx="42" cy="48" r="4" fill="%23333"/><rect x="14" y="34" width="6" height="3" rx="1.5" fill="%23ef5350"/><rect x="44" y="34" width="6" height="3" rx="1.5" fill="%23ef5350"/></g></svg>',
  iconSize: [36, 36],
  iconAnchor: [18, 36]
});

const destinationIcon = L.icon({
  iconUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 64 64"><g fill="none" stroke="none"><path d="M32 6c-9.39 0-17 7.61-17 17 0 13 17 29 17 29s17-16 17-29c0-9.39-7.61-17-17-17z" fill="%23e53935"/><circle cx="32" cy="23" r="7" fill="%23fff"/></g></svg>',
  iconSize: [36, 36],
  iconAnchor: [18, 36]
});

// Date & Time
function updateDateTime() {
  const now = new Date();
  day.innerText = now.toLocaleDateString("en-US", { weekday: "long" });
  date.innerText = now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  time.innerText = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
setInterval(updateDateTime, 1000);
updateDateTime();

// Location
navigator.geolocation?.getCurrentPosition(pos => {
  fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`)
    .then(r => r.json())
    .then(d => {
      from.value = d.address.city || d.address.town || "";
      from.dataset.lat = pos.coords.latitude;
      from.dataset.lon = pos.coords.longitude;
    });
});

// Autocomplete
let timer;
function searchLocation(q, type) {
  clearTimeout(timer);
  if (q.length < 3) return document.getElementById(`${type}-list`).innerHTML = "";
  timer = setTimeout(() => {
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${q}`)
      .then(r => r.json())
      .then(data => {
        const list = document.getElementById(`${type}-list`);
        list.innerHTML = "";
        data.slice(0, 6).forEach(p => {
          const li = document.createElement("li");
          li.textContent = p.display_name;
          li.onclick = () => {
            const i = document.getElementById(type);
            i.value = p.display_name;
            i.dataset.lat = p.lat;
            i.dataset.lon = p.lon;
            list.innerHTML = "";
          };
          list.appendChild(li);
        });
      });
  }, 300);
}

// Bearing (degrees from north, clockwise) between two lat/lon points
function routeBearing(lat1, lon1, lat2, lon2) {
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (θ * 180 / Math.PI + 360) % 360;
}

// Submit on Enter from either input
['from', 'to'].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        findSunnySide();
      }
    });
  }
});

// Map
function showRoute(lat1, lon1, lat2, lon2) {
  if (!leafletMap) {
    leafletMap = L.map("map").setView([lat1, lon1], 7);
    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19
      }
    ).addTo(leafletMap);
  }

  leafletMap.eachLayer(l => l instanceof L.Marker && leafletMap.removeLayer(l));
  routeLine && leafletMap.removeLayer(routeLine);

  routeLine = L.polyline([[lat1, lon1], [lat2, lon2]], { color: "orange", weight: 4 }).addTo(leafletMap);
  leafletMap.fitBounds(routeLine.getBounds(), { padding: [20, 20] });

  L.marker([lat1, lon1], { icon: startIcon }).addTo(leafletMap);
  L.marker([lat2, lon2], { icon: destinationIcon }).addTo(leafletMap);
}

function setMapAdvice(html) {
  try {
    if (adviceControl) {
      adviceControl.remove();
      adviceControl = null;
    }
    adviceControl = L.control({ position: 'topleft' });
    adviceControl.onAdd = function () {
      const div = L.DomUtil.create('div');
      div.style.cssText = 'background:#1F1A16CC;color:#FFB74D;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,0.08);font-weight:600;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,0.3)';
      div.innerHTML = html;
      return div;
    };
    adviceControl.addTo(leafletMap);
  } catch (_) {}
}

// Main Logic
function findSunnySide() {
  if (!from.dataset.lat || !to.dataset.lat) return;

  const lat1 = +from.dataset.lat, lon1 = +from.dataset.lon;
  const lat2 = +to.dataset.lat, lon2 = +to.dataset.lon;

  // Ensure map container is visible before Leaflet initializes/renders
  const mapContainer = document.getElementById("map");
  mapContainer.style.display = "block";
  showRoute(lat1, lon1, lat2, lon2);

  const sun = SunCalc.getPosition(new Date(), lat1, lon1);
  if (sun.altitude < 0) {
    result.innerHTML = "🌙 <b>No sun exposure expected</b><br>You can sit on either side.";
    setMapAdvice('🌙 Either side is fine');
  } else {
    // Sun azimuth (0=N,90=E,180=S,270=W)
    const sunAz = (sun.azimuth * 180 / Math.PI + 180) % 360;
    // Route direction
    const bearing = routeBearing(lat1, lon1, lat2, lon2);
    // Relative angle: positive if sun is to the RIGHT of travel
    const rel = ((sunAz - bearing + 540) % 360) - 180; // -180..180
    const sunnyOnRight = rel > 0;
    const shaded = sunnyOnRight ? "LEFT" : "RIGHT";

    result.innerHTML = `
      🌤️ <b>For less sun exposure, sit on the ${shaded} side</b><br>
      <span style="font-size:13px;color:#666;">This side stays cooler during your journey</span>
    `;
    setMapAdvice(`🌤️ Sit on the <b>${shaded}</b> side`);
  }

  result.style.display = "block";
}
