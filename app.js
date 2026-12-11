import { GamingRouteOptimizer } from './vpn-router.js';

const optimizer = new GamingRouteOptimizer();
const mainToggle = document.getElementById('main-toggle');
const pingVal = document.getElementById('ping-val');
const stabilityVal = document.getElementById('stability-val');
const toggleText = document.getElementById('toggle-text');
const serverName = document.getElementById('active-server-name');

let updateLoop;

// Saat Güncelleme (Android Simülasyonu)
setInterval(() => {
    const now = new Date();
    document.getElementById('clock').innerText = now.getHours() + ":" + String(now.getMinutes()).padStart(2, '0');
}, 1000);

mainToggle.addEventListener('click', () => {
    if (!optimizer.isConnected) {
        startConnection();
    } else {
        stopConnection();
    }
});

function startConnection() {
    optimizer.isConnected = true;
    mainToggle.classList.add('active');
    toggleText.innerText = 'DURDUR';
    toggleText.style.color = '#ff3d00';
    
    const bestNode = optimizer.getBestRoute();
    serverName.innerText = bestNode.name;

    updateLoop = setInterval(() => {
        const ping = optimizer.calculateRealtimePing(bestNode);
        pingVal.innerText = `${ping} ms`;
        
        // Stabilite hesaplama (Ping ne kadar düşükse o kadar stabil)
        const stability = Math.min(100, Math.max(0, 110 - ping));
        stabilityVal.innerText = `%${Math.round(stability)}`;
        
        // Android Haptic Feedback Simülasyonu
        if (window.navigator.vibrate) window.navigator.vibrate(5);
    }, 800);
}

function stopConnection() {
    optimizer.isConnected = false;
    mainToggle.classList.remove('active');
    toggleText.innerText = 'BAĞLAN';
    toggleText.style.color = '#8b949e';
    clearInterval(updateLoop);
    pingVal.innerText = '-- ms';
    stabilityVal.innerText = '%0';
    serverName.innerText = 'Otomatik Seçim';
}
