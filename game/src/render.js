// Kickoff Valley — all canvas drawing. One job: turn the match state into a picture.
import { BALL, PITCH, PLAYER, TEAMS, VIEW } from './config.js';
import { SCREEN_FULLTIME, SCREEN_TITLE, clockText } from './match.js';
import { fanBounce } from './crowd.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, match) {
  const crowd = match.crowd;
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Advertising boards around the pitch (plain bands behind the crowd).
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(PITCH.x0 - 52, PITCH.y0 - 52, PITCH.width + 104, 34);
  ctx.fillRect(PITCH.x0 - 52, PITCH.y1 + 18, PITCH.width + 104, 34);
  for (const fan of crowd.fans) {
    const bounce = fanBounce(fan, crowd);
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // A head above the shoulders.
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce - 6, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8a3e';
    const x = PITCH.x0 + (PITCH.width / stripes) * i;
    ctx.fillRect(x, PITCH.y0, PITCH.width / stripes + 1, PITCH.height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x0, PITCH.y0, PITCH.width, PITCH.height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.y0);
  ctx.lineTo(PITCH.cx, PITCH.y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and arcs, both ends.
  for (const side of [-1, 1]) {
    const edge = side === -1 ? PITCH.x0 : PITCH.x1;
    const dir = -side; // boxes extend inward
    ctx.strokeRect(Math.min(edge, edge + dir * 150), PITCH.cy - 150, 150, 300);
    ctx.strokeRect(Math.min(edge, edge + dir * 62), PITCH.cy - 84, 62, 168);
    ctx.beginPath();
    ctx.arc(edge + dir * 150, PITCH.cy, 72, side === -1 ? -0.93 : Math.PI - 0.93, side === -1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(edge + dir * 106, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs (quarter circles inside the pitch).
  const corners = [
    [PITCH.x0, PITCH.y0, 0, Math.PI / 2],
    [PITCH.x1, PITCH.y0, Math.PI / 2, Math.PI],
    [PITCH.x0, PITCH.y1, -Math.PI / 2, 0],
    [PITCH.x1, PITCH.y1, Math.PI, (Math.PI * 3) / 2],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, a0, a1);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const lineX = side === -1 ? PITCH.x0 : PITCH.x1;
    const outerX = lineX + side * -PITCH.goalDepth;
    const y0 = PITCH.cy - PITCH.goalHalf;
    const y1 = PITCH.cy + PITCH.goalHalf;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(lineX, outerX), y0, PITCH.goalDepth, y1 - y0);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let y = y0; y <= y1; y += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(lineX, outerX), y);
      ctx.lineTo(Math.max(lineX, outerX), y);
      ctx.stroke();
    }
    for (let x = Math.min(lineX, outerX); x <= Math.max(lineX, outerX); x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, y0);
    ctx.lineTo(outerX, y0);
    ctx.lineTo(outerX, y1);
    ctx.lineTo(lineX, y1);
    ctx.stroke();
  }
}

function drawPlayers(ctx, match) {
  const controlled = match.players.find((p) => p.id === match.controlledId);
  // Sort so the ball carrier draws on top.
  const ordered = [...match.players].sort((a, b) => (a === match.ball.owner ? 1 : 0) - (b === match.ball.owner ? 1 : 0));
  for (const p of ordered) {
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 5, PLAYER.radius, PLAYER.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring.
    if (p === controlled && match.screen === 'play') {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      // Stamina arc under the ring.
      ctx.strokeStyle = p.stamina < 25 ? '#ef4444' : '#4ade80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 11, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
      ctx.stroke();
      // "YOU" tag.
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', p.x, p.y - PLAYER.radius - 16);
    }
    // Shirt.
    ctx.fillStyle = p.team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.team.trim;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = p.team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.faceX * (PLAYER.radius + 3), p.y + p.faceY * (PLAYER.radius + 3));
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
    // Captain star for the forwards.
    if (p.role === 'FW') {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillText('★', p.x + PLAYER.radius - 2, p.y - PLAYER.radius + 2);
    }
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  // Motion trail on a fast ball.
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, ball.y - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  // The shadow stays on the grass and shrinks as the ball rises.
  const shrink = 1 - Math.min(0.55, ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL.radius * shrink, BALL.radius * 0.45 * shrink, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height.
  const by = ball.y - ball.z * 0.55;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, by - 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x - 5, by + 4, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 5, by + 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawAimLine(ctx, match) {
  const controlled = match.players.find((p) => p.id === match.controlledId);
  if (!controlled || match.ball.owner !== controlled) return;
  if (match.screen !== 'play' || match.phase !== 'play') return;
  const mouse = match.lastMouse;
  if (!mouse || !mouse.moved) return;
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(controlled.x, controlled.y);
  ctx.lineTo(mouse.x, mouse.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,209,102,0.9)';
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const w = 560;
  const h = 52;
  const x = (VIEW.width - w) / 2;
  const y = 6;
  const flashing = match.phase === 'goal' && Math.floor(match.phaseTimer * 6) % 2 === 0;
  ctx.fillStyle = flashing ? '#b91c1c' : 'rgba(15,23,42,0.92)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = flashing ? '#fca5a5' : '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillRect(x + 14, y + 12, 26, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER FOXES', x + 48, y + 18);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('EMB', x + 48, y + 38);
  // Away side.
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillRect(x + w - 40, y + 12, 26, 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('AZURE HERONS', x + w - 48, y + 18);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('AZU', x + w - 48, y + 38);
  // Score and clock, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${match.scoreHome}  :  ${match.scoreAway}`, VIEW.width / 2, y + 17);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${clockText(match)}'  ·  first to 3`, VIEW.width / 2, y + 40);
}

function drawStatusBar(ctx, match) {
  const controlled = match.players.find((p) => p.id === match.controlledId);
  if (!controlled || match.screen !== 'play') return;
  const w = 300;
  const h = 46;
  const x = 16;
  const y = VIEW.height - h - 10;
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`YOU · #${controlled.number} ${controlled.role} — stamina`, x + 12, y + 13);
  // Stamina bar.
  const bw = w - 24;
  ctx.fillStyle = '#334155';
  roundRect(ctx, x + 12, y + 26, bw, 9, 4);
  ctx.fill();
  ctx.fillStyle = controlled.stamina < 25 ? '#ef4444' : '#4ade80';
  if (controlled.stamina > 0) {
    roundRect(ctx, x + 12, y + 26, (bw * controlled.stamina) / 100, 9, 4);
    ctx.fill();
  }
  // Possession, bottom right.
  const text = match.ball.owner
    ? (match.ball.owner.team.key === 'home' ? '● Ember Foxes have the ball' : '● Azure Herons have the ball')
    : '○ Loose ball — chase it!';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(text, VIEW.width - 16, y + 23);
}

function drawConfetti(ctx, match) {
  for (const c of match.crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawBanner(ctx, match) {
  const banner = match.banner;
  if (!banner) return;
  const cx = VIEW.width / 2;
  const cy = 300;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(banner.text, cx, cy);
  ctx.shadowBlur = 0;
  if (banner.sub) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(banner.sub, cx, cy + 52);
  }
  ctx.restore();
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('KICKOFF VALLEY', VIEW.width / 2, 210);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Ember Foxes vs Azure Herons — a 90-minute arcade football match', VIEW.width / 2, 272);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '18px system-ui, sans-serif';
  const lines = [
    'Move with WASD or arrow keys · hold SHIFT to sprint (it costs stamina)',
    'SPACE passes to a teammate in the direction you aim · J shoots at goal',
    'Click the pitch to pass there · click inside the box to shoot at that spot',
    'K lunges in for a tackle when defending · Q switches player',
    'First to 3 goals wins, or the team ahead at 90:00 takes it.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 330 + i * 30));
  const pulse = 0.6 + 0.4 * Math.sin(match.crowd.time * 3);
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', VIEW.width / 2, 540);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(5,10,20,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 250);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`Ember Foxes ${match.scoreHome}  :  ${match.scoreAway} Azure Herons`, VIEW.width / 2, 320);
  const winner = match.winner === 'home' ? 'Ember Foxes take the valley!'
    : match.winner === 'away' ? 'Azure Herons take the valley!'
    : 'Honours even — a draw in the valley.';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(winner, VIEW.width / 2, 372);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER for a rematch', VIEW.width / 2, 430);
}

/** Draw one frame of the game. */
export function drawFrame(ctx, match) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawStands(ctx, match);
  drawPitch(ctx);
  drawGoals(ctx);
  drawAimLine(ctx, match);
  drawPlayers(ctx, match);
  drawBall(ctx, match);
  drawConfetti(ctx, match);
  drawScoreboard(ctx, match);
  drawStatusBar(ctx, match);
  drawBanner(ctx, match);
  if (match.screen === SCREEN_TITLE) drawTitle(ctx, match);
  if (match.screen === SCREEN_FULLTIME) drawFullTime(ctx, match);
}
