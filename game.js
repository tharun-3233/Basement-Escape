(function () {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayMessage = document.getElementById('overlayMessage');
  const restartButton = document.getElementById('restartButton');
  const resumeButton = document.getElementById('resumeButton');
  const nextLevelButton = document.getElementById('nextLevelButton');
  const menuButton = document.getElementById('menuButton');
  const statusText = document.getElementById('statusText');
  const objectiveText = document.getElementById('objectiveText');
  const keysHud = document.getElementById('keysHud');
  const timerHud = document.getElementById('timerHud');
  const scoreHud = document.getElementById('scoreHud');
  const levelHud = document.getElementById('levelHud');
  const alertHud = document.getElementById('alertHud');
  const hudSoundBtn = document.getElementById('hudSoundBtn');
  const hudPauseBtn = document.getElementById('hudPauseBtn');
  const hudRestartBtn = document.getElementById('hudRestartBtn');
  const assistantToggle = document.getElementById('assistantToggle');
  const assistantPanel = document.getElementById('assistantPanel');
  const assistantClose = document.getElementById('assistantClose');
  const assistantMessages = document.getElementById('assistantMessages');
  const assistantForm = document.getElementById('assistantForm');
  const assistantInput = document.getElementById('assistantInput');
  const mainMenu = document.getElementById('mainMenu');
  const screenPanel = document.getElementById('screenPanel');
  const panelEyebrow = document.getElementById('panelEyebrow');
  const panelTitle = document.getElementById('panelTitle');
  const panelContent = document.getElementById('panelContent');
  const backButton = document.getElementById('backButton');
  const keys = new Set();
  const world = {
    width: 1600,
    height: 900,
    walls: [],
    objects: [],
    hidingSpots: [],
    decorations: [],
    keys: [],
    keyAnimations: [],
    blockers: [],
    exit: { x: 1490, y: 394, width: 46, height: 112, locked: true, open: false }
  };
  const player = {
    x: 180,
    y: 690,
    width: 30,
    height: 42,
    radius: 15,
    speed: 235,
    runSpeed: 350,
    runningEnabled: true,
    direction: 'down',
    animationState: 'idle',
    animationFrame: 0,
    animationTimer: 0,
    hiding: false,
    collision: { width: 18, height: 12, offsetY: 13 }
  };
  let lastTime = 0, paused = true, completed = false, elapsed = 0, doorMessage = '', doorMessageTimer = 0, currentLevel = 1, score = 0, timeLimit = 0, remainingTime = 0, screenState = 'MAIN_MENU';
  let audioCtx = null, masterGain = null, ambienceStarted = false, masterVolume = 0.7, muted = false;
  const creature = {
    x: 780,
    y: 410,
    speed: 115,
    chaseSpeed: 155,
    detectionRange: 175,
    direction: 'left',
    animationState: 'patrol',
    animationFrame: 0,
    animationTimer: 0,
    stepSoundTimer: 0,
    alertCooldown: 0,
    pauseTimer: 0,
    stuckTimer: 0,
    lastX: 780,
    lastY: 410,
    waypointIndex: 0,
    patrolDir: 1,
    detected: false,
    waypoints: [
      { x: 780, y: 410 },
      { x: 470, y: 410 },
      { x: 470, y: 660 },
      { x: 780, y: 660 },
      { x: 1080, y: 460 },
      { x: 1080, y: 260 },
      { x: 780, y: 310 }
    ],
    collision: { width: 22, height: 14, offsetY: 14 }
  };

  function initialize() {
    loadLevel(1);

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInput);
    restartButton.addEventListener('click', resetGame);
    resumeButton.addEventListener('click', () => { if (paused && !completed) togglePause(); });
    nextLevelButton.addEventListener('click', () => { currentLevel = Math.min(3, currentLevel + 1); resetGame(); });
    menuButton.addEventListener('click', returnToMenu);
    hudSoundBtn.addEventListener('click', () => { ensureAudio(); toggleMute(); });
    hudPauseBtn.addEventListener('click', () => { if (!completed && screenState.startsWith('LEVEL_')) togglePause(); });
    hudRestartBtn.addEventListener('click', resetGame);
    initAssistant();
    setScreenState('MAIN_MENU');
    document.querySelectorAll('[data-screen]').forEach(button => button.addEventListener('click', () => openScreen(button.dataset.screen)));
    backButton.addEventListener('click', returnToMenu);
    requestAnimationFrame(gameLoop);
  }
  function loadLevel(levelNum) {
    currentLevel = levelNum;
    const outerWalls = [
      { x: 0, y: 0, width: 1600, height: 55 },
      { x: 0, y: 845, width: 1600, height: 55 },
      { x: 0, y: 0, width: 55, height: 900 },
      { x: 1545, y: 0, width: 55, height: 900 }
    ];

    if (levelNum === 3) {
      world.walls = [
        ...outerWalls,
        // Sub-Basement chamber walls & tight corridors
        { x: 240, y: 55, width: 32, height: 290 },
        { x: 240, y: 445, width: 32, height: 290 },
        { x: 55, y: 270, width: 110, height: 30 },
        { x: 125, y: 610, width: 115, height: 30 },

        { x: 470, y: 140, width: 32, height: 250 },
        { x: 470, y: 490, width: 32, height: 355 },
        { x: 272, y: 185, width: 115, height: 30 },
        { x: 355, y: 490, width: 115, height: 30 },

        { x: 740, y: 55, width: 32, height: 270 },
        { x: 740, y: 425, width: 32, height: 280 },
        { x: 502, y: 310, width: 150, height: 30 },
        { x: 585, y: 635, width: 155, height: 30 },

        { x: 1020, y: 150, width: 32, height: 310 },
        { x: 1020, y: 560, width: 32, height: 285 },
        { x: 772, y: 195, width: 160, height: 30 },
        { x: 865, y: 470, width: 155, height: 30 },

        { x: 1280, y: 55, width: 32, height: 310 },
        { x: 1280, y: 465, width: 32, height: 260 },
        { x: 1052, y: 300, width: 140, height: 30 },
        { x: 1312, y: 220, width: 150, height: 30 },
        { x: 1380, y: 610, width: 165, height: 30 }
      ];

      world.objects = [
        { type: 'boiler', x: 75, y: 75, width: 95, height: 70 },
        { type: 'crate', x: 75, y: 760, width: 50, height: 50 },
        { type: 'shelf', x: 305, y: 75, width: 140, height: 38 },
        { type: 'crate', x: 310, y: 690, width: 52, height: 52 },
        { type: 'workbench', x: 540, y: 75, width: 165, height: 44 },
        { type: 'table', x: 560, y: 420, width: 120, height: 58 },
        { type: 'crate', x: 810, y: 75, width: 50, height: 50 },
        { type: 'shelf', x: 795, y: 775, width: 185, height: 40 },
        { type: 'table', x: 1095, y: 125, width: 120, height: 56 },
        { type: 'crate', x: 1125, y: 660, width: 54, height: 54 },
        { type: 'shelf', x: 1340, y: 75, width: 180, height: 40 },
        { type: 'crate', x: 1440, y: 340, width: 54, height: 54 }
      ];

      world.hidingSpots = [
        { type: 'locker', x: 185, y: 480, width: 46, height: 64 },
        { type: 'wardrobe', x: 410, y: 245, width: 50, height: 68 },
        { type: 'locker', x: 410, y: 750, width: 46, height: 64 },
        { type: 'wardrobe', x: 680, y: 515, width: 50, height: 68 },
        { type: 'locker', x: 960, y: 250, width: 48, height: 64 },
        { type: 'wardrobe', x: 1215, y: 400, width: 50, height: 68 },
        { type: 'locker', x: 1480, y: 480, width: 48, height: 64 },
        { type: 'wardrobe', x: 820, y: 530, width: 50, height: 68 }
      ];

      world.decorations = [
        { type: 'grate', x: 165, y: 660, width: 44, height: 44 },
        { type: 'puddle', x: 350, y: 345, width: 78, height: 46 },
        { type: 'grate', x: 610, y: 205, width: 44, height: 44 },
        { type: 'puddle', x: 870, y: 345, width: 84, height: 48 },
        { type: 'grate', x: 1140, y: 460, width: 44, height: 44 },
        { type: 'mat', x: 1425, y: 705, width: 58, height: 64 },
        { type: 'pipe', x: 60, y: 62, width: 170, height: 10 },
        { type: 'pipe', x: 780, y: 62, width: 220, height: 10 }
      ];

      world.exit = { x: 1490, y: 680, width: 46, height: 112, locked: true, open: false };
      world.blockers = [
        { x: 350, y: 290, width: 44, height: 44, startX: 350, startY: 260, endX: 350, endY: 380, speed: 95, progress: 0, dir: 1 },
        { x: 580, y: 530, width: 48, height: 44, startX: 540, startY: 530, endX: 670, endY: 530, speed: 105, progress: 0.5, dir: 1 },
        { x: 820, y: 320, width: 44, height: 44, startX: 820, startY: 270, endX: 820, endY: 395, speed: 100, progress: 0.2, dir: 1 },
        { x: 1330, y: 280, width: 44, height: 48, startX: 1330, startY: 265, endX: 1330, endY: 420, speed: 110, progress: 0, dir: 1 }
      ];
      player.x = 140; player.y = 700;
      creature.x = 640; creature.y = 350;
      creature.speed = 175; creature.chaseSpeed = 225; creature.detectionRange = 245;
      creature.waypoints = [
        { x: 640, y: 350 },
        { x: 350, y: 350 },
        { x: 350, y: 600 },
        { x: 640, y: 600 },
        { x: 920, y: 360 },
        { x: 1160, y: 360 },
        { x: 1160, y: 600 },
        { x: 920, y: 600 },
        { x: 1350, y: 450 },
        { x: 1160, y: 240 }
      ];
    } else if (levelNum === 2) {
      world.walls = [
        ...outerWalls,
        // Dense Level 2 maze corridors
        { x: 250, y: 55, width: 32, height: 270 },
        { x: 250, y: 425, width: 32, height: 280 },
        { x: 55, y: 310, width: 115, height: 30 },
        { x: 135, y: 580, width: 115, height: 30 },

        { x: 480, y: 150, width: 32, height: 320 },
        { x: 480, y: 570, width: 32, height: 275 },
        { x: 282, y: 210, width: 110, height: 30 },
        { x: 360, y: 440, width: 120, height: 30 },

        { x: 740, y: 55, width: 32, height: 240 },
        { x: 740, y: 395, width: 32, height: 300 },
        { x: 512, y: 295, width: 140, height: 30 },
        { x: 590, y: 665, width: 150, height: 30 },

        { x: 1010, y: 140, width: 32, height: 340 },
        { x: 1010, y: 580, width: 32, height: 265 },
        { x: 772, y: 210, width: 145, height: 30 },
        { x: 860, y: 470, width: 150, height: 30 },

        // Challenging winding exit route on the far east
        { x: 1270, y: 55, width: 32, height: 320 },
        { x: 1270, y: 475, width: 32, height: 370 },
        { x: 1042, y: 310, width: 140, height: 30 },
        { x: 1302, y: 220, width: 150, height: 30 },
        { x: 1380, y: 560, width: 165, height: 30 }
      ];

      world.objects = [
        { type: 'boiler', x: 75, y: 75, width: 95, height: 70 },
        { type: 'crate', x: 75, y: 760, width: 50, height: 50 },
        { type: 'crate', x: 130, y: 768, width: 42, height: 42 },
        { type: 'shelf', x: 315, y: 75, width: 140, height: 38 },
        { type: 'crate', x: 315, y: 680, width: 52, height: 52 },
        { type: 'workbench', x: 545, y: 75, width: 165, height: 44 },
        { type: 'table', x: 565, y: 425, width: 120, height: 58 },
        { type: 'crate', x: 810, y: 75, width: 50, height: 50 },
        { type: 'crate', x: 865, y: 80, width: 44, height: 44 },
        { type: 'shelf', x: 795, y: 775, width: 185, height: 40 },
        { type: 'table', x: 1090, y: 125, width: 120, height: 56 },
        { type: 'crate', x: 1120, y: 660, width: 54, height: 54 },
        { type: 'shelf', x: 1330, y: 775, width: 180, height: 40 },
        { type: 'crate', x: 1440, y: 310, width: 54, height: 54 }
      ];

      world.hidingSpots = [
        { type: 'locker', x: 195, y: 480, width: 46, height: 64 },
        { type: 'wardrobe', x: 420, y: 260, width: 50, height: 68 },
        { type: 'locker', x: 420, y: 750, width: 46, height: 64 },
        { type: 'wardrobe', x: 680, y: 520, width: 50, height: 68 },
        { type: 'locker', x: 950, y: 250, width: 48, height: 64 },
        { type: 'wardrobe', x: 1210, y: 400, width: 50, height: 68 },
        { type: 'locker', x: 1480, y: 620, width: 48, height: 64 }
      ];

      world.decorations = [
        { type: 'grate', x: 170, y: 660, width: 44, height: 44 },
        { type: 'puddle', x: 350, y: 345, width: 78, height: 46 },
        { type: 'grate', x: 610, y: 205, width: 44, height: 44 },
        { type: 'puddle', x: 870, y: 345, width: 84, height: 48 },
        { type: 'grate', x: 1140, y: 460, width: 44, height: 44 },
        { type: 'mat', x: 1425, y: 110, width: 58, height: 64 },
        { type: 'pipe', x: 60, y: 62, width: 180, height: 10 },
        { type: 'pipe', x: 780, y: 62, width: 220, height: 10 }
      ];

      world.exit = { x: 1490, y: 86, width: 46, height: 112, locked: true, open: false };
      world.blockers = [
        { x: 360, y: 300, width: 44, height: 44, startX: 360, startY: 280, endX: 360, endY: 380, speed: 75, progress: 0, dir: 1 },
        { x: 790, y: 580, width: 48, height: 44, startX: 790, startY: 580, endX: 930, endY: 580, speed: 95, progress: 0.5, dir: 1 },
        { x: 1320, y: 270, width: 44, height: 48, startX: 1320, startY: 270, endX: 1320, endY: 400, speed: 85, progress: 0, dir: 1 }
      ];
      player.x = 140; player.y = 700;
      creature.x = 640; creature.y = 350;
      creature.speed = 155; creature.chaseSpeed = 205; creature.detectionRange = 220;
      creature.waypoints = [
        { x: 640, y: 350 },
        { x: 360, y: 350 },
        { x: 360, y: 600 },
        { x: 640, y: 600 },
        { x: 920, y: 360 },
        { x: 1150, y: 360 },
        { x: 1150, y: 600 },
        { x: 920, y: 600 },
        { x: 1340, y: 450 },
        { x: 1150, y: 260 }
      ];
    } else {
      world.walls = [
        ...outerWalls,
        { x: 310, y: 55, width: 34, height: 260 },
        { x: 310, y: 425, width: 34, height: 180 },
        { x: 310, y: 715, width: 34, height: 130 },
        { x: 55, y: 470, width: 155, height: 32 },
        { x: 600, y: 55, width: 34, height: 230 },
        { x: 600, y: 395, width: 34, height: 450 },
        { x: 634, y: 255, width: 150, height: 32 },
        { x: 420, y: 560, width: 180, height: 32 },
        { x: 920, y: 55, width: 34, height: 340 },
        { x: 920, y: 505, width: 34, height: 340 },
        { x: 954, y: 363, width: 170, height: 32 },
        { x: 1230, y: 55, width: 34, height: 250 },
        { x: 1230, y: 415, width: 34, height: 430 },
        { x: 1264, y: 273, width: 140, height: 32 },
        { x: 1264, y: 590, width: 150, height: 32 }
      ];

      world.objects = [
        { type: 'boiler', x: 75, y: 525, width: 95, height: 70 },
        { type: 'crate', x: 75, y: 760, width: 52, height: 52 },
        { type: 'crate', x: 133, y: 768, width: 44, height: 44 },
        { type: 'shelf', x: 75, y: 75, width: 180, height: 38 },
        { type: 'crate', x: 75, y: 135, width: 48, height: 48 },
        { type: 'crate', x: 75, y: 190, width: 48, height: 48 },
        { type: 'crate', x: 225, y: 350, width: 56, height: 56 },
        { type: 'table', x: 400, y: 130, width: 130, height: 58 },
        { type: 'crate', x: 365, y: 750, width: 50, height: 50 },
        { type: 'shelf', x: 430, y: 775, width: 145, height: 40 },
        { type: 'crate', x: 660, y: 690, width: 54, height: 54 },
        { type: 'crate', x: 720, y: 700, width: 46, height: 46 },
        { type: 'workbench', x: 675, y: 75, width: 195, height: 46 },
        { type: 'table', x: 745, y: 450, width: 120, height: 64 },
        { type: 'shelf', x: 980, y: 75, width: 205, height: 40 },
        { type: 'crate', x: 1015, y: 175, width: 52, height: 52 },
        { type: 'crate', x: 1075, y: 180, width: 44, height: 44 },
        { type: 'shelf', x: 980, y: 775, width: 210, height: 40 },
        { type: 'crate', x: 1135, y: 660, width: 54, height: 54 },
        { type: 'crate', x: 1310, y: 90, width: 54, height: 54 },
        { type: 'crate', x: 1370, y: 98, width: 44, height: 44 },
        { type: 'shelf', x: 1320, y: 775, width: 180, height: 40 }
      ];

      world.hidingSpots = [
        { type: 'locker', x: 248, y: 520, width: 46, height: 64 },
        { type: 'wardrobe', x: 535, y: 310, width: 50, height: 68 },
        { type: 'locker', x: 855, y: 190, width: 48, height: 64 },
        { type: 'wardrobe', x: 975, y: 530, width: 50, height: 68 },
        { type: 'locker', x: 1475, y: 650, width: 48, height: 64 }
      ];

      world.decorations = [
        { type: 'grate', x: 195, y: 615, width: 44, height: 44 },
        { type: 'puddle', x: 465, y: 425, width: 78, height: 46 },
        { type: 'grate', x: 760, y: 335, width: 44, height: 44 },
        { type: 'puddle', x: 1060, y: 435, width: 84, height: 48 },
        { type: 'mat', x: 1420, y: 418, width: 58, height: 64 },
        { type: 'pipe', x: 60, y: 62, width: 240, height: 10 },
        { type: 'pipe', x: 640, y: 62, width: 270, height: 10 },
        { type: 'pipe', x: 960, y: 62, width: 260, height: 10 }
      ];

      world.exit = { x: 1490, y: 394, width: 46, height: 112, locked: true, open: false };
      world.blockers = [];
      player.x = 180; player.y = 690;
      creature.x = 780; creature.y = 410;
      creature.speed = 115; creature.chaseSpeed = 155; creature.detectionRange = 175;
      creature.waypoints = [
        { x: 780, y: 410 },
        { x: 470, y: 410 },
        { x: 470, y: 660 },
        { x: 780, y: 660 },
        { x: 1080, y: 460 },
        { x: 1080, y: 260 },
        { x: 780, y: 310 }
      ];
    }

    if (levelNum === 3) {
      world.walls = [
        ...outerWalls,
        // Sub-Basement chamber walls & tight corridors
        { x: 240, y: 55, width: 32, height: 290 },
        { x: 240, y: 445, width: 32, height: 290 },
        { x: 55, y: 270, width: 110, height: 30 },
        { x: 125, y: 610, width: 115, height: 30 },

        { x: 470, y: 140, width: 32, height: 250 },
        { x: 470, y: 490, width: 32, height: 355 },
        { x: 272, y: 185, width: 115, height: 30 },
        { x: 355, y: 490, width: 115, height: 30 },

        { x: 740, y: 55, width: 32, height: 270 },
        { x: 740, y: 425, width: 32, height: 280 },
        { x: 502, y: 310, width: 150, height: 30 },
        { x: 585, y: 635, width: 155, height: 30 },

        { x: 1020, y: 150, width: 32, height: 310 },
        { x: 1020, y: 560, width: 32, height: 285 },
        { x: 772, y: 195, width: 160, height: 30 },
        { x: 865, y: 470, width: 155, height: 30 },

        { x: 1280, y: 55, width: 32, height: 310 },
        { x: 1280, y: 465, width: 32, height: 260 },
        { x: 1052, y: 300, width: 140, height: 30 },
        { x: 1312, y: 220, width: 150, height: 30 },
        { x: 1380, y: 610, width: 165, height: 30 }
      ];

      world.objects = [
        { type: 'boiler', x: 75, y: 75, width: 95, height: 70 },
        { type: 'crate', x: 75, y: 760, width: 50, height: 50 },
        { type: 'shelf', x: 305, y: 75, width: 140, height: 38 },
        { type: 'crate', x: 310, y: 690, width: 52, height: 52 },
        { type: 'workbench', x: 540, y: 75, width: 165, height: 44 },
        { type: 'table', x: 560, y: 420, width: 120, height: 58 },
        { type: 'crate', x: 810, y: 75, width: 50, height: 50 },
        { type: 'shelf', x: 795, y: 775, width: 185, height: 40 },
        { type: 'table', x: 1095, y: 125, width: 120, height: 56 },
        { type: 'crate', x: 1125, y: 660, width: 54, height: 54 },
        { type: 'shelf', x: 1340, y: 75, width: 180, height: 40 },
        { type: 'crate', x: 1440, y: 340, width: 54, height: 54 }
      ];

      world.hidingSpots = [
        { type: 'locker', x: 185, y: 480, width: 46, height: 64 },
        { type: 'wardrobe', x: 410, y: 245, width: 50, height: 68 },
        { type: 'locker', x: 410, y: 750, width: 46, height: 64 },
        { type: 'wardrobe', x: 680, y: 515, width: 50, height: 68 },
        { type: 'locker', x: 960, y: 250, width: 48, height: 64 },
        { type: 'wardrobe', x: 1215, y: 400, width: 50, height: 68 },
        { type: 'locker', x: 1480, y: 480, width: 48, height: 64 },
        { type: 'wardrobe', x: 820, y: 530, width: 50, height: 68 }
      ];

      world.decorations = [
        { type: 'grate', x: 165, y: 660, width: 44, height: 44 },
        { type: 'puddle', x: 350, y: 345, width: 78, height: 46 },
        { type: 'grate', x: 610, y: 205, width: 44, height: 44 },
        { type: 'puddle', x: 870, y: 345, width: 84, height: 48 },
        { type: 'grate', x: 1140, y: 460, width: 44, height: 44 },
        { type: 'mat', x: 1425, y: 705, width: 58, height: 64 },
        { type: 'pipe', x: 60, y: 62, width: 170, height: 10 },
        { type: 'pipe', x: 780, y: 62, width: 220, height: 10 }
      ];

      world.exit = { x: 1490, y: 680, width: 46, height: 112, locked: true, open: false };
      world.blockers = [
        { x: 350, y: 290, width: 44, height: 44, startX: 350, startY: 260, endX: 350, endY: 380, speed: 95, progress: 0, dir: 1 },
        { x: 580, y: 530, width: 48, height: 44, startX: 540, startY: 530, endX: 670, endY: 530, speed: 105, progress: 0.5, dir: 1 },
        { x: 820, y: 320, width: 44, height: 44, startX: 820, startY: 270, endX: 820, endY: 395, speed: 100, progress: 0.2, dir: 1 },
        { x: 1330, y: 280, width: 44, height: 48, startX: 1330, startY: 265, endX: 1330, endY: 420, speed: 110, progress: 0, dir: 1 }
      ];
      player.x = 140; player.y = 700;
      creature.x = 640; creature.y = 350;
      creature.speed = 175; creature.chaseSpeed = 225; creature.detectionRange = 245;
      creature.waypoints = [
        { x: 640, y: 350 },
        { x: 350, y: 350 },
        { x: 350, y: 600 },
        { x: 640, y: 600 },
        { x: 920, y: 360 },
        { x: 1160, y: 360 },
        { x: 1160, y: 600 },
        { x: 920, y: 600 },
        { x: 1350, y: 450 },
        { x: 1160, y: 240 }
      ];
    } else if (levelNum === 2) {
      timeLimit = 120;
      remainingTime = 120;
    } else {
      timeLimit = 0;
      remainingTime = 0;
    }
    score = 0;
    resetKeys();
    updateScoreAndTimerHud();
  }
  function setScreenState(state) {
    screenState = state;
    const isPlaying = state === 'LEVEL_1' || state === 'LEVEL_2' || state === 'LEVEL_3';
    mainMenu.hidden = state !== 'MAIN_MENU';
    screenPanel.hidden = !(state === 'TUTORIAL' || state === 'LEVEL_SELECT' || state === 'RULES' || state === 'SETTINGS' || state === 'CREDITS');
    overlay.hidden = !(state === 'PAUSED' || state === 'GAME_OVER' || state === 'VICTORY');
    resumeButton.hidden = state !== 'PAUSED';
    nextLevelButton.hidden = !(state === 'VICTORY' && currentLevel < 3);
    paused = !isPlaying;
  }
  function openScreen(screen) {
    if (screen === 'play') {
      if (completed) resetGame();
      setScreenState(`LEVEL_${currentLevel}`);
      return;
    }
    const screens = {
      tutorial: ['FIELD GUIDE', 'Tutorial', '<p class="panel-copy">Welcome to <strong>Basement Escape</strong>. Collect all keys and unlock the service door without getting caught.</p><ol class="panel-list"><li><strong>Move &amp; Sprint:</strong> Use <strong>WASD</strong> or <strong>Arrow keys</strong> to move, and hold <strong>Shift</strong> to sprint.</li><li><strong>Keys &amp; Exit:</strong> Touch keys to collect them. Press <strong>E</strong> at the unlocked service door to escape.</li><li><strong>Hide &amp; Stealth:</strong> Stand near a locker or wardrobe and press <strong>E</strong> to hide.</li><li><strong>Controls:</strong> Press <strong>M</strong> to toggle sound and <strong>ESC</strong> to pause.</li></ol><div class="overlay-actions" style="margin-top:16px;"><button type="button" id="tutorialStartBtn">Start Game</button><button type="button" id="tutorialMenuBtn">Main Menu</button></div>'],
      levels: ['ARCHIVE / 01', 'Level Selection', '<div class="level-grid"><button type="button" class="level-card" data-level="1">01<br><small>THE BASEMENT</small></button><button type="button" class="level-card" data-level="2">02<br><small>DEEP STORAGE</small></button><button type="button" class="level-card" data-level="3">03<br><small>SUB-BASEMENT</small></button></div>'],
      rules: ['NOTICE / READ CAREFULLY', 'Rules & Regulations', '<ul class="panel-list"><li>Remain calm when the lights fail.</li><li>Do not leave the marked boundaries.</li><li>Every sound is a warning.</li><li>There is only one way out.</li></ul>'],
      settings: ['SYSTEM CONFIGURATION', 'Settings', '<label class="control-row">Screen shake <input type="checkbox" checked></label><label class="control-row">Ambient flicker <input type="checkbox" checked></label><label class="control-row">Master volume <input id="volumeSlider" type="range" min="0" max="100" value="70"></label>'],
      credits: ['ARCHIVE PERSONNEL', 'Credits', '<p class="panel-copy">G0231: BASEMENT ESCAPE</p><p class="panel-copy">A browser-based horror experience.<br>Design, code &amp; direction — G0231 ARCHIVE</p>']
    };
    const data = screens[screen];
    panelEyebrow.textContent = data[0];
    panelTitle.textContent = data[1];
    panelContent.innerHTML = data[2];
    const stateMap = { tutorial: 'TUTORIAL', levels: 'LEVEL_SELECT', rules: 'RULES', settings: 'SETTINGS', credits: 'CREDITS' };
    setScreenState(stateMap[screen] || 'MAIN_MENU');

    if (screen === 'tutorial') {
      const steps = [
        { title: 'STEP 1: MOVEMENT', body: 'Use <strong>W, A, S, D</strong> or the <strong>Arrow keys</strong> to move through the basement. Hold <strong>Shift</strong> to sprint.' },
        { title: 'STEP 2: FINDING KEYS', body: 'Search the basement for <strong>glowing golden keys</strong>. Touch a key to collect it and update your HUD.' },
        { title: 'STEP 3: CREATURE AWARENESS', body: 'A creature patrols the corridors. Stay out of its <strong>red detection ring</strong>—if it spots you, it will chase you!' },
        { title: 'STEP 4: HIDING', body: 'Stand near any <strong>locker or wardrobe</strong> and press <strong>E</strong> to hide. The creature cannot detect you while hidden.' },
        { title: 'STEP 5: EXIT DOOR', body: 'The service door is <strong>locked</strong> until you collect all required keys for the level.' },
        { title: 'STEP 6: COMPLETION', body: 'Once all keys are collected, head to the green unlocked exit door and press <strong>E</strong> (or walk through) to escape!' }
      ];
      let stepIdx = 0;
      const renderTutorialStep = () => {
        const s = steps[stepIdx];
        panelContent.innerHTML = `<p class="panel-copy"><strong>${s.title}</strong> (${stepIdx + 1}/${steps.length})</p><p class="panel-copy">${s.body}</p><div class="overlay-actions" style="margin-top:16px;"><button type="button" id="tutPrevBtn">Previous</button><button type="button" id="tutNextBtn">Next</button><button type="button" id="tutSkipBtn">Skip Tutorial</button><button type="button" id="tutorialMenuBtn">Main Menu</button><button type="button" id="tutorialStartBtn">Start Game</button></div>`;
        document.getElementById('tutPrevBtn').disabled = stepIdx === 0;
        document.getElementById('tutNextBtn').disabled = stepIdx === steps.length - 1;
        document.getElementById('tutPrevBtn').addEventListener('click', () => { if (stepIdx > 0) { stepIdx--; renderTutorialStep(); } });
        document.getElementById('tutNextBtn').addEventListener('click', () => { if (stepIdx < steps.length - 1) { stepIdx++; renderTutorialStep(); } });
        document.getElementById('tutSkipBtn').addEventListener('click', () => { resetGame(); setScreenState(`LEVEL_${currentLevel}`); });
        document.getElementById('tutorialStartBtn').addEventListener('click', () => { resetGame(); setScreenState(`LEVEL_${currentLevel}`); });
        document.getElementById('tutorialMenuBtn').addEventListener('click', returnToMenu);
      };
      renderTutorialStep();
    } else if (screen === 'levels') {
      panelContent.querySelectorAll('[data-level]').forEach(btn => {
        btn.addEventListener('click', () => {
          currentLevel = Number(btn.dataset.level);
          resetGame();
          setScreenState(`LEVEL_${currentLevel}`);
        });
      });
    } else if (screen === 'settings') {
      const slider = document.getElementById('volumeSlider');
      slider.value = Math.round(masterVolume * 100);
      slider.addEventListener('input', () => { ensureAudio(); setMasterVolume(Number(slider.value) / 100); });
    }
  }
  function returnToMenu() { setScreenState('MAIN_MENU'); statusText.textContent = 'SIGNAL ACTIVE'; }
  function resizeCanvas() { const ratio = window.devicePixelRatio || 1; const rect = canvas.getBoundingClientRect(); canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio); ctx.setTransform(canvas.width / world.width, 0, 0, canvas.height / world.height, 0, 0); }
  function ensureAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = muted ? 0 : masterVolume;
        masterGain.connect(audioCtx.destination);
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (audioCtx && !ambienceStarted) startAmbience();
  }
  function setMasterVolume(val) {
    masterVolume = Math.max(0, Math.min(1, val));
    if (masterGain && audioCtx) masterGain.gain.setValueAtTime(muted ? 0 : masterVolume, audioCtx.currentTime);
  }
  function toggleMute() {
    muted = !muted;
    if (masterGain && audioCtx) masterGain.gain.setValueAtTime(muted ? 0 : masterVolume, audioCtx.currentTime);
    hudSoundBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
    statusText.textContent = muted ? 'AUDIO MUTED' : 'SIGNAL ACTIVE';
  }
  function startAmbience() {
    if (!audioCtx || !masterGain || ambienceStarted) return;
    ambienceStarted = true;
    // Low basement drone
    const drone = audioCtx.createOscillator();
    const droneGain = audioCtx.createGain();
    drone.type = 'sine';
    drone.frequency.value = 52;
    droneGain.gain.value = 0.08;
    drone.connect(droneGain);
    droneGain.connect(masterGain);
    drone.start();

    // Eerie minor-key background music pulse
    const pad = audioCtx.createOscillator();
    const padGain = audioCtx.createGain();
    pad.type = 'triangle';
    pad.frequency.value = 110;
    padGain.gain.value = 0.025;
    pad.connect(padGain);
    padGain.connect(masterGain);
    pad.start();
  }
  function playSound(type) {
    if (!audioCtx || !masterGain || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    if (type === 'key') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain); gain.connect(masterGain);
      osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'locked') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain); gain.connect(masterGain);
      osc.start(now); osc.stop(now + 0.16);
    } else if (type === 'unlock') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.setValueAtTime(440, now + 0.1);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain); gain.connect(masterGain);
      osc.start(now); osc.stop(now + 0.33);
    }
  }
  function playCreatureSound(type) {
    if (!audioCtx || !masterGain || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    if (type === 'growl') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.46);
    } else if (type === 'step') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(68, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }
  }
  function onKeyDown(event) { ensureAudio(); const controlKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'e', 'E', 'm', 'M', 'Shift', 'Escape']; if (!controlKeys.includes(event.key)) return; event.preventDefault(); if (event.repeat) return; const key = event.key.toLowerCase(); keys.add(key); if (key === 'm') toggleMute(); if (key === 'e' && !paused && !completed) { if (!toggleHiding()) interactWithDoor(); } if (event.key === 'Escape' && !completed) togglePause(); }
  function onKeyUp(event) { keys.delete(event.key.toLowerCase()); }
  function clearInput() { keys.clear(); }
  function togglePause() {
    if (paused) {
      setScreenState(`LEVEL_${currentLevel}`);
      statusText.textContent = 'SIGNAL ACTIVE';
    } else {
      overlayTitle.textContent = 'PAUSED';
      overlayMessage.textContent = 'Press Escape or Resume to continue.';
      setScreenState('PAUSED');
      statusText.textContent = 'SIGNAL SUSPENDED';
    }
  }
  function resetKeys() {
    if (currentLevel === 3) {
      world.keys = [
        { id: 'l3-key-1', x: 150, y: 185, collected: false },
        { id: 'l3-key-2', x: 355, y: 140, collected: false },
        { id: 'l3-key-3', x: 625, y: 765, collected: false },
        { id: 'l3-key-4', x: 890, y: 140, collected: false },
        { id: 'l3-key-5', x: 1150, y: 765, collected: false },
        { id: 'l3-key-6', x: 1445, y: 160, collected: false },
        { id: 'l3-key-7', x: 1445, y: 500, collected: false }
      ];
    } else if (currentLevel === 2) {
      world.keys = [
        { id: 'l2-key-1', x: 155, y: 205, collected: false },
        { id: 'l2-key-2', x: 625, y: 765, collected: false },
        { id: 'l2-key-3', x: 1150, y: 765, collected: false }
      ];
    } else {
      world.keys = [
        { id: 'key-1', x: 185, y: 175, collected: false },
        { id: 'key-2', x: 1085, y: 715, collected: false }
      ];
    }
    world.keyAnimations = [];
    world.exit.locked = true;
    world.exit.open = false;
    doorMessage = '';
    doorMessageTimer = 0;
    updateKeysHud();
  }
  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  function updateScoreAndTimerHud() {
    levelHud.textContent = `LEVEL ${currentLevel}`;
    scoreHud.textContent = `SCORE ${score}`;
    timerHud.textContent = timeLimit > 0 ? `TIME ${formatTime(remainingTime)}` : 'TIME --:--';
    alertHud.textContent = creature.detected ? 'WARNING: DETECTED' : (player.hiding ? 'HIDDEN' : 'CLEAR');
    alertHud.style.color = creature.detected ? '#ff5c54' : (player.hiding ? '#9be0ca' : '');
  }
  function gameOver(title, message) {
    completed = true;
    overlayTitle.textContent = title;
    overlayMessage.textContent = `${message} Final Score: ${score}`;
    setScreenState('GAME_OVER');
    statusText.textContent = 'SIGNAL LOST';
    objectiveText.textContent = 'Game over';
  }
  function timeExpired() {
    gameOver('TIME EXPIRED', `You ran out of time in Level ${currentLevel}.`);
  }
  function updateKeysHud() {
    const collected = world.keys.filter(k => k.collected).length;
    const total = world.keys.length;
    keysHud.textContent = `KEYS ${collected} / ${total}`;
    if (collected === total && total > 0) {
      world.exit.locked = false;
      objectiveText.textContent = 'Reach the unlocked service door';
      statusText.textContent = 'EXIT UNLOCKED';
    } else {
      objectiveText.textContent = `Collect all ${total} keys`;
    }
  }
  function initAssistant() {
    const addMsg = (text, sender) => {
      const div = document.createElement('div');
      div.className = `assistant-msg ${sender}`;
      div.textContent = text;
      assistantMessages.appendChild(div);
      assistantMessages.scrollTop = assistantMessages.scrollHeight;
    };
    const replyTo = (query) => {
      const q = query.toLowerCase();
      const remaining = world.keys.filter(k => !k.collected).length;
      if (q.includes('control') || q.includes('move') || q.includes('keybind')) {
        return 'Use WASD or Arrow keys to move, Shift to sprint, E to hide/interact with doors, M to mute, and ESC to pause.';
      }
      if (q.includes('hide') || q.includes('stealth') || q.includes('locker')) {
        return player.hiding
          ? 'You are currently hidden! Press E to leave when the creature passes.'
          : 'Walk up to any locker or wardrobe and press E to hide. The creature cannot detect you while hidden.';
      }
      if (q.includes('key') || q.includes('door') || q.includes('exit') || q.includes('escape')) {
        return remaining > 0
          ? `You are on Level ${currentLevel} with ${remaining} key(s) left. Touch keys to collect them, then press E at the service door.`
          : 'All keys collected! Head to the green unlocked service door and press E to escape.';
      }
      if (q.includes('creature') || q.includes('monster') || q.includes('enemy')) {
        return creature.detected
          ? 'Careful—the creature sees you! Break line of sight or hide in a locker/wardrobe with E.'
          : 'The creature patrols the corridors. Avoid its red detection ring and avoid sprinting near it.';
      }
      if (q.includes('level 3') || q.includes('sub-basement')) {
        return 'Level 3 (Sub-Basement) has 7 keys, 4 fast moving blockers, aggressive creature AI, and a 90-second timer.';
      }
      if (q.includes('level 2') || q.includes('timer') || q.includes('blocker')) {
        return 'Level 2 has 6 keys, moving mechanical blockers, faster creature AI, and a 120-second countdown timer.';
      }
      return `Level ${currentLevel} status: ${remaining} key(s) remaining. Ask about controls, hiding, keys, creature, or Level 2.`;
    };

    addMsg('Field Assistant online. Ask me about controls, hiding, keys, or the creature.', 'bot');
    assistantToggle.addEventListener('click', () => { assistantPanel.hidden = !assistantPanel.hidden; });
    assistantClose.addEventListener('click', () => { assistantPanel.hidden = true; });
    document.querySelectorAll('[data-ask]').forEach(btn => {
      btn.addEventListener('click', () => {
        addMsg(btn.textContent, 'user');
        addMsg(replyTo(btn.dataset.ask), 'bot');
      });
    });
    assistantForm.addEventListener('submit', e => {
      e.preventDefault();
      const text = assistantInput.value.trim();
      if (!text) return;
      addMsg(text, 'user');
      assistantInput.value = '';
      addMsg(replyTo(text), 'bot');
    });
  }
  function resetGame() {
    loadLevel(currentLevel);
    player.direction = 'down'; player.animationState = 'idle'; player.animationFrame = 0; player.hiding = false;
    creature.lastX = creature.x; creature.lastY = creature.y; creature.waypointIndex = 0; creature.patrolDir = 1; creature.detected = false; creature.pauseTimer = 0; creature.stuckTimer = 0; creature.animationState = 'patrol'; creature.alertCooldown = 0;
    elapsed = 0; completed = false; setScreenState(`LEVEL_${currentLevel}`); statusText.textContent = 'SIGNAL ACTIVE';
  }
  function findNearbyHidingSpot() {
    return world.hidingSpots.find(h => {
      const cx = h.x + h.width / 2;
      const cy = h.y + h.height / 2;
      return Math.hypot(player.x - cx, player.y - cy) < 52;
    });
  }
  function toggleHiding() {
    if (player.hiding) {
      player.hiding = false;
      statusText.textContent = creature.detected ? 'CREATURE ALERTED' : 'SIGNAL ACTIVE';
      return true;
    }
    const spot = findNearbyHidingSpot();
    if (!spot) return false;
    player.hiding = true;
    player.animationState = 'idle';
    statusText.textContent = 'HIDDEN';
    return true;
  }
  function isNearExit() {
    const e = world.exit;
    return player.x + player.radius > e.x - 24 && player.x - player.radius < e.x + e.width + 24 && player.y > e.y - 24 && player.y < e.y + e.height + 24;
  }
  function interactWithDoor() {
    if (!isNearExit()) return;
    if (world.exit.locked) {
      const remaining = world.keys.filter(k => !k.collected).length;
      doorMessage = `LOCKED — ${remaining} key${remaining === 1 ? '' : 's'} missing`;
      doorMessageTimer = 2.0;
      statusText.textContent = 'DOOR LOCKED';
      playSound('locked');
    } else {
      world.exit.open = true;
      playSound('unlock');
      finishGame();
    }
  }
  function overlapsRect(left, right, top, bottom, rect) { return right > rect.x && left < rect.x + rect.width && bottom > rect.y && top < rect.y + rect.height; }
  function collidesForEntity(x, y, box) { const left = x - box.width / 2, right = x + box.width / 2, top = y + box.offsetY - box.height / 2, bottom = y + box.offsetY + box.height / 2; return world.walls.some(w => overlapsRect(left, right, top, bottom, w)) || world.objects.some(o => overlapsRect(left, right, top, bottom, o)) || world.blockers.some(b => overlapsRect(left, right, top, bottom, b)); }
  function collides(x, y) { return collidesForEntity(x, y, player.collision); }
  function findNearestWaypoint() {
    let bestIdx = 0, bestDist = Infinity;
    creature.waypoints.forEach((wp, idx) => {
      const d = Math.hypot(wp.x - creature.x, wp.y - creature.y);
      if (d < bestDist) { bestDist = d; bestIdx = idx; }
    });
    return bestIdx;
  }
  function updateBlockers(delta) {
    world.blockers.forEach(b => {
      const dist = Math.hypot(b.endX - b.startX, b.endY - b.startY) || 1;
      b.progress += (b.speed / dist) * delta * b.dir;
      if (b.progress >= 1) { b.progress = 1; b.dir = -1; }
      else if (b.progress <= 0) { b.progress = 0; b.dir = 1; }
      b.x = b.startX + (b.endX - b.startX) * b.progress;
      b.y = b.startY + (b.endY - b.startY) * b.progress;
    });
  }
  function updateCreature(delta) {
    if (creature.alertCooldown > 0) creature.alertCooldown = Math.max(0, creature.alertCooldown - delta);
    const distToPlayer = Math.hypot(player.x - creature.x, player.y - creature.y);
    if (!player.hiding && distToPlayer < 26) {
      playCreatureSound('growl');
      gameOver('GAME OVER', 'The creature caught you in the dark.');
      return;
    }
    const noiseBonus = player.animationState === 'running' ? 45 : 0;
    const effectiveRange = creature.detectionRange + noiseBonus;
    const loseRange = creature.detected ? effectiveRange * 1.35 : effectiveRange;
    const playerDetected = !player.hiding && distToPlayer <= loseRange;

    if (playerDetected && !creature.detected) {
      creature.detected = true;
      statusText.textContent = 'CREATURE ALERTED';
      if (creature.alertCooldown <= 0) {
        playCreatureSound('growl');
        creature.alertCooldown = 2.4;
      }
    } else if (!playerDetected && creature.detected) {
      creature.detected = false;
      creature.waypointIndex = findNearestWaypoint();
      creature.pauseTimer = 0.35;
      statusText.textContent = 'SIGNAL ACTIVE';
    }

    let targetX, targetY, moveSpeed;
    if (playerDetected) {
      targetX = player.x;
      targetY = player.y;
      moveSpeed = distToPlayer < 110 ? creature.chaseSpeed * 1.1 : creature.chaseSpeed;
      creature.pauseTimer = 0;
    } else {
      if (creature.pauseTimer > 0) {
        creature.pauseTimer -= delta;
        creature.animationState = 'idle';
        creature.animationTimer += delta * 2.5;
        if (creature.animationTimer >= 1) { creature.animationFrame = (creature.animationFrame + 1) % 4; creature.animationTimer = 0; }
        return;
      }
      const wp = creature.waypoints[creature.waypointIndex];
      targetX = wp.x;
      targetY = wp.y;
      moveSpeed = creature.speed;
      if (Math.hypot(targetX - creature.x, targetY - creature.y) < 14) {
        if (creature.waypointIndex === creature.waypoints.length - 1) creature.patrolDir = -1;
        else if (creature.waypointIndex === 0) creature.patrolDir = 1;
        creature.waypointIndex += creature.patrolDir;
        creature.pauseTimer = currentLevel === 2 ? 0.35 : 0.6;
        creature.stuckTimer = 0;
        return;
      }
    }

    const dx = targetX - creature.x;
    const dy = targetY - creature.y;
    const dist = Math.hypot(dx, dy) || 1;
    const stepX = (dx / dist) * moveSpeed * delta;
    const stepY = (dy / dist) * moveSpeed * delta;
    let movedX = false, movedY = false;
    if (!collidesForEntity(creature.x + stepX, creature.y, creature.collision)) { creature.x += stepX; movedX = true; }
    if (!collidesForEntity(creature.x, creature.y + stepY, creature.collision)) { creature.y += stepY; movedY = true; }

    // Navigate around obstacles if one axis is blocked
    if (movedX && !movedY) {
      const slide = (dy >= 0 ? 1 : -1) * moveSpeed * 0.45 * delta;
      if (!collidesForEntity(creature.x, creature.y + slide, creature.collision)) creature.y += slide;
    } else if (!movedX && movedY) {
      const slide = (dx >= 0 ? 1 : -1) * moveSpeed * 0.45 * delta;
      if (!collidesForEntity(creature.x + slide, creature.y, creature.collision)) creature.x += slide;
    }
    const moved = movedX || movedY;

    // Prevent getting stuck: if no meaningful progress, advance to next waypoint
    if (Math.hypot(creature.x - creature.lastX, creature.y - creature.lastY) < 0.4) {
      creature.stuckTimer += delta;
      if (creature.stuckTimer > 0.6 && !playerDetected) {
        creature.waypointIndex = (creature.waypointIndex + 1) % creature.waypoints.length;
        creature.stuckTimer = 0;
      }
    } else {
      creature.stuckTimer = 0;
    }
    creature.lastX = creature.x;
    creature.lastY = creature.y;

    if (Math.abs(dx) > Math.abs(dy)) creature.direction = dx < 0 ? 'left' : 'right';
    else creature.direction = dy < 0 ? 'up' : 'down';

    creature.animationState = moved ? (playerDetected ? 'chase' : 'patrol') : 'idle';
    creature.animationTimer += delta * (playerDetected ? 10 : moved ? 7 : 2.5);
    if (creature.animationTimer >= 1) { creature.animationFrame = (creature.animationFrame + 1) % 4; creature.animationTimer = 0; }

    if (moved) {
      creature.stepSoundTimer += delta;
      if (creature.stepSoundTimer >= 0.55) {
        creature.stepSoundTimer = 0;
        if (distToPlayer < 420) playCreatureSound('step');
      }
    }
  }
  function update(delta) {
    if (paused || completed) return;
    elapsed += delta;
    if (timeLimit > 0) {
      remainingTime -= delta;
      if (remainingTime <= 0) {
        remainingTime = 0;
        updateScoreAndTimerHud();
        timeExpired();
        return;
      }
    }
    if (!player.hiding) {
      let dx = 0, dy = 0;
      if (keys.has('a') || keys.has('arrowleft')) dx--;
      if (keys.has('d') || keys.has('arrowright')) dx++;
      if (keys.has('w') || keys.has('arrowup')) dy--;
      if (keys.has('s') || keys.has('arrowdown')) dy++;
      const moving = dx !== 0 || dy !== 0;
      if (moving) {
        if (Math.abs(dx) > Math.abs(dy)) player.direction = dx < 0 ? 'left' : 'right';
        else player.direction = dy < 0 ? 'up' : 'down';
      }
      const running = moving && player.runningEnabled && keys.has('shift');
      const length = Math.hypot(dx, dy) || 1;
      const speed = running ? player.runSpeed : player.speed;
      const moveX = dx / length * speed * delta, moveY = dy / length * speed * delta;
      if (!collides(player.x + moveX, player.y)) player.x += moveX;
      if (!collides(player.x, player.y + moveY)) player.y += moveY;
      player.animationState = moving ? (running ? 'running' : 'walking') : 'idle';
      player.animationTimer += delta * (running ? 13 : moving ? 9 : 3);
      if (player.animationTimer >= 1) { player.animationFrame = (player.animationFrame + 1) % 4; player.animationTimer = 0; }
    }

    // Key collection check (prevent collecting the same key twice)
    world.keys.forEach(key => {
      if (key.collected) return;
      if (Math.hypot(player.x - key.x, player.y - key.y) < player.radius + 16) {
        key.collected = true;
        score += 100;
        world.keyAnimations.push({ x: key.x, y: key.y, timer: 0, duration: 0.6 });
        statusText.textContent = 'KEY COLLECTED';
        playSound('key');
        updateKeysHud();
        updateScoreAndTimerHud();
      }
    });

    // Update key collection animations
    world.keyAnimations = world.keyAnimations.filter(anim => {
      anim.timer += delta;
      return anim.timer < anim.duration;
    });

    updateBlockers(delta);
    updateCreature(delta);
    updateScoreAndTimerHud();
    if (doorMessageTimer > 0) doorMessageTimer = Math.max(0, doorMessageTimer - delta);
    const touchingExit = player.x + player.radius > world.exit.x && player.x - player.radius < world.exit.x + world.exit.width && player.y > world.exit.y && player.y < world.exit.y + world.exit.height;
    if (touchingExit) {
      if (world.exit.locked) {
        const remaining = world.keys.filter(k => !k.collected).length;
        doorMessage = `LOCKED — ${remaining} key${remaining === 1 ? '' : 's'} missing`;
        doorMessageTimer = 1.2;
        statusText.textContent = 'DOOR LOCKED';
      } else {
        world.exit.open = true;
        finishGame();
      }
    }
  }
  function finishGame() {
    completed = true;
    const baseBonus = currentLevel === 1 ? 250 : currentLevel === 2 ? 500 : 750;
    const escapeBonus = baseBonus + (timeLimit > 0 ? Math.round(remainingTime * 10) : 0);
    score += escapeBonus;
    updateScoreAndTimerHud();
    overlayTitle.textContent = `LEVEL ${currentLevel} COMPLETE`;
    overlayMessage.textContent = `Escaped in ${formatTime(elapsed)} • Final Score: ${score} (+${escapeBonus} escape bonus)`;
    setScreenState('VICTORY');
    statusText.textContent = 'EXIT LOCATED';
    objectiveText.textContent = 'Basement escaped';
  }
  function render() { ctx.clearRect(0, 0, world.width, world.height); drawBasement(); drawBlockers(); drawKeys(); drawExit(); drawCreature(); drawPlayer(); drawKeyAnimations(); drawVignette(); }
  function drawBasement() {
    ctx.fillStyle = '#15191a';
    ctx.fillRect(0, 0, world.width, world.height);
    ctx.strokeStyle = '#1e2526';
    ctx.lineWidth = 2;
    for (let x = 80; x < world.width; x += 80) { ctx.beginPath(); ctx.moveTo(x, 55); ctx.lineTo(x, 845); ctx.stroke(); }
    for (let y = 95; y < 845; y += 70) { ctx.beginPath(); ctx.moveTo(55, y); ctx.lineTo(1545, y); ctx.stroke(); }

    // Decorative floor & wall details
    world.decorations.forEach(d => {
      if (d.type === 'grate') {
        ctx.fillStyle = '#101415';
        ctx.fillRect(d.x, d.y, d.width, d.height);
        ctx.strokeStyle = '#2d3536';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.width, d.height);
        for (let i = 8; i < d.width; i += 9) { ctx.beginPath(); ctx.moveTo(d.x + i, d.y + 4); ctx.lineTo(d.x + i, d.y + d.height - 4); ctx.stroke(); }
      } else if (d.type === 'puddle') {
        ctx.fillStyle = 'rgba(42, 68, 74, 0.35)';
        ctx.beginPath();
        ctx.ellipse(d.x + d.width / 2, d.y + d.height / 2, d.width / 2, d.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.type === 'mat') {
        ctx.fillStyle = '#2a201d';
        ctx.fillRect(d.x, d.y, d.width, d.height);
        ctx.strokeStyle = '#473630';
        ctx.strokeRect(d.x + 3, d.y + 3, d.width - 6, d.height - 6);
      } else if (d.type === 'pipe') {
        ctx.fillStyle = '#394244';
        ctx.fillRect(d.x, d.y, d.width, d.height);
        ctx.fillStyle = '#536063';
        ctx.fillRect(d.x, d.y + 2, d.width, 3);
      }
    });

    // Walls
    world.walls.forEach(w => {
      ctx.fillStyle = '#252a2b';
      ctx.fillRect(w.x, w.y, w.width, w.height);
      ctx.fillStyle = '#343a39';
      ctx.fillRect(w.x, w.y, w.width, 4);
    });

    // Hiding spots (lockers & wardrobes)
    world.hidingSpots.forEach(h => {
      if (h.type === 'locker') {
        ctx.fillStyle = '#2b363a';
        ctx.fillRect(h.x, h.y, h.width, h.height);
        ctx.strokeStyle = '#4b5b61';
        ctx.strokeRect(h.x, h.y, h.width, h.height);
        ctx.fillStyle = '#182022';
        for (let i = 0; i < 3; i++) ctx.fillRect(h.x + 8, h.y + 10 + i * 6, h.width - 16, 3);
        ctx.fillStyle = '#9aa8ad';
        ctx.fillRect(h.x + h.width - 10, h.y + h.height / 2 - 4, 4, 8);
      } else {
        ctx.fillStyle = '#3e2c20';
        ctx.fillRect(h.x, h.y, h.width, h.height);
        ctx.strokeStyle = '#5e4432';
        ctx.strokeRect(h.x, h.y, h.width, h.height);
        ctx.beginPath();
        ctx.moveTo(h.x + h.width / 2, h.y + 4);
        ctx.lineTo(h.x + h.width / 2, h.y + h.height - 4);
        ctx.stroke();
      }
    });

    const nearbySpot = !completed ? findNearbyHidingSpot() : null;
    if (nearbySpot || player.hiding) {
      const spot = nearbySpot || findNearbyHidingSpot();
      if (spot) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 18, 19, 0.85)';
        ctx.fillRect(spot.x - 42, spot.y - 30, spot.width + 84, 22);
        ctx.strokeStyle = player.hiding ? '#6ab09a' : '#8ea1a6';
        ctx.strokeRect(spot.x - 42, spot.y - 30, spot.width + 84, 22);
        ctx.fillStyle = player.hiding ? '#9be0ca' : '#e6e2d5';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(player.hiding ? 'HIDING — [E] Leave' : '[E] Hide', spot.x + spot.width / 2, spot.y - 15);
        ctx.restore();
      }
    }

    // Solid furniture, boxes, and storage areas
    world.objects.forEach(o => {
      if (o.type === 'crate') {
        ctx.fillStyle = '#5c4328';
        ctx.fillRect(o.x, o.y, o.width, o.height);
        ctx.strokeStyle = '#82613d';
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x, o.y, o.width, o.height);
        ctx.beginPath();
        ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + o.width, o.y + o.height);
        ctx.moveTo(o.x + o.width, o.y); ctx.lineTo(o.x, o.y + o.height);
        ctx.stroke();
      } else if (o.type === 'shelf') {
        ctx.fillStyle = '#333b3d';
        ctx.fillRect(o.x, o.y, o.width, o.height);
        ctx.strokeStyle = '#546164';
        ctx.strokeRect(o.x, o.y, o.width, o.height);
        ctx.fillStyle = '#6a5a3e';
        ctx.fillRect(o.x + 10, o.y + 8, 28, o.height - 16);
        ctx.fillRect(o.x + o.width - 42, o.y + 8, 30, o.height - 16);
      } else if (o.type === 'table' || o.type === 'workbench') {
        ctx.fillStyle = o.type === 'workbench' ? '#493829' : '#423326';
        ctx.fillRect(o.x, o.y, o.width, o.height);
        ctx.strokeStyle = '#6b533e';
        ctx.strokeRect(o.x, o.y, o.width, o.height);
        ctx.fillStyle = '#7b878a';
        if (o.type === 'workbench') ctx.fillRect(o.x + 14, o.y + 10, 22, 10);
      } else if (o.type === 'boiler') {
        ctx.fillStyle = '#2d3234';
        ctx.fillRect(o.x, o.y, o.width, o.height);
        ctx.strokeStyle = '#555e61';
        ctx.strokeRect(o.x, o.y, o.width, o.height);
        ctx.fillStyle = '#b84b45';
        ctx.beginPath(); ctx.arc(o.x + o.width - 18, o.y + 18, 5, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
  function drawBlockers() {
    world.blockers.forEach(b => {
      // Guide rail
      ctx.save();
      ctx.strokeStyle = '#2d3638';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(b.startX + b.width / 2, b.startY + b.height / 2);
      ctx.lineTo(b.endX + b.width / 2, b.endY + b.height / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Mechanical blocker body
      ctx.fillStyle = '#3b4244';
      ctx.fillRect(b.x, b.y, b.width, b.height);
      ctx.strokeStyle = '#738287';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.width, b.height);

      // Hazard accent stripe
      ctx.fillStyle = '#b87b35';
      ctx.fillRect(b.x + 6, b.y + 6, b.width - 12, 5);
      ctx.fillRect(b.x + 6, b.y + b.height - 11, b.width - 12, 5);
      ctx.restore();
    });
  }
  function drawKeys() {
    world.keys.forEach((key, index) => {
      if (key.collected) return;
      const bob = Math.sin(elapsed * 3.5 + index) * 3;
      ctx.save();
      ctx.translate(key.x, key.y + bob);
      // Subtle glow
      ctx.fillStyle = 'rgba(218, 178, 86, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      // Key head
      ctx.strokeStyle = '#e2be68';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
      // Key shaft & teeth
      ctx.fillStyle = '#e2be68';
      ctx.fillRect(0, -1.5, 14, 3);
      ctx.fillRect(8, 1.5, 2.5, 4);
      ctx.fillRect(12, 1.5, 2.5, 5);
      ctx.restore();
    });
  }
  function drawKeyAnimations() {
    world.keyAnimations.forEach(anim => {
      const progress = anim.timer / anim.duration;
      const alpha = 1 - progress;
      const radius = 14 + progress * 34;
      ctx.save();
      ctx.strokeStyle = `rgba(226, 190, 104, ${alpha})`;
      ctx.lineWidth = 3 * alpha;
      ctx.beginPath();
      ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(244, 224, 158, ${alpha})`;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+1 KEY', anim.x, anim.y - 12 - progress * 24);
      ctx.restore();
    });
  }
  function drawExit() {
    const e = world.exit;
    ctx.fillStyle = e.open ? '#182b20' : (e.locked ? '#35181a' : '#1e3828');
    ctx.fillRect(e.x, e.y, e.width, e.height);
    ctx.strokeStyle = e.locked ? '#b84b45' : '#5cb874';
    ctx.lineWidth = 2;
    ctx.strokeRect(e.x, e.y, e.width, e.height);
    ctx.fillStyle = '#d8c9a6';
    ctx.fillRect(e.x + 8, e.y + 10, 30, 5);
    ctx.fillRect(e.x + 8, e.y + 97, 30, 5);
    if (e.locked) {
      // Padlock & red status indicator
      ctx.fillStyle = '#d94841';
      ctx.beginPath(); ctx.arc(e.x + e.width / 2, e.y + 28, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c4a862';
      ctx.fillRect(e.x + e.width / 2 - 7, e.y + e.height / 2 - 4, 14, 12);
      ctx.strokeStyle = '#c4a862';
      ctx.beginPath(); ctx.arc(e.x + e.width / 2, e.y + e.height / 2 - 4, 5, Math.PI, 0); ctx.stroke();
    } else {
      // Green unlocked indicator
      ctx.fillStyle = '#5cb874';
      ctx.beginPath(); ctx.arc(e.x + e.width / 2, e.y + 28, 5, 0, Math.PI * 2); ctx.fill();
    }
    if (doorMessageTimer > 0 && doorMessage) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 18, 19, 0.88)';
      ctx.fillRect(e.x - 155, e.y - 36, 200, 24);
      ctx.strokeStyle = '#b84b45';
      ctx.strokeRect(e.x - 155, e.y - 36, 200, 24);
      ctx.fillStyle = '#f2ded8';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(doorMessage, e.x - 55, e.y - 20);
      ctx.restore();
    } else if (isNearExit() && !completed) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 18, 19, 0.85)';
      ctx.fillRect(e.x - 135, e.y - 36, 175, 24);
      ctx.strokeStyle = e.locked ? '#b84b45' : '#5cb874';
      ctx.strokeRect(e.x - 135, e.y - 36, 175, 24);
      ctx.fillStyle = '#e6e2d5';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(e.locked ? '[E] Inspect (Locked)' : '[E] Open & Escape', e.x - 47, e.y - 20);
      ctx.restore();
    }
  }
  function drawCreature() {
    const c = creature;
    const alerted = c.detected;
    const bob = c.animationState === 'idle' ? Math.sin(elapsed * 2.4) * 1.6 : Math.sin(c.animationFrame * Math.PI / 2) * (c.animationState === 'chase' ? 3.8 : 2.6);
    const stride = c.animationState === 'idle' ? 0 : (c.animationFrame % 2 ? (c.animationState === 'chase' ? 4 : 2) : (c.animationState === 'chase' ? -4 : -2));

    ctx.save();
    ctx.translate(c.x, c.y);

    // Visible detection range
    ctx.fillStyle = alerted ? 'rgba(184, 58, 52, 0.10)' : 'rgba(155, 52, 48, 0.05)';
    ctx.beginPath();
    ctx.arc(0, 0, c.detectionRange, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = alerted ? 'rgba(217, 72, 65, 0.45)' : 'rgba(184, 75, 69, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    const facing = c.direction === 'left' ? -1 : 1;
    ctx.scale(facing, 1);

    // Tattered dark cloak/torso
    ctx.fillStyle = '#0e1112';
    ctx.beginPath();
    ctx.moveTo(-14, 18);
    ctx.lineTo(-10, -10);
    ctx.lineTo(10, -10);
    ctx.lineTo(14, 18);
    ctx.lineTo(6, 14);
    ctx.lineTo(0, 20);
    ctx.lineTo(-6, 14);
    ctx.closePath();
    ctx.fill();

    // Elongated arms
    ctx.strokeStyle = '#1d2224';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -4); ctx.lineTo(-18 + stride, 10);
    ctx.moveTo(10, -4); ctx.lineTo(18 - stride, 10);
    ctx.stroke();

    // Gaunt head & glowing eyes
    ctx.fillStyle = '#171b1c';
    ctx.beginPath();
    ctx.ellipse(0, -16, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alerted ? '#ff4d45' : '#c9433d';
    ctx.fillRect(2, -19, 3.5, 3);
    ctx.fillRect(-4, -19, 3.5, 3);

    ctx.restore();

    if (alerted) {
      const pulse = 1 + Math.sin(elapsed * 12) * 0.12;
      ctx.save();
      ctx.translate(c.x, c.y - 44);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#d94841';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5f2';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    }
  }
  function drawPlayer() { const bob = player.animationState === 'idle' ? Math.sin(elapsed * 2.5) * 1.2 : Math.sin(player.animationFrame * Math.PI / 2) * (player.animationState === 'running' ? 3 : 1.8); const step = player.animationState === 'idle' ? 0 : (player.animationFrame % 2 ? 1 : -1); ctx.save(); if (player.hiding) ctx.globalAlpha = 0.35; ctx.translate(player.x, player.y); ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.beginPath(); ctx.ellipse(0, 18, 18 + (player.animationState === 'running' ? 3 : 0), 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(221,208,166,.08)'; ctx.beginPath(); ctx.arc(0, 0, 120 + Math.sin(elapsed * 4) * 4, 0, Math.PI * 2); ctx.fill(); ctx.translate(0, bob); const facing = player.direction === 'left' ? -1 : 1; ctx.scale(facing, 1); ctx.fillStyle = '#191d1e'; ctx.beginPath(); ctx.ellipse(0, 4, 12, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#bdb69c'; ctx.beginPath(); ctx.arc(0, -12, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#262729'; ctx.beginPath(); ctx.arc(0, -16, 11, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d7c59e'; ctx.fillRect(-14 + step, 1, 5, 15); ctx.fillRect(9 - step, 1, 5, 15); ctx.fillRect(-9 + step, 17, 7, 4); ctx.fillRect(2 - step, 17, 7, 4); ctx.fillStyle = '#1a1d1d'; ctx.fillRect(5, -13, 3, 3); ctx.restore(); }
  function drawVignette() { const gradient = ctx.createRadialGradient(player.x, player.y, 90, player.x, player.y, 650); gradient.addColorStop(0, 'rgba(0,0,0,0)'); gradient.addColorStop(1, 'rgba(0,0,0,.78)'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, world.width, world.height); }
  function gameLoop(timestamp) { const delta = Math.min((timestamp - lastTime) / 1000 || 0, .05); lastTime = timestamp; update(delta); render(); requestAnimationFrame(gameLoop); }
  initialize();
}());
