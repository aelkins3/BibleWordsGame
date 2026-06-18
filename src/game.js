"use strict";

(() => {
  const canvas = document.querySelector("#gameCanvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.querySelector("#score");
  const progressEl = document.querySelector("#progress");
  const currentWordEl = document.querySelector("#currentWord");
  const versePanel = document.querySelector("#versePanel");
  const overlay = document.querySelector("#messageOverlay");
  const overlayScripture = overlay.querySelector(".scripture");
  const overlayReference = overlay.querySelector(".reference");
  const startButton = document.querySelector("#startButton");
  const wordButton = document.querySelector("#wordButton");
  const leftButton = document.querySelector("#leftButton");
  const rightButton = document.querySelector("#rightButton");

  const TAU = Math.PI * 2;
  const WORDS = [
    "Grace",
    "Love",
    "Faith",
    "Hope",
    "Peace",
    "Truth",
    "Light",
    "Mercy",
    "Joy",
    "Life",
    "Gospel",
    "Kingdom",
  ];

  const REGIONS = [
    {
      name: "Americas",
      angle: Math.PI * 1.08,
      radius: 0.58,
      verse: "John 3:16 - God loves the whole world.",
    },
    {
      name: "Europe",
      angle: Math.PI * 1.52,
      radius: 0.42,
      verse: "Romans 10:15 - Beautiful are the feet that bring good news.",
    },
    {
      name: "Africa",
      angle: Math.PI * 1.8,
      radius: 0.5,
      verse: "Psalm 96:3 - Declare his glory among the nations.",
    },
    {
      name: "Middle East",
      angle: Math.PI * 0.02,
      radius: 0.37,
      verse: "Luke 2:10 - Good news of great joy is for all people.",
    },
    {
      name: "Asia",
      angle: Math.PI * 0.38,
      radius: 0.58,
      verse: "Matthew 5:14 - You are the light of the world.",
    },
    {
      name: "Oceania",
      angle: Math.PI * 0.78,
      radius: 0.62,
      verse: "Acts 1:8 - Witnesses to the ends of the earth.",
    },
  ];

  const state = {
    phase: "ready",
    score: 0,
    wordIndex: 0,
    playerAngle: -Math.PI / 2,
    spin: 0,
    lastShotAt: -1,
    elapsed: 0,
    projectiles: [],
    particles: [],
    regions: REGIONS.map((region) => ({ ...region, reached: false, pulse: 0 })),
    keys: {
      left: false,
      right: false,
    },
    view: {
      width: 960,
      height: 620,
      cx: 480,
      cy: 310,
      globeR: 155,
      orbitR: 250,
    },
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, rect.width);
    const height = Math.max(300, rect.height);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const globeR = Math.min(width, height) * (width < 620 ? 0.24 : 0.27);
    state.view = {
      width,
      height,
      cx: width * 0.5,
      cy: height * (width < 620 ? 0.48 : 0.52),
      globeR,
      orbitR: globeR * 1.66,
    };
  }

  function resetGame() {
    state.phase = "playing";
    state.score = 0;
    state.wordIndex = 0;
    state.playerAngle = -Math.PI / 2;
    state.spin = 0;
    state.elapsed = 0;
    state.lastShotAt = -1;
    state.projectiles = [];
    state.particles = [];
    state.regions = REGIONS.map((region) => ({ ...region, reached: false, pulse: 0 }));
    versePanel.textContent = "Send Gospel words to every glowing region around the world.";
    overlay.hidden = true;
    updateHud();
  }

  function updateHud() {
    const reached = state.regions.filter((region) => region.reached).length;
    scoreEl.textContent = state.score.toString();
    progressEl.textContent = `${reached} / ${state.regions.length}`;
    currentWordEl.textContent = WORDS[state.wordIndex % WORDS.length];
  }

  function fireWord() {
    if (state.phase === "ready" || state.phase === "complete") {
      resetGame();
      return;
    }

    if (state.phase !== "playing") {
      return;
    }

    if (state.elapsed - state.lastShotAt < 0.32) {
      return;
    }

    const word = WORDS[state.wordIndex % WORDS.length];
    state.projectiles.push({
      angle: normalizeAngle(state.playerAngle),
      distance: state.view.orbitR - 18,
      word,
      life: 0,
      hue: state.wordIndex % WORDS.length,
    });

    state.wordIndex += 1;
    state.lastShotAt = state.elapsed;
    updateHud();
  }

  function update(dt) {
    state.elapsed += dt;
    state.spin = (state.spin + dt * 0.28) % TAU;

    if (state.phase !== "playing") {
      updateParticles(dt);
      return;
    }

    const turnSpeed = 2.9;
    if (state.keys.left) {
      state.playerAngle -= turnSpeed * dt;
    }
    if (state.keys.right) {
      state.playerAngle += turnSpeed * dt;
    }
    state.playerAngle = normalizeAngle(state.playerAngle);

    for (const region of state.regions) {
      region.pulse += dt;
    }

    for (const projectile of state.projectiles) {
      projectile.distance -= state.view.globeR * 1.5 * dt;
      projectile.life += dt;
      checkRegionCollision(projectile);
    }

    state.projectiles = state.projectiles.filter(
      (projectile) => !projectile.remove && projectile.distance > state.view.globeR * 0.12,
    );

    updateParticles(dt);

    if (state.regions.every((region) => region.reached)) {
      completeGame();
    }
  }

  function checkRegionCollision(projectile) {
    const projectilePoint = polarPoint(projectile.angle, projectile.distance);

    for (const region of state.regions) {
      if (region.reached) {
        continue;
      }

      const regionPoint = regionPointFor(region);
      const hitDistance = distance(projectilePoint, regionPoint);
      if (hitDistance < Math.max(24, state.view.globeR * 0.12)) {
        region.reached = true;
        projectile.remove = true;
        state.score += 100 + projectile.word.length * 8;
        versePanel.textContent = `${region.name}: ${region.verse}`;
        burst(regionPoint.x, regionPoint.y, projectile.word);
        updateHud();
        break;
      }
    }
  }

  function completeGame() {
    state.phase = "complete";
    state.score += 500;
    updateHud();
    overlayScripture.textContent = "The Gospel words have reached the whole world!";
    overlayReference.textContent = "Mission complete";
    startButton.textContent = "Play again";
    overlay.hidden = false;
  }

  function updateParticles(dt) {
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 12 * dt;
      particle.life -= dt;
      particle.size *= 1 - dt * 0.7;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0 && particle.size > 0.5);
  }

  function burst(x, y, word) {
    for (let i = 0; i < 34; i += 1) {
      const angle = (i / 34) * TAU;
      const speed = 42 + (i % 6) * 13;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.78,
        life: 0.7 + (i % 5) * 0.08,
        size: 4 + (i % 4),
        color: i % 2 === 0 ? "#f7c948" : "#ffffff",
      });
    }

    state.particles.push({
      x,
      y: y - 8,
      vx: 0,
      vy: -42,
      life: 1.15,
      size: 22,
      color: "#ffffff",
      text: word,
    });
  }

  function draw() {
    const { width, height, cx, cy, globeR, orbitR } = state.view;
    ctx.clearRect(0, 0, width, height);
    drawSky(width, height);
    drawSunRays(cx, cy, globeR);
    drawOrbit(cx, cy, orbitR);
    drawGlobe(cx, cy, globeR);
    drawRegions();
    drawProjectiles();
    drawPlayer();
    drawParticles();
  }

  function drawSky(width, height) {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#d8f6ff");
    gradient.addColorStop(0.5, "#72c7e7");
    gradient.addColorStop(1, "#164b7a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 70; i += 1) {
      const x = ((i * 137.5) % width) + Math.sin(state.elapsed + i) * 8;
      const y = ((i * 67.7) % height) * 0.72;
      const radius = 0.8 + (i % 3) * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fillStyle = i % 4 === 0 ? "#f7c948" : "#ffffff";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSunRays(cx, cy, globeR) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.elapsed * 0.05);
    for (let i = 0; i < 18; i += 1) {
      ctx.rotate(TAU / 18);
      const ray = ctx.createLinearGradient(globeR * 0.95, 0, globeR * 2.2, 0);
      ray.addColorStop(0, "rgba(247, 201, 72, 0.18)");
      ray.addColorStop(1, "rgba(247, 201, 72, 0)");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(globeR * 0.92, -8);
      ctx.lineTo(globeR * 2.16, -26);
      ctx.lineTo(globeR * 2.16, 26);
      ctx.lineTo(globeR * 0.92, 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOrbit(cx, cy, orbitR) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 13]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, orbitR, orbitR * 0.76, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlobe(cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();

    const ocean = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.46, r * 0.2, cx, cy, r);
    ocean.addColorStop(0, "#95e5ff");
    ocean.addColorStop(0.45, "#2f92c4");
    ocean.addColorStop(1, "#164b7a");
    ctx.fillStyle = ocean;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    drawLandMass(cx, cy, r, -2.45, 0.42, 0.36, 0.24, -0.4);
    drawLandMass(cx, cy, r, -1.55, 0.5, 0.25, 0.38, 0.3);
    drawLandMass(cx, cy, r, -0.06, 0.18, 0.5, 0.22, 0.05);
    drawLandMass(cx, cy, r, 0.48, 0.44, 0.44, 0.3, -0.2);
    drawLandMass(cx, cy, r, 1.05, 0.58, 0.18, 0.12, 0.2);
    drawLandMass(cx, cy, r, 2.35, 0.52, 0.36, 0.28, 0.38);

    drawGlobeGrid(cx, cy, r);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.lineWidth = Math.max(4, r * 0.035);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - r * 0.24, cy - r * 0.3, r * 0.92, 0, TAU);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = Math.max(12, r * 0.11);
    ctx.stroke();
    ctx.restore();
  }

  function drawLandMass(cx, cy, r, angle, distanceRatio, widthRatio, heightRatio, tilt) {
    const shiftedAngle = angle + Math.sin(state.spin * 0.7 + angle) * 0.09;
    const point = {
      x: cx + Math.cos(shiftedAngle) * r * distanceRatio,
      y: cy + Math.sin(shiftedAngle) * r * distanceRatio * 0.72,
    };
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(tilt);
    ctx.fillStyle = "#5f8b4c";
    ctx.strokeStyle = "rgba(255, 247, 223, 0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * widthRatio, r * heightRatio, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGlobeGrid(cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1.35;

    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + i * r * 0.22, r * Math.sqrt(1 - Math.abs(i) * 0.12), r * 0.12, 0, 0, TAU);
      ctx.stroke();
    }

    for (let i = 0; i < 7; i += 1) {
      const squeeze = Math.abs(Math.cos(state.spin + (i / 7) * TAU));
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * (0.12 + squeeze * 0.88), r, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRegions() {
    for (const region of state.regions) {
      const point = regionPointFor(region);
      const pulse = Math.sin(region.pulse * 5) * 0.5 + 0.5;
      const radius = region.reached ? 12 : 10 + pulse * 5;

      ctx.save();
      ctx.shadowColor = region.reached ? "#f7c948" : "#ffffff";
      ctx.shadowBlur = region.reached ? 22 : 16 + pulse * 12;
      ctx.fillStyle = region.reached ? "#f7c948" : "#ffffff";
      ctx.strokeStyle = region.reached ? "#c58a1f" : "#164b7a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.font = "800 12px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = region.reached ? "#0b2442" : "#164b7a";
      ctx.fillText(region.reached ? "OK" : "!", point.x, point.y + 0.5);
      ctx.restore();

      if (!region.reached) {
        ctx.save();
        ctx.globalAlpha = 0.55 + pulse * 0.25;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius + 8 + pulse * 7, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawProjectiles() {
    for (const projectile of state.projectiles) {
      const point = polarPoint(projectile.angle, projectile.distance);
      const palette = projectile.hue % 3 === 0 ? "#f7c948" : projectile.hue % 3 === 1 ? "#ffffff" : "#d8f6ff";

      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(projectile.angle + Math.PI / 2);
      ctx.shadowColor = palette;
      ctx.shadowBlur = 18;
      ctx.fillStyle = palette;
      ctx.strokeStyle = "#0b2442";
      ctx.lineWidth = 3;
      ctx.font = `900 ${Math.max(18, state.view.globeR * 0.12)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText(projectile.word, 0, 0);
      ctx.fillText(projectile.word, 0, 0);
      ctx.restore();
    }
  }

  function drawPlayer() {
    const { globeR, orbitR } = state.view;
    const point = polarPoint(state.playerAngle, orbitR);
    const scale = Math.max(0.82, Math.min(1.18, globeR / 170));

    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(state.playerAngle + Math.PI / 2);

    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = "#0b2442";
    ctx.beginPath();
    ctx.ellipse(0, 50 * scale, 34 * scale, 10 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.shadowColor = "#f7c948";
    ctx.shadowBlur = 18;
    ctx.strokeStyle = "#f7c948";
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.ellipse(0, -41 * scale, 23 * scale, 10 * scale, 0, 0, TAU);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#8b5b32";
    ctx.beginPath();
    ctx.arc(0, -23 * scale, 16 * scale, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "#5a3821";
    ctx.beginPath();
    ctx.arc(-11 * scale, -27 * scale, 8 * scale, Math.PI * 0.5, Math.PI * 1.6);
    ctx.arc(11 * scale, -27 * scale, 8 * scale, Math.PI * 1.4, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f8f0cf";
    ctx.beginPath();
    ctx.moveTo(-28 * scale, 38 * scale);
    ctx.quadraticCurveTo(-12 * scale, -10 * scale, 0, -7 * scale);
    ctx.quadraticCurveTo(14 * scale, -10 * scale, 28 * scale, 38 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#a33232";
    ctx.lineWidth = 7 * scale;
    ctx.beginPath();
    ctx.moveTo(-5 * scale, -5 * scale);
    ctx.quadraticCurveTo(9 * scale, 13 * scale, 18 * scale, 39 * scale);
    ctx.stroke();

    ctx.strokeStyle = "#f8f0cf";
    ctx.lineWidth = 8 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-17 * scale, 1 * scale);
    ctx.lineTo(-38 * scale, 18 * scale);
    ctx.moveTo(17 * scale, 1 * scale);
    ctx.lineTo(38 * scale, 18 * scale);
    ctx.stroke();

    ctx.fillStyle = "#0b2442";
    ctx.font = `900 ${12 * scale}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Jesus", 0, 58 * scale);
    ctx.restore();
  }

  function drawParticles() {
    for (const particle of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
      ctx.fillStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 14;
      if (particle.text) {
        ctx.font = `900 ${particle.size}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.strokeStyle = "#164b7a";
        ctx.lineWidth = 4;
        ctx.strokeText(particle.text, particle.x, particle.y);
        ctx.fillText(particle.text, particle.x, particle.y);
      } else {
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function polarPoint(angle, distanceFromCenter) {
    const { cx, cy } = state.view;
    return {
      x: cx + Math.cos(angle) * distanceFromCenter,
      y: cy + Math.sin(angle) * distanceFromCenter * 0.76,
    };
  }

  function regionPointFor(region) {
    const angle = normalizeAngle(region.angle + state.spin * 0.22);
    return polarPoint(angle, state.view.globeR * region.radius);
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function normalizeAngle(angle) {
    return ((angle % TAU) + TAU) % TAU;
  }

  function angleFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - state.view.cx;
    const y = (event.clientY - rect.top - state.view.cy) / 0.76;
    return normalizeAngle(Math.atan2(y, x));
  }

  function setButtonDirection(direction, active) {
    if (direction === "left") {
      state.keys.left = active;
    } else {
      state.keys.right = active;
    }
  }

  window.addEventListener("resize", resizeCanvas);

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") {
      state.keys.left = true;
    }
    if (key === "arrowright" || key === "d") {
      state.keys.right = true;
    }
    if (key === " " || key === "enter") {
      event.preventDefault();
      fireWord();
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") {
      state.keys.left = false;
    }
    if (key === "arrowright" || key === "d") {
      state.keys.right = false;
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (state.phase === "playing") {
      state.playerAngle = angleFromEvent(event);
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    state.playerAngle = angleFromEvent(event);
    fireWord();
  });

  canvas.addEventListener("pointerup", (event) => {
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  });

  startButton.addEventListener("click", resetGame);
  wordButton.addEventListener("click", fireWord);

  for (const [button, direction] of [
    [leftButton, "left"],
    [rightButton, "right"],
  ]) {
    button.addEventListener("pointerdown", () => setButtonDirection(direction, true));
    button.addEventListener("pointerup", () => setButtonDirection(direction, false));
    button.addEventListener("pointerleave", () => setButtonDirection(direction, false));
    button.addEventListener("pointercancel", () => setButtonDirection(direction, false));
  }

  function frame(now) {
    const previous = frame.previousTime ?? now;
    const dt = Math.min(0.033, (now - previous) / 1000);
    frame.previousTime = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  resizeCanvas();
  updateHud();
  requestAnimationFrame(frame);
})();
