document.addEventListener('DOMContentLoaded', () => {
    const csvUrl = 'https://raw.githubusercontent.com/Soul-Brews-Studio/two-rivers-oracle/main/%CF%88/lab/github-pages-workshop/travel-cnx-phs.csv';
    const loader = document.getElementById('loader');

    // Initialize the map
    const map = L.map('map', {
        center: [17.5, 100], // Start centered roughly between CM and Phitsanulok
        zoom: 7,
        zoomControl: false
    });

    // Add zoom control at bottom left
    L.control.zoom({
        position: 'bottomleft'
    }).addTo(map);

    // Add Dark Mode Tiles (CartoDB Dark Matter)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    // Fetch and parse the CSV data
    Papa.parse(csvUrl, {
        download: true,
        header: true,
        dynamicTyping: true,
        complete: function (results) {
            const data = results.data.filter(row => row.lat && row.lon);
            renderMap(data);
            loader.style.display = 'none';
        },
        error: function (err) {
            console.error('Error parsing CSV:', err);
            loader.innerHTML = `<p style="color: #ff4d4d">Error loading data. Please check connection.</p>`;
        }
    });

    function renderMap(data) {
        const pathPoints = [];
        const bounds = L.latLngBounds();

        data.forEach((row, index) => {
            const latlng = [row.lat, row.lon];
            pathPoints.push(latlng);
            bounds.extend(latlng);

            // Add markers for every 10th point to avoid clutter, or for the start/end
            if (index === 0 || index === data.length - 1 || index % 15 === 0) {
                const markerColor = (index === 0) ? '#00ff00' : (index === data.length - 1 ? '#ff4d4d' : '#58a6ff');

                const customMarker = L.circleMarker(latlng, {
                    radius: index === 0 || index === data.length - 1 ? 8 : 4,
                    fillColor: markerColor,
                    color: '#fff',
                    weight: 1,
                    opacity: 1,
                    fillOpacity: 0.8
                }).addTo(map);

                // Create popup content
                const popupContent = `
                    <div style="font-family: 'Inter', sans-serif;">
                        <h4 style="margin: 0 0 5px 0; color: #58a6ff;">${row.locality || 'Unknown Location'}</h4>
                        <p style="margin: 0; font-size: 0.8rem; opacity: 0.8;">${row.address || ''}</p>
                        <p style="margin: 8px 0 0 0; font-size: 0.75rem; color: #8b949e;">
                            🕒 ${new Date(row.updated).toLocaleString('th-TH')}
                        </p>
                    </div>
                `;

                customMarker.bindPopup(popupContent);
            }
        });

        // Add a smooth polyline connecting all points
        const polyline = L.polyline(pathPoints, {
            color: '#58a6ff',
            weight: 4,
            opacity: 0.8,
            lineJoin: 'round'
        }).addTo(map);

        // Fit map to markers
        map.fitBounds(bounds, { padding: [50, 50] });

        // Add Animated Train
        const trainIcon = L.divIcon({
            html: '<div class="train-emoji">🚂</div>',
            className: 'custom-train-icon',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });

        const trainMarker = L.marker(pathPoints[0], { icon: trainIcon }).addTo(map);

        let i = 0;
        let animationFrame;

        function moveTrain() {
            if (i < pathPoints.length - 1) {
                const start = pathPoints[i];
                const end = pathPoints[i + 1];

                // Calculate rotation (optional but looks nice)
                const angle = Math.atan2(end[0] - start[0], end[1] - start[1]) * 180 / Math.PI;
                const emoji = document.querySelector('.train-emoji');
                if (emoji) emoji.style.transform = `rotate(${angle + 90}deg)`;

                trainMarker.setLatLng(end);
                i++;
                animationFrame = setTimeout(moveTrain, 50); // Faster and smoother
            } else {
                // Return to start after a pause
                setTimeout(() => {
                    i = 0;
                    trainMarker.setLatLng(pathPoints[0]);
                    moveTrain();
                }, 2000);
            }
        }

        // Start animation
        moveTrain();

        // Add a pulsing effect to the last marker
        if (data.length > 0) {
            const lastPoint = pathPoints[pathPoints.length - 1];
            const pulse = L.circle(lastPoint, {
                radius: 800,
                color: '#ff4d4d',
                fillColor: '#ff4d4d',
                fillOpacity: 0.4,
                weight: 0
            }).addTo(map);

            let scale = 1;
            setInterval(() => {
                scale = scale === 1 ? 1.5 : 1;
                pulse.setRadius(800 * scale);
            }, 1000);
        }
    }
});
