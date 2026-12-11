class VPNCore {
    constructor() {
        this.nodes = [
            { id: 'local', name: 'Your PC', x: 100, y: 200, type: 'client' },
            { id: 'v-fra', name: 'Frankfurt-1', x: 350, y: 100, type: 'vpn', rtt: 35 },
            { id: 'v-ist', name: 'Istanbul-1', x: 350, y: 300, type: 'vpn', rtt: 15 },
            { id: 'v-lon', name: 'London-1', x: 350, y: 200, type: 'vpn', rtt: 45 },
            { id: 'game', name: 'Game Server (EU)', x: 700, y: 200, type: 'target' }
        ];
        
        this.isConnected = false;
        this.selectedNode = this.nodes[2]; // Default Istanbul
        this.canvas = document.getElementById('topologyCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        
        this.init();
    }

    init() {
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        this.renderServers();
        this.animate();
        
        document.getElementById('connect-btn').addEventListener('click', () => this.toggleConnection());
    }

    resizeCanvas() {
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
    }

    toggleConnection() {
        this.isConnected = !this.isConnected;
        const btn = document.getElementById('connect-btn');
        const status = document.getElementById('connection-status');
        
        if (this.isConnected) {
            btn.innerText = "DISCONNECT";
            btn.style.background = "#ff4444";
            status.innerText = "Connected via " + this.selectedNode.name;
            status.style.color = "#00ff88";
            this.startMetrics();
        } else {
            btn.innerText = "CONNECT NOW";
            btn.style.background = "#00f2ff";
            status.innerText = "Disconnected";
            status.style.color = "#888";
            this.stopMetrics();
        }
    }

    renderServers() {
        const container = document.getElementById('server-list');
        this.nodes.filter(n => n.type === 'vpn').forEach(node => {
            const card = document.createElement('div');
            card.className = 'server-card';
            card.innerHTML = `
                <div style="font-weight:bold">${node.name}</div>
                <div style="color:#00f2ff; font-size:12px">Est. Ping: ${node.rtt}ms</div>
            `;
            card.onclick = () => {
                this.selectedNode = node;
                if(this.isConnected) this.toggleConnection();
            };
            container.appendChild(card);
        });
    }

    startMetrics() {
        this.metricsInterval = setInterval(() => {
            const basePing = this.selectedNode.rtt + Math.floor(Math.random() * 5);
            const jitter = Math.floor(Math.random() * 3);
            document.getElementById('ping-val').innerText = `${basePing} ms`;
            document.getElementById('jitter-val').innerText = `${jitter} ms`;
            
            // Simüle edilen UDP paketleri
            if(Math.random() > 0.1) this.spawnPacket();
        }, 500);
    }

    stopMetrics() {
        clearInterval(this.metricsInterval);
        document.getElementById('ping-val').innerText = "-- ms";
        document.getElementById('jitter-val').innerText = "-- ms";
    }

    spawnPacket() {
        this.particles.push({
            x: 100, y: 200,
            targetX: this.selectedNode.x,
            targetY: this.selectedNode.y,
            progress: 0,
            stage: 'to-vpn'
        });
    }

    drawNode(node) {
        const { x, y, name, type } = node;
        const ctx = this.ctx;
        
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = type === 'vpn' ? '#00f2ff' : (type === 'client' ? '#fff' : '#ff4444');
        ctx.fill();
        ctx.shadowBlur = 15;
        ctx.shadowColor = ctx.fillStyle;
        
        ctx.fillStyle = "#fff";
        ctx.font = "12px Arial";
        ctx.fillText(name, x - 20, y + 25);
        ctx.shadowBlur = 0;
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw Connections
        this.ctx.strokeStyle = "rgba(255,255,255,0.05)";
        this.ctx.lineWidth = 1;
        this.nodes.forEach(node => {
            if(node.type === 'vpn') {
                this.ctx.beginPath();
                this.ctx.moveTo(100, 200);
                this.ctx.lineTo(node.x, node.y);
                this.ctx.lineTo(700, 200);
                this.ctx.stroke();
            }
        });

        // Active Route
        if(this.isConnected) {
            this.ctx.strokeStyle = "rgba(0, 242, 255, 0.4)";
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(100, 200);
            this.ctx.lineTo(this.selectedNode.x, this.selectedNode.y);
            this.ctx.lineTo(700, 200);
            this.ctx.stroke();
        }

        // Draw Nodes
        this.nodes.forEach(n => this.drawNode(n));

        // Animate Packets (UDP Simulation)
        this.particles.forEach((p, index) => {
            p.progress += 0.02;
            let currentX, currentY;
            
            if(p.stage === 'to-vpn') {
                currentX = 100 + (p.targetX - 100) * p.progress;
                currentY = 200 + (p.targetY - 200) * p.progress;
                if(p.progress >= 1) {
                    p.stage = 'to-target';
                    p.progress = 0;
                    p.startX = p.targetX;
                    p.startY = p.targetY;
                }
            } else {
                currentX = p.startX + (700 - p.startX) * p.progress;
                currentY = p.startY + (200 - p.startY) * p.progress;
                if(p.progress >= 1) this.particles.splice(index, 1);
            }

            this.ctx.fillStyle = "#00f2ff";
            this.ctx.beginPath();
            this.ctx.arc(currentX, currentY, 3, 0, Math.PI * 2);
            this.ctx.fill();
        });

        requestAnimationFrame(() => this.animate());
    }
}

new VPNCore();
