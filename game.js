(function () {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayMessage = document.getElementById('overlayMessage');
  const restartButton = document.getElementById('restartButton');
  const statusText = document.getElementById('statusText');
  const objectiveText = document.getElementById('objectiveText');
  const mainMenu = document.getElementById('mainMenu');
  const screenPanel = document.getElementById('screenPanel');
  const panelEyebrow = document.getElementById('panelEyebrow');
  const panelTitle = document.getElementById('panelTitle');
  const panelContent = document.getElementById('panelContent');
  const backButton = document.getElementById('backButton');
  const keys = new Set();
  const world = { width: 1600, height: 900, walls: [], exit: { x: 1450, y: 370, width: 46, height: 112 } };
  const player = { x: 180, y: 690, width: 30, height: 42, radius: 15, speed: 235, runSpeed: 350, runningEnabled: true, direction: 'down', animationState: 'idle', animationFrame: 0, animationTimer: 0, collision: { width: 18, height: 12, offsetY: 13 } };
  let lastTime = 0, paused = false, completed = false, elapsed = 0;

  function initialize() {
    world.walls = [
      { x: 0, y: 0, width: 1600, height: 55 }, { x: 0, y: 845, width: 1600, height: 55 },
      { x: 0, y: 0, width: 55, height: 900 }, { x: 1545, y: 0, width: 55, height: 900 },
      { x: 290, y: 55, width: 34, height: 455 }, { x: 290, y: 625, width: 34, height: 220 },
      { x: 580, y: 55, width: 34, height: 250 }, { x: 580, y: 420, width: 34, height: 425 },
      { x: 885, y: 55, width: 34, height: 450 }, { x: 885, y: 620, width: 34, height: 225 },
      { x: 1190, y: 55, width: 34, height: 235 }, { x: 1190, y: 405, width: 34, height: 440 },
      { x: 324, y: 510, width: 170, height: 34 }, { x: 680, y: 300, width: 180, height: 34 },
      { x: 980, y: 505, width: 210, height: 34 }, { x: 1224, y: 285, width: 170, height: 34 }
    ];
    resizeCanvas(); window.addEventListener('resize', resizeCanvas); window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', clearInput); restartButton.addEventListener('click', resetGame); document.querySelectorAll('[data-screen]').forEach(button => button.addEventListener('click', () => openScreen(button.dataset.screen))); backButton.addEventListener('click', returnToMenu); requestAnimationFrame(gameLoop);
  }
  function openScreen(screen) { if (screen === 'play') { mainMenu.hidden = true; screenPanel.hidden = true; paused = false; return; } const screens = { tutorial: ['FIELD GUIDE', 'Tutorial', '<p class="panel-copy">The basement is a maze. Find the red service door before the dark finds you.</p><ol class="panel-list"><li>Move with <strong>WASD</strong> or the arrow keys.</li><li>Walls block your path. Use the corridors.</li><li>Press <strong>ESC</strong> to pause at any time.</li><li>Reach the marked service door to escape.</li></ol>'], levels: ['ARCHIVE / 01', 'Level Selection', '<div class="level-grid"><div class="level-card">01<br><small>THE BASEMENT</small></div><div class="level-card locked">02<br><small>LOCKED</small></div><div class="level-card locked">03<br><small>LOCKED</small></div></div>'], rules: ['NOTICE / READ CAREFULLY', 'Rules & Regulations', '<ul class="panel-list"><li>Remain calm when the lights fail.</li><li>Do not leave the marked boundaries.</li><li>Every sound is a warning.</li><li>There is only one way out.</li></ul>'], settings: ['SYSTEM CONFIGURATION', 'Settings', '<label class="control-row">Screen shake <input type="checkbox" checked></label><label class="control-row">Ambient flicker <input type="checkbox" checked></label><label class="control-row">Master volume <input type="range" min="0" max="100" value="70"></label>'], credits: ['ARCHIVE PERSONNEL', 'Credits', '<p class="panel-copy">G0231: BASEMENT ESCAPE</p><p class="panel-copy">A browser-based horror experience.<br>Design, code &amp; direction — G0231 ARCHIVE</p>'] }; const data=screens[screen]; panelEyebrow.textContent=data[0]; panelTitle.textContent=data[1]; panelContent.innerHTML=data[2]; mainMenu.hidden=true; screenPanel.hidden=false; }
  function returnToMenu() { screenPanel.hidden = true; mainMenu.hidden = false; }
  function resizeCanvas() { const ratio = window.devicePixelRatio || 1; const rect = canvas.getBoundingClientRect(); canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio); ctx.setTransform(canvas.width / world.width, 0, 0, canvas.height / world.height, 0, 0); }
  function onKeyDown(event) { const controlKeys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d','W','A','S','D','Shift','Escape']; if (!controlKeys.includes(event.key)) return; event.preventDefault(); if (event.repeat) return; const key = event.key.toLowerCase(); keys.add(key); if (event.key === 'Escape' && !completed) togglePause(); }
  function onKeyUp(event) { keys.delete(event.key.toLowerCase()); }
  function clearInput() { keys.clear(); }
  function togglePause() { paused = !paused; overlay.hidden = !paused; overlayTitle.textContent = 'PAUSED'; overlayMessage.textContent = 'Press Escape to continue.'; statusText.textContent = paused ? 'SIGNAL SUSPENDED' : 'SIGNAL ACTIVE'; }
  function resetGame() { player.x = 180; player.y = 690; player.direction = 'down'; player.animationState = 'idle'; player.animationFrame = 0; elapsed = 0; paused = false; completed = false; overlay.hidden = true; statusText.textContent = 'SIGNAL ACTIVE'; objectiveText.textContent = 'Reach the service door'; }
  function collides(x, y) { const box = player.collision; const left = x - box.width / 2, right = x + box.width / 2, top = y + box.offsetY - box.height / 2, bottom = y + box.offsetY + box.height / 2; return world.walls.some(w => right > w.x && left < w.x + w.width && bottom > w.y && top < w.y + w.height); }
  function update(delta) { if (paused || completed) return; elapsed += delta; let dx = 0, dy = 0; if (keys.has('a') || keys.has('arrowleft')) dx--; if (keys.has('d') || keys.has('arrowright')) dx++; if (keys.has('w') || keys.has('arrowup')) dy--; if (keys.has('s') || keys.has('arrowdown')) dy++; const moving = dx !== 0 || dy !== 0; if (moving) { if (Math.abs(dx) > Math.abs(dy)) player.direction = dx < 0 ? 'left' : 'right'; else player.direction = dy < 0 ? 'up' : 'down'; } const running = moving && player.runningEnabled && keys.has('shift'); const length = Math.hypot(dx, dy) || 1; const speed = running ? player.runSpeed : player.speed; const moveX = dx / length * speed * delta, moveY = dy / length * speed * delta; if (!collides(player.x + moveX, player.y)) player.x += moveX; if (!collides(player.x, player.y + moveY)) player.y += moveY; player.animationState = moving ? (running ? 'running' : 'walking') : 'idle'; player.animationTimer += delta * (running ? 13 : moving ? 9 : 3); if (player.animationTimer >= 1) { player.animationFrame = (player.animationFrame + 1) % 4; player.animationTimer = 0; } if (player.x + player.radius > world.exit.x && player.x - player.radius < world.exit.x + world.exit.width && player.y > world.exit.y && player.y < world.exit.y + world.exit.height) finishGame(); }
  function finishGame() { completed = true; overlay.hidden = false; overlayTitle.textContent = 'CASE CLOSED'; overlayMessage.textContent = 'You found the service door. The signal ends here.'; statusText.textContent = 'EXIT LOCATED'; objectiveText.textContent = 'Basement escaped'; }
  function render() { ctx.clearRect(0, 0, world.width, world.height); drawBasement(); drawExit(); drawPlayer(); drawVignette(); }
  function drawBasement() { ctx.fillStyle = '#15191a'; ctx.fillRect(0,0,world.width,world.height); ctx.strokeStyle = '#1e2526'; ctx.lineWidth = 2; for (let x=80; x<world.width; x+=80) { ctx.beginPath(); ctx.moveTo(x,55); ctx.lineTo(x,845); ctx.stroke(); } for (let y=95; y<845; y+=70) { ctx.beginPath(); ctx.moveTo(55,y); ctx.lineTo(1545,y); ctx.stroke(); } world.walls.forEach(w => { ctx.fillStyle = '#252a2b'; ctx.fillRect(w.x,w.y,w.width,w.height); ctx.fillStyle = '#343a39'; ctx.fillRect(w.x,w.y,w.width,4); }); ctx.fillStyle = '#6a5a3e'; [[160,170],[440,720],[760,170],[1050,720],[1360,180]].forEach(([x,y]) => { ctx.fillRect(x,y,28,18); ctx.fillStyle='#a18a5e'; ctx.fillRect(x+5,y+4,18,4); ctx.fillStyle='#6a5a3e'; }); }
  function drawExit() { const e=world.exit; ctx.fillStyle='#35181a'; ctx.fillRect(e.x,e.y,e.width,e.height); ctx.strokeStyle='#b84b45'; ctx.strokeRect(e.x,e.y,e.width,e.height); ctx.fillStyle='#d8c9a6'; ctx.fillRect(e.x+8,e.y+10,30,5); ctx.fillRect(e.x+8,e.y+97,30,5); }
  function drawPlayer() { const bob = player.animationState === 'idle' ? Math.sin(elapsed * 2.5) * 1.2 : Math.sin(player.animationFrame * Math.PI / 2) * (player.animationState === 'running' ? 3 : 1.8); const step = player.animationState === 'idle' ? 0 : (player.animationFrame % 2 ? 1 : -1); ctx.save(); ctx.translate(player.x, player.y); ctx.fillStyle='rgba(0,0,0,.62)'; ctx.beginPath(); ctx.ellipse(0, 18, 18 + (player.animationState === 'running' ? 3 : 0), 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle='rgba(221,208,166,.08)'; ctx.beginPath(); ctx.arc(0,0,120+Math.sin(elapsed*4)*4,0,Math.PI*2); ctx.fill(); ctx.translate(0, bob); const facing = player.direction === 'left' ? -1 : 1; ctx.scale(facing, 1); ctx.fillStyle='#191d1e'; ctx.beginPath(); ctx.ellipse(0, 4, 12, 16, 0, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#bdb69c'; ctx.beginPath(); ctx.arc(0, -12, 10.5, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#262729'; ctx.beginPath(); ctx.arc(0, -16, 11, Math.PI, Math.PI*2); ctx.fill(); ctx.fillStyle='#d7c59e'; ctx.fillRect(-14 + step, 1, 5, 15); ctx.fillRect(9 - step, 1, 5, 15); ctx.fillRect(-9 + step, 17, 7, 4); ctx.fillRect(2 - step, 17, 7, 4); ctx.fillStyle='#1a1d1d'; ctx.fillRect(5, -13, 3, 3); ctx.restore(); }
  function drawVignette() { const gradient=ctx.createRadialGradient(player.x,player.y,90,player.x,player.y,650); gradient.addColorStop(0,'rgba(0,0,0,0)'); gradient.addColorStop(1,'rgba(0,0,0,.78)'); ctx.fillStyle=gradient; ctx.fillRect(0,0,world.width,world.height); }
  function gameLoop(timestamp) { const delta = Math.min((timestamp-lastTime)/1000 || 0, .05); lastTime=timestamp; update(delta); render(); requestAnimationFrame(gameLoop); }
  initialize();
}());
