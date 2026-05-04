document.addEventListener("DOMContentLoaded", () => {
    // Smooth Page Transition Logic
    const links = document.querySelectorAll("a");

    links.forEach(link => {
        link.addEventListener("click", e => {
            const href = link.getAttribute("href");
            // Ensure it's a valid internal link
            if (href && href !== "#" && !href.startsWith("javascript")) {
                e.preventDefault();
                document.body.classList.add("fade-out");
                setTimeout(() => {
                    window.location.href = href;
                }, 500); // Wait for animation to finish
            }
        });
    });

    // Cursor Glow Effect
    const cursorGlow = document.createElement('div');
    cursorGlow.classList.add('cursor-glow');
    document.body.appendChild(cursorGlow);

    document.addEventListener('mousemove', (e) => {
        cursorGlow.style.left = `${e.clientX}px`;
        cursorGlow.style.top = `${e.clientY}px`;
    });

    // Change cursor glow color on hover
    document.querySelectorAll('a, button, .btn, select, input').forEach(el => {
        el.addEventListener('mouseenter', () => cursorGlow.classList.add('active'));
        el.addEventListener('mouseleave', () => cursorGlow.classList.remove('active'));
    });

    // Initialize Charts if on Visualizations Page
    const aqiCtx = document.getElementById('aqiChart');
    const pollutantCtx = document.getElementById('pollutantChart');

    if (aqiCtx && pollutantCtx && typeof Chart !== 'undefined') {
        // Line Chart: AQI Trends
        new Chart(aqiCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Average AQI',
                    data: [320, 280, 250, 180, 150, 120],
                    borderColor: '#00c6ff',
                    backgroundColor: 'rgba(0, 198, 255, 0.2)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { labels: { color: 'white' } }
                },
                scales: {
                    x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                    y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                }
            }
        });

        // Bar Chart: Pollutant Levels
        new Chart(pollutantCtx, {
            type: 'bar',
            data: {
                labels: ['PM2.5', 'PM10', 'NO2', 'CO', 'SO2'],
                datasets: [{
                    label: 'Concentration (µg/m³)',
                    data: [150, 220, 80, 40, 30],
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)'
                    ],
                    borderColor: 'rgba(255,255,255,0.5)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { labels: { color: 'white' } }
                },
                scales: {
                    x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                    y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                }
            }
        });
    }

    // Custom Magnetic Cursor Logic
    const circle = document.getElementById('circle');
    if (circle) {
        let targetX = 0;
        let targetY = 0;
        let posX = 0;
        let posY = 0;

        window.addEventListener('mousemove', (e) => {
            targetX = e.clientX - window.innerWidth / 2;
            targetY = e.clientY - window.innerHeight / 2;
        });

        const updateCursor = () => {
            // Smooth movement using linear interpolation
            posX += (targetX - posX) * 0.1;
            posY += (targetY - posY) * 0.1;
            
            // Calculate tilt based on velocity
            const velX = (targetX - posX) * 0.1;
            const velY = (targetY - posY) * 0.1;

            circle.style.transform = `translate3d(${posX}px, ${posY}px, 0) rotateX(${-velY}deg) rotateY(${velX}deg)`;
            requestAnimationFrame(updateCursor);
        };
        updateCursor();
    }

    // Sprinkle Effect Logic
    const createSprinkles = (x, y, count) => {
        const colors = ['#00c6ff', '#ffffff', '#a855f7', '#00e676'];
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.classList.add('sprinkle-particle');
            document.body.appendChild(particle);

            particle.style.left = `${x}px`;
            particle.style.top = `${y}px`;

            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 150 + 50;
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;

            particle.style.background = colors[Math.floor(Math.random() * colors.length)];
            const size = Math.random() * 6 + 3;
            particle.style.width = `${size}px`;
            particle.style.height = `${size}px`;

            const animation = particle.animate([
                { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                { transform: `translate(${tx}px, ${ty}px) scale(0)`, opacity: 0 }
            ], {
                duration: 800,
                easing: 'ease-out',
                fill: 'forwards'
            });

            animation.onfinish = () => particle.remove();
        }
    };

    // Sprinkle Effect on Title (Click & Automatic)
    const mainTitle = document.querySelector('.hero-content h1');
    if (mainTitle) {
        // Click Interaction
        mainTitle.addEventListener('click', (e) => {
            createSprinkles(e.clientX, e.clientY, 60);
        });

        // Automatic Interaction (Without Clicking)
        setInterval(() => {
            const rect = mainTitle.getBoundingClientRect();
            if (rect.width > 0) { // Check if visible
                const randomX = rect.left + Math.random() * rect.width;
                const randomY = rect.top + Math.random() * rect.height;
                createSprinkles(randomX, randomY, 15); // Smaller burst
            }
        }, 2500);
    }

    // Vehicle Animation Logic for Result Page (Poor AQI)
    if (window.location.href.toLowerCase().includes('result')) {
        const content = document.body.innerText.toLowerCase();
        if (content.includes('poor') || content.includes('unhealthy') || content.includes('hazardous')) {
            addVehicles();
        }
    }

    // Fetch live weather and air quality data
    fetchLiveWeather();
});

function predictAQI() {
    // Get input values
    const factories = parseInt(document.getElementById("factories").value) || 0;
    const waste = parseFloat(document.getElementById("waste").value) || 0;
    const traffic = parseInt(document.getElementById("traffic").value) || 10;

    const result = document.getElementById("result");
    const btn = document.querySelector(".firefly-btn") || document.querySelector("button");

    // Simulate processing delay
    btn.innerText = "Processing...";
    result.classList.add("hidden");

    setTimeout(() => {
        // Mock Algorithm: Base random + weighted factors
        // This simulates the backend logic until connected
        const baseNoise = Math.floor(Math.random() * 50);
        const calculatedAQI = baseNoise + (factories * 1.5) + (waste * 3) + traffic;
        const finalAQI = Math.min(Math.floor(calculatedAQI), 500); // Cap at 500

        let color = "green";
        let status = "Good";

        if (finalAQI > 50 && finalAQI <= 100) {
            color = "goldenrod";
            status = "Moderate";
        } else if (finalAQI > 100 && finalAQI <= 200) {
            color = "orange";
            status = "Poor";
        } else if (finalAQI > 200) {
            color = "red";
            status = "Very Poor";
        }

        result.classList.remove("hidden");
        result.style.background = color;
        result.innerHTML = `<strong>Predicted AQI: ${finalAQI}</strong> <br> Status: ${status}`;

        if (status === "Poor" || status === "Very Poor") {
            addVehicles();
        }

        btn.innerText = "Analyze & Predict";
    }, 800);
}

function addVehicles() {
    if (document.querySelector('.vehicle-container')) return;

    const vehicleContainer = document.createElement('div');
    vehicleContainer.classList.add('vehicle-container');

    const car1 = document.createElement('div');
    car1.classList.add('vehicle', 'car-left');

    const car2 = document.createElement('div');
    car2.classList.add('vehicle', 'car-right');

    vehicleContainer.appendChild(car1);
    vehicleContainer.appendChild(car2);
    document.body.appendChild(vehicleContainer);

    // Add Traffic Sound
    const audio = new Audio('https://www.soundjay.com/transportation/traffic-1.mp3');
    audio.loop = true;
    audio.volume = 0.5;
    audio.play().catch(e => console.log("Audio autoplay blocked:", e));
}

function fetchLiveWeather() {
    const defaultLat = 40.7128; // Default: New York
    const defaultLon = -74.0060;

    if (!navigator.geolocation) {
        console.warn("Geolocation not supported. Using default location.");
        fetchWeatherData(defaultLat, defaultLon);
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            fetchWeatherData(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
            console.warn("Geolocation denied or error:", error.message);
            // Fallback to default location so the user sees *some* data
            fetchWeatherData(defaultLat, defaultLon);
        },
        { timeout: 5000 } // Add 5s timeout to prevent hanging
    );
}

function fetchWeatherData(lat, lon) {
    fetch(`/get_weather?lat=${lat}&lon=${lon}`)
        .then(response => {
            if (!response.ok) throw new Error(`Server Error: ${response.status}`);
            return response.json();
        })
        .then(data => {
            // Update Location
            if (data.location) {
                const locEl = document.getElementById('location-display');
                if (locEl) {
                    locEl.innerText = data.location;
                    locEl.style.display = 'block';
                }
            }

            // Update Weather
            if (data.weather && data.weather.temperature !== undefined) {
                const temp = document.getElementById('temp');
                if (temp) temp.innerText = `${data.weather.temperature}°C`;
            }

            // Update Air Quality
            if (data.air_quality) {
                const aq = data.air_quality;

                const update = (id, val) => {
                    const el = document.getElementById(id);
                    if (el) el.innerText = (val !== undefined && val !== null) ? val : '--';
                };
                update('pm25', aq.pm2_5);
                update('co', aq.carbon_monoxide);
                update('no2', aq.nitrogen_dioxide);
                update('ozone', aq.ozone);
                update('pm10', aq.pm10);
                update('so2', aq.sulphur_dioxide);

                // Update AQI Status
                if (aq.status) {
                    const statusDiv = document.getElementById('aqi-status-display');
                    const statusText = document.getElementById('aqi-status-text');
                    const valText = document.getElementById('aqi-val-text');

                    if (statusDiv && statusText) {
                        statusText.innerText = aq.status;
                        if (valText && aq.us_aqi !== undefined) {
                            valText.innerText = `(AQI: ${aq.us_aqi})`;
                        }
                        statusDiv.style.display = 'inline-block';

                        // Color coding
                        let bg = '#95a5a6'; // Default
                        if (aq.status === 'Good') bg = '#2ecc71';
                        else if (aq.status === 'Moderate') bg = '#f1c40f';
                        else if (aq.status === 'Unhealthy for Sensitive Groups') bg = '#e67e22';
                        else if (aq.status === 'Unhealthy') bg = '#e74c3c';
                        else if (aq.status === 'Very Unhealthy') bg = '#8e44ad';
                        else if (aq.status === 'Hazardous') bg = '#c0392b';
                        statusDiv.style.background = bg;
                    }
                }
            }
        })
        .catch(err => console.error("Error fetching weather:", err));
}
