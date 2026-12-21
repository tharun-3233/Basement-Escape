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
  const player = { x: 180, y: 690, radius: 15, speed: 235 };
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
    resizeCanvas(); window.addEventListener('resize', resizeCanvas); window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); restartButton.addEventListener('click', resetGame); document.querySelectorAll('[data-screen]').forEach(button => button.addEventListener('click', () => openScreen(button.dataset.screen))); backButton.addEventListener('click', returnToMenu); requestAnimationFrame(gameLoop);
  }
  function openScreen(screen) { if (screen === 'play') { mainMenu.hidden = true; screenPanel.hidden = true; paused = false; return; } const screens = { tutorial: ['FIELD GUIDE', 'Tutorial', '<p class="panel-copy">The basement is a maze. Find the red service door before the dark finds you.</p><ol class="panel-list"><li>Move with <strong>WASD</strong> or the arrow keys.</li><li>Walls block your path. Use the corridors.</li><li>Press <strong>ESC</strong> to pause at any time.</li><li>Reach the marked service door to escape.</li></ol>'], levels: ['ARCHIVE / 01', 'Level Selection', '<div class="level-grid"><div class="level-card">01<br><small>THE BASEMENT</small></div><div class="level-card locked">02<br><small>LOCKED</small></div><div class="level-card locked">03<br><small>LOCKED</small></div></div>'], rules: ['NOTICE / READ CAREFULLY', 'Rules & Regulations', '<ul class="panel-list"><li>Remain calm when the lights fail.</li><li>Do not leave the marked boundaries.</li><li>Every sound is a warning.</li><li>There is only one way out.</li></ul>'], settings: ['SYSTEM CONFIGURATION', 'Settings', '<label class="control-row">Screen shake <input type="checkbox" checked></label><label class="control-row">Ambient flicker <input type="checkbox" checked></label><label class="control-row">Master volume <input type="range" min="0" max="100" value="70"></label>'], credits: ['ARCHIVE PERSONNEL', 'Credits', '<p class="panel-copy">G0231: BASEMENT ESCAPE</p><p class="panel-copy">A browser-based horror experience.<br>Design, code &amp; direction — G0231 ARCHIVE</p>'] }; const data=screens[screen]; panelEyebrow.textContent=data[0]; panelTitle.textContent=data[1]; panelContent.innerHTML=data[2]; mainMenu.hidden=true; screenPanel.hidden=false; }
  function returnToMenu() { screenPanel.hidden = true; mainMenu.hidden = false; }
  function resizeCanvas() { const ratio = window.devicePixelRatio || 1; const rect = canvas.getBoundingClientRect(); canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio); ctx.setTransform(canvas.width / world.width, 0, 0, canvas.height / world.height, 0, 0); }
  function onKeyDown(event) { if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d','W','A','S','D','Escape'].includes(event.key)) event.preventDefault(); keys.add(event.key.toLowerCase()); if (event.key === 'Escape' && !completed) togglePause(); }
  function onKeyUp(event) { keys.delete(event.key.toLowerCase()); }
  function togglePause() { paused = !paused; overlay.hidden = !paused; overlayTitle.textContent = 'PAUSED'; overlayMessage.textContent = 'Press Escape to continue.'; statusText.textContent = paused ? 'SIGNAL SUSPENDED' : 'SIGNAL ACTIVE'; }
  function resetGame() { player.x = 180; player.y = 690; elapsed = 0; paused = false; completed = false; overlay.hidden = true; statusText.textContent = 'SIGNAL ACTIVE'; objectiveText.textContent = 'Reach the service door'; }
  function collides(x, y) { return world.walls.some(w => x + player.radius > w.x && x - player.radius < w.x + w.width && y + player.radius > w.y && y - player.radius < w.y + w.height); }
  function update(delta) { if (paused || completed) return; elapsed += delta; let dx = 0, dy = 0; if (keys.has('a') || keys.has('arrowleft')) dx--; if (keys.has('d') || keys.has('arrowright')) dx++; if (keys.has('w') || keys.has('arrowup')) dy--; if (keys.has('s') || keys.has('arrowdown')) dy++; const length = Math.hypot(dx, dy) || 1; dx = dx / length * player.speed * delta; dy = dy / length * player.speed * delta; if (!collides(player.x + dx, player.y)) player.x += dx; if (!collides(player.x, player.y + dy)) player.y += dy; if (player.x + player.radius > world.exit.x && player.x - player.radius < world.exit.x + world.exit.width && player.y > world.exit.y && player.y < world.exit.y + world.exit.height) finishGame(); }
  function finishGame() { completed = true; overlay.hidden = false; overlayTitle.textContent = 'CASE CLOSED'; overlayMessage.textContent = 'You found the service door. The signal ends here.'; statusText.textContent = 'EXIT LOCATED'; objectiveText.textContent = 'Basement escaped'; }
  function render() { ctx.clearRect(0, 0, world.width, world.height); drawBasement(); drawExit(); drawPlayer(); drawVignette(); }
  function drawBasement() { ctx.fillStyle = '#15191a'; ctx.fillRect(0,0,world.width,world.height); ctx.strokeStyle = '#1e2526'; ctx.lineWidth = 2; for (let x=80; x<world.width; x+=80) { ctx.beginPath(); ctx.moveTo(x,55); ctx.lineTo(x,845); ctx.stroke(); } for (let y=95; y<845; y+=70) { ctx.beginPath(); ctx.moveTo(55,y); ctx.lineTo(1545,y); ctx.stroke(); } world.walls.forEach(w => { ctx.fillStyle = '#252a2b'; ctx.fillRect(w.x,w.y,w.width,w.height); ctx.fillStyle = '#343a39'; ctx.fillRect(w.x,w.y,w.width,4); }); ctx.fillStyle = '#6a5a3e'; [[160,170],[440,720],[760,170],[1050,720],[1360,180]].forEach(([x,y]) => { ctx.fillRect(x,y,28,18); ctx.fillStyle='#a18a5e'; ctx.fillRect(x+5,y+4,18,4); ctx.fillStyle='#6a5a3e'; }); }
  function drawExit() { const e=world.exit; ctx.fillStyle='#35181a'; ctx.fillRect(e.x,e.y,e.width,e.height); ctx.strokeStyle='#b84b45'; ctx.strokeRect(e.x,e.y,e.width,e.height); ctx.fillStyle='#d8c9a6'; ctx.fillRect(e.x+8,e.y+10,30,5); ctx.fillRect(e.x+8,e.y+97,30,5); }
  function drawPlayer() { ctx.save(); ctx.translate(player.x,player.y); ctx.fillStyle='rgba(221,208,166,.08)'; ctx.beginPath(); ctx.arc(0,0,120+Math.sin(elapsed*4)*4,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#d7c59e'; ctx.beginPath(); ctx.arc(0,0,player.radius,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#1a1d1d'; ctx.beginPath(); ctx.arc(4,-4,5,0,Math.PI*2); ctx.fill(); ctx.restore(); }
  function drawVignette() { const gradient=ctx.createRadialGradient(player.x,player.y,90,player.x,player.y,650); gradient.addColorStop(0,'rgba(0,0,0,0)'); gradient.addColorStop(1,'rgba(0,0,0,.78)'); ctx.fillStyle=gradient; ctx.fillRect(0,0,world.width,world.height); }
  function gameLoop(timestamp) { const delta = Math.min((timestamp-lastTime)/1000 || 0, .05); lastTime=timestamp; update(delta); render(); requestAnimationFrame(gameLoop); }
  initialize();
}());
