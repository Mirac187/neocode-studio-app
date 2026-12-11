(function initGameEngine() {
  if (typeof THREE === 'undefined') {
    // Three.js henüz yüklenmediyse 50ms sonra tekrar dene
    setTimeout(initGameEngine, 50);
    return;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x020408, 0.01);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  document.body.appendChild(renderer.domElement);

  // Işıklandırma
  scene.add(new THREE.AmbientLight(0x404040, 2));
  const sun = new THREE.DirectionalLight(0x38bdf8, 2);
  sun.position.set(5, 10, 7);
  scene.add(sun);

  // Gemi Tasarımı
  const shipGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
  body.rotation.x = Math.PI / 2;
  shipGroup.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.8), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
  shipGroup.add(wing);
  scene.add(shipGroup);

  // Sistemler
  const lasers = [];
  const enemies = [];
  const particles = [];
  let score = 0;
  let health = 100;
  const keys = {};

  // Mermi Oluşturma
  function shoot() {
    const laserGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8);
    const laserMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const laser = new THREE.Mesh(laserGeo, laserMat);
    laser.position.copy(shipGroup.position);
    laser.rotation.x = Math.PI / 2;
    scene.add(laser);
    lasers.push(laser);
  }

  // Düşman Oluşturma
  function spawnEnemy() {
    const enemyGeo = new THREE.OctahedronGeometry(0.8);
    const enemyMat = new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0x7f1d1d });
    const enemy = new THREE.Mesh(enemyGeo, enemyMat);
    enemy.position.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 12, -100);
    scene.add(enemy);
    enemies.push(enemy);
  }

  // Patlama Efekti
  function createExplosion(pos, color) {
    for(let i=0; i<10; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshBasicMaterial({ color }));
      p.position.copy(pos);
      p.userData.velocity = new THREE.Vector3((Math.random()-0.5)*0.3, (Math.random()-0.5)*0.3, (Math.random()-0.5)*0.3);
      p.userData.life = 1.0;
      scene.add(p);
      particles.push(p);
    }
  }

  window.addEventListener('keydown', e => { 
    keys[e.code] = true; 
    if(e.code === 'Space') shoot();
  });
  window.addEventListener('keyup', e => keys[e.code] = false);

  // Yıldız Alanı
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(3000);
  for(let i=0; i<3000; i++) starPos[i] = (Math.random()-0.5)*200;
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({color: 0xffffff, size: 0.1})));

  function animate() {
    requestAnimationFrame(animate);

    // Hareket
    if (keys['ArrowLeft'] || keys['KeyA']) shipGroup.position.x -= 0.15;
    if (keys['ArrowRight'] || keys['KeyD']) shipGroup.position.x += 0.15;
    if (keys['ArrowUp'] || keys['KeyW']) shipGroup.position.y += 0.15;
    if (keys['ArrowDown'] || keys['KeyS']) shipGroup.position.y -= 0.15;
    
    shipGroup.position.x = THREE.MathUtils.clamp(shipGroup.position.x, -12, 12);
    shipGroup.position.y = THREE.MathUtils.clamp(shipGroup.position.y, -7, 7);
    shipGroup.rotation.z = -shipGroup.position.x * 0.05;
    shipGroup.rotation.y = -shipGroup.position.x * 0.02;

    // Lazer Mantığı
    for(let i = lasers.length - 1; i >= 0; i--) {
      lasers[i].position.z -= 1.5;
      if(lasers[i].position.z < -100) {
        scene.remove(lasers[i]);
        lasers.splice(i, 1);
      }
    }

    // Düşman Mantığı
    if(Math.random() < 0.03) spawnEnemy();
    for(let i = enemies.length - 1; i >= 0; i--) {
      enemies[i].position.z += 0.5;
      enemies[i].rotation.y += 0.05;

      // Lazer Çarpışması
      lasers.forEach((laser, lIdx) => {
        if(laser.position.distanceTo(enemies[i].position) < 1.5) {
          createExplosion(enemies[i].position, 0xf87171);
          scene.remove(enemies[i]);
          enemies.splice(i, 1);
          scene.remove(laser);
          lasers.splice(lIdx, 1);
          score += 100;
          const scoreEl = document.getElementById('score');
          if(scoreEl) scoreEl.textContent = score;
        }
      });

      // Oyuncu Çarpışması
      if(enemies[i] && enemies[i].position.distanceTo(shipGroup.position) < 1.2) {
        health -= 20;
        const healthBar = document.getElementById('health-bar');
        if(healthBar) healthBar.style.width = health + '%';
        createExplosion(shipGroup.position, 0xffffff);
        scene.remove(enemies[i]);
        enemies.splice(i, 1);
        if(health <= 0) location.reload();
      }

      if(enemies[i] && enemies[i].position.z > 10) {
        scene.remove(enemies[i]);
        enemies.splice(i, 1);
      }
    }

    // Parçacık Güncelleme
    for(let i = particles.length - 1; i >= 0; i--) {
      particles[i].position.add(particles[i].userData.velocity);
      particles[i].userData.life -= 0.02;
      particles[i].material.opacity = particles[i].userData.life;
      if(particles[i].userData.life <= 0) {
        scene.remove(particles[i]);
        particles.splice(i, 1);
      }
    }

    camera.position.lerp(new THREE.Vector3(shipGroup.position.x * 0.5, shipGroup.position.y * 0.5 + 2, 8), 0.1);
    camera.lookAt(shipGroup.position.x, shipGroup.position.y, -5);

    renderer.render(scene, camera);
  }

  animate();
})();
