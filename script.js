javascript
// Initialize Map
var map = L.map('map').setView([15.3647, 75.1239], 13);

// OpenStreetMap Layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Relief Shelter
L.marker([15.3647, 75.1239]).addTo(map)
    .bindPopup("<b>Green Valley Relief Shelter</b><br>Available Capacity: 80")
    .openPopup();

// Road Hazard
L.marker([15.3700, 75.1300]).addTo(map)
    .bindPopup("<b>⚠ Road Blocked</b><br>Verified Hazard");

// Flooded Area
L.circle([15.3600, 75.1200], {
    color: 'blue',
    fillColor: '#30a3ff',
    fillOpacity: 0.4,
    radius: 500
}).addTo(map)
.bindPopup("Flooded Area");

// Safe Route
L.polyline([
    [15.3550, 75.1150],
    [15.3600, 75.1180],
    [15.3647, 75.1239]
], {
    color: 'lime',
    weight: 5
}).addTo(map)
.bindPopup("Safe Route to Relief Shelter");

// Buttons
function showHome() {
    map.setView([15.3647, 75.1239], 13);
}

function showReport() {
    alert("Hazard Reporting Module will be added in the next step!");
}

function showShelters() {
    alert("Relief Shelter Module will be added in the next step!");
}
