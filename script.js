// Simple Car Dodger Game (single-file)
// Controls: Left / Right arrows or A / D
// Objective: Avoid incoming obstacles and score points

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

let game = {
  running: false,
  score: 0,
  speed: 2.2,
  obstacleTimer: 0,
  obstacleInterval: 90,
  obstacles: [],
  keys: {},
};

// Player car
const player = {
  w: 36, h: 56,
  x: (W/2)-18,
  y: H - 80,
  vx: 0,
  speed: 4.2,
  color: '#ff4757'
};

// Helpers
function rect(x,y,w,h,color){ ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }
function text(t,x,y,size,color){ ctx.fillStyle=color; ctx.font = `${size}px sans-serif`; ctx.fillText(t,x,y); }

function spawnObstacle(){
  // obstacles are cars or cones - random width and x
  const w = 26 + Math.floor(Math.random()*40);
  const x = 16 + Math.floor(Math.random() * (W - 32 - w));
  game.obstacles.push({x, y:-60, w, h:30 + Math.floor(Math.random()*30), color:'#2f3542', vy: game.speed + Math.random()*1.6});
}

function reset(){
  game.running=false; game.score=0; game.speed=2.2; game.obstacles=[]; game.obstacleTimer=0; player.x=(W/2)-player.w/2;
}

function update(){
  if(!game.running) return;
  // update score & difficulty
  game.score += 0.02;
  if(Math.floor(game.score) % 20 === 0) game.speed += 0.001; // gentle

  // input
  player.vx = 0;
  if(game.keys['ArrowLeft'] || game.keys['a'] ) player.vx = -player.speed;
  if(game.keys['ArrowRight'] || game.keys['d']) player.vx = player.speed;
  player.x += player.vx;
  // keep inside road
  player.x = Math.max(8, Math.min(W - player.w - 8, player.x));

  // obstacles
  game.obstacleTimer++;
  if(game.obstacleTimer > game.obstacleInterval){
    spawnObstacle();
    game.obstacleTimer = 0;
    // slightly randomize interval
    game.obstacleInterval = 60 + Math.floor(Math.random()*70);
  }
  // move
  for(let i=game.obstacles.length-1;i>=0;i--){
    const ob = game.obstacles[i];
    ob.y += ob.vy + (game.score/200); // speed grows a bit
    // collision check (AABB)
    if(bboxCollide(player.x, player.y, player.w, player.h, ob.x, ob.y, ob.w, ob.h)){
      // game over
      game.running=false;
    }
    // remove offscreen
    if(ob.y > H + 80) game.obstacles.splice(i,1);
  }
}

function bboxCollide(x1,y1,w1,h1,x2,y2,w2,h2){
  return !(x1+w1 < x2 || x1 > x2+w2 || y1+h1 < y2 || y1 > y2+h2);
}

function draw(){
  // background road
  ctx.clearRect(0,0,W,H);
  // grass
  ctx.fillStyle='#1e272e'; ctx.fillRect(0,0,W,H);
  // road
  const roadX = 12, roadW = W-24;
  ctx.fillStyle='#2f3542'; ctx.fillRect(roadX,0,roadW,H);
  // dashed center line
  ctx.strokeStyle='#f1f2f6'; ctx.lineWidth=6; ctx.setLineDash([30,18]);
  ctx.beginPath(); ctx.moveTo(W/2, -20); ctx.lineTo(W/2, H+20); ctx.stroke(); ctx.setLineDash([]);

  // draw player (simple car)
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(player.x+6, player.y+player.h-6, player.w-6, 6);
  // body
  rect(player.x, player.y, player.w, player.h, player.color);
  // windshield
  rect(player.x+6, player.y+8, player.w-12, 18, '#f7f1e3');
  // wheels
  rect(player.x+4, player.y+player.h-10, 8,6,'#222'); rect(player.x+player.w-12, player.y+player.h-10, 8,6,'#222');

  // obstacles
  for(const ob of game.obstacles){
    rect(ob.x, ob.y, ob.w, ob.h, ob.color);
    // small highlight
    ctx.fillStyle='rgba(255, 138, 4, 0.61)'; ctx.fillRect(ob.x+4, ob.y+4, Math.max(6, ob.w-8), 6);
  }

  // hud
  text('Score: '+Math.floor(game.score), 12, 20, 14, '#fff');
  text('Best: '+(localStorage.best||0), 12, 40, 12, '#ddd');
  if(!game.running){
    ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(24, 110, W-48, 180);
    text('Car Dodger', 56, 160, 26, 'orange');
    text('Press Start or Arrow keys to play', 36, 200, 12, '#ddd');
  }
}

function loop(){
  update(); draw();
  requestAnimationFrame(loop);
}

// controls
window.addEventListener('keydown', e=>{ game.keys[e.key] = true; if(!game.running && (e.key==='ArrowLeft' || e.key==='ArrowRight' || e.key==='a' || e.key==='d')){ startGame(); } });
window.addEventListener('keyup', e=>{ delete game.keys[e.key]; });

// UI
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('pauseBtn').addEventListener('click', ()=>{ game.running = !game.running; document.getElementById('pauseBtn').textContent = game.running ? 'Pause' : 'Resume'; });

function startGame(){
  if(!game.running){
    // if just finished earlier, reset obstacles and score
    if(game.score && !game.running && game.obstacles.length===0){ /* fresh */ }
    if(!game.running && game.score>0){ /* maybe resume */ }
    // if previously game over, save best
    if(!game.running && game.score>0 && game.obstacles.length>0){}
  }
  if(!game.running){
    // if last run ended (obstacles empty but score >0) handle game over
    // detect if last run was game over
    if(game.score > 0 && !game.running && game.obstacles.length>0){}
    if(game.score>0 && !game.running && game.obstacles.length===0){ /* probably fresh */ }
  }
  // if game was over, record best and reset obstacles
  if(!game.running && game.score>0 && game.obstacles.length>0){ /* nothing */ }
  // Quick reset for a new play
  game.obstacles = [];
  game.score = 0;
  game.speed = 2.2;
  game.obstacleTimer = 0;
  game.obstacleInterval = 90;
  player.x = (W/2)-player.w/2;
  game.running = true;
}

// simple game over watcher to clear and save best score
let prevRunning = false;
setInterval(()=>{
  if(prevRunning && !game.running){
    // just turned into game over
    const s = Math.floor(game.score);
    const best = Math.max(Number(localStorage.best||0), s);
    localStorage.best = best;
    // clear obstacles for next start
    game.obstacles = [];
  }
  prevRunning = game.running;
}, 200);

// start animation loop
loop();