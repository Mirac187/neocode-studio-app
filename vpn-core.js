"use strict";

class VPNCore {
    constructor() {
        this.nodes = [
            { id: "local", name: "Your PC", x: 80, y: 175, type: "client" },
            { id: "v-fra", name: "Frankfurt-1", x: 300, y: 80, type: "vpn", rtt: 35 },
            { id: "v-ist", name: "Istanbul-1", x: 300, y: 270, type: "vpn", rtt: 15 },
            { id: "v-lon", name: "London-1", x: 300, y: 175, type: "vpn", rtt: 45 },
            { id: "game", name: "Game Server", x: 550, y: 175, type: "target" }
        ];
        
        this.isConnected = false;
        this.selectedNode = this.nodes[2]; // Istanbul default
        this.particles = [];
        this.init();
    }

    init() {
        this.canvas = document.getElementById("topologyCanvas");
        this.ctx = this.canvas.getContext("2d");
        this.resize();
        
        window.addEventListener("resize", () => this.resize());
        document.getElementById("connect-btn").addEventListener("click", () => this.toggleConnection());
        
        this.renderServers();
        this.animate();
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }

    toggleConnection() {
        this.isConnected = !this.isConnected;
        const btn = document.getElementById("connect-btn");
        const status = document.getElementById("connection-status");
        
        if (this.isConnected) {
            btn.innerText = "DISCONNECT";
            btn.style.background = "#ff4444";
            status.innerText = "Connected: " + this.selectedNode.name;
            status.style.color = "#00ff88";
            this.startSimulation();
        } else {
            btn.innerText = "CONNECT NOW";
            btn.style.background = "#00f2ff";
            status.innerText = "Disconnected";
            status.style.color = "#888";
            this.stopSimulation();
        }
    }

    renderServers() {
        const container = document.getElementById("server-list");
        container.innerHTML = "";
        this.nodes.filter(n => n.type === "vpn").forEach(node => {
            const card = document.createElement("div");
            card.className = `server-card ${this.selectedNode.id === node.id ? "selected" : ""}`;
            card.innerHTML = `<strong>${node.name}</strong><br><small style="color:#00f2ff">${node.rtt}ms</small>`;
            card.onclick = () => {
                this.selectedNode = node;
                this.renderServers();
                if(this.isConnected) this.toggleConnection();
            };
            container.appendChild(card);
        });
    }

    startSimulation() {
        this.simInterval = setInterval(() => {
            const ping = this.selectedNode.rtt + Math.floor(Math.random() * 4);
            document.getElementById("ping-val").innerText = ping + " ms";
            document.getElementById("jitter-val").innerText = Math.floor(Math.random() * 3) + " ms";
            this.spawnPacket();
        }, 600);
    }

    stopSimulation() {
        clearInterval(this.simInterval);
        document.getElementById("ping-val").innerText = "-- ms";
        document.getElementById("jitter-val").innerText = "-- ms";
        this.particles = [];
    }

    spawnPacket() {
        this.particles.push({
            x: 80, y: 175,
            targetX: this.selectedNode.x,
            targetY: this.selectedNode.y,
            progress: 0,
            stage: 1
        });
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw Static Connections
        this.ctx.setLineDash([5, 5]);
        this.ctx.strokeStyle = "rgba(255,255,255,0.1)";
        this.nodes.forEach(n => {
            if(n.type === "vpn") {
                this.ctx.beginPath();
                this.ctx.moveTo(80, 175);
                this.ctx.lineTo(n.x, n.y);
                this.ctx.lineTo(550, 175);
                this.ctx.stroke();
            }
        });

        // Draw Active Route
        if(this.isConnected) {
            this.ctx.setLineDash([]);
            this.ctx.strokeStyle = "rgba(0, 242, 255, 0.5)";
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(80, 175);
            this.ctx.lineTo(this.selectedNode.x, this.selectedNode.y);
            this.ctx.lineTo(550, 175);
            this.ctx.stroke();
        }

        // Draw Nodes
        this.nodes.forEach(n => {
            this.ctx.beginPath();
            this.ctx.arc(n.x, n.y, 6, 0, Math.PI*2);
            this.ctx.fillStyle = n.type === "vpn" ? "#00f2ff" : (n.type === "client" ? "#fff" : "#ff4444");
            this.ctx.fill();
            this.ctx.fillStyle = "#888";
            this.ctx.font = "10px Arial";
            this.ctx.fillText(n.name, n.x - 20, n.y + 20);
        });

        // Update Particles
        for(let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.progress += 0.025;
            
            let curX, curY;
            if(p.stage === 1) {
                curX = 80 + (p.targetX - 80) * p.progress;
                curY = 175 + (p.targetY - 175) * p.progress;
                if(p.progress >= 1) { p.stage = 2; p.progress = 0; }
            } else {
                curX = p.targetX + (550 - p.targetX) * p.progress;
                curY = p.targetY + (175 - p.targetY) * p.progress;
                if(p.progress >= 1) this.particles.splice(i, 1);
            }

            this.ctx.fillStyle = "#00f2ff";
            this.ctx.beginPath();
            this.ctx.arc(curX, curY, 3, 0, Math.PI*2);
            this.ctx.fill();
        }

        requestAnimationFrame(() => this.animate());
    }
}

window.onload = () => new VPNCore();
