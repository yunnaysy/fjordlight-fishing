// Drawn tackle: the rod, reel, line spool and lure icons for the equipment showroom and HUD.
// Each is vector art on a local 120 x 64 plate, with the grade changing material and geometry.

const METAL = ['#8E9AA0', '#B7C3C8', '#D7E2E6'];
const BRASS = ['#A78A57', '#B99A64', '#D1B47D'];

function rodIcon(ctx, grade) {
  const accent = grade === 0 ? '#7E6A4C' : grade === 1 ? '#A98A5E' : '#3F5B66';
  ctx.save();
  ctx.lineCap = 'round';
  // handle and reel seat
  ctx.strokeStyle = '#232A2E';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-52, 24);
  ctx.lineTo(-30, 18);
  ctx.stroke();
  ctx.strokeStyle = BRASS[grade];
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-50 + i * 5, 23 - i * 1.5);
    ctx.lineTo(-48 + i * 5, 16 - i * 1.5);
    ctx.stroke();
  }
  // blank, longer and lighter with grade
  const tip = grade === 0 ? 34 : grade === 1 ? 42 : 48;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.8 - grade * 0.25;
  ctx.beginPath();
  ctx.moveTo(-32, 17);
  ctx.quadraticCurveTo(4, 8, tip, -27);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-30, 15);
  ctx.quadraticCurveTo(5, 6, tip - 2, -26);
  ctx.stroke();
  // guides
  ctx.strokeStyle = METAL[grade];
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    const u = 0.22 + i * 0.22;
    const x = -32 + (tip + 32) * u;
    const y = 17 - 44 * u * u * 0.9;
    ctx.beginPath();
    ctx.arc(x, y + 1.5, 2.6 - i * 0.35, -0.4, 2.6);
    ctx.stroke();
  }
  // reel hanging under the seat
  ctx.fillStyle = METAL[grade];
  ctx.beginPath();
  ctx.arc(-18, 20, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#102F3B';
  ctx.beginPath();
  ctx.arc(-18, 20, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = BRASS[grade];
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-12, 22);
  ctx.lineTo(-6, 26);
  ctx.stroke();
  ctx.restore();
}

function reelIcon(ctx, grade) {
  ctx.save();
  ctx.translate(0, 1);
  ctx.fillStyle = '#1C2A30';
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(-7, -8, 2, 0, 0, 22);
  g.addColorStop(0, METAL[grade]);
  g.addColorStop(1, '#27343A');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = BRASS[grade];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.40)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, 6 + i * 2.4, -2.5, 0.4);
    ctx.stroke();
  }
  // crank and knob
  ctx.strokeStyle = METAL[grade];
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(25, 16);
  ctx.stroke();
  ctx.fillStyle = BRASS[grade];
  ctx.beginPath();
  ctx.arc(27, 17, 4, 0, Math.PI * 2);
  ctx.fill();
  // drag star
  ctx.fillStyle = BRASS[grade];
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const r = i % 2 ? 4 : 7;
    ctx.lineTo(-14 + Math.cos(a) * r - 4, 10 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function lineIcon(ctx, grade) {
  ctx.save();
  ctx.translate(-2, 1);
  // spool flanges
  ctx.fillStyle = '#1C2A30';
  ctx.beginPath();
  ctx.ellipse(-18, 0, 8, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(18, 0, 8, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = METAL[grade];
  ctx.beginPath();
  ctx.ellipse(-18, 0, 4.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // wound line body
  ctx.fillStyle = grade === 0 ? '#6D7F75' : grade === 1 ? '#5F7C88' : '#7C97A3';
  ctx.beginPath();
  ctx.rect(-15, -17, 30, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.8;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.ellipse(0, i * 3.7, 15, 3.4, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle = BRASS[grade];
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -18);
  ctx.bezierCurveTo(26, -22, 34, 4, 42, -6);
  ctx.stroke();
  ctx.fillStyle = BRASS[grade];
  ctx.beginPath();
  ctx.arc(-18, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function lureIcon(ctx, grade) {
  ctx.save();
  ctx.translate(0, 1);
  const metal = grade === 0 ? ['#C9D4D8', '#7E8C91'] : grade === 1 ? ['#B99A64', '#6E5E40'] : ['#9FD8D0', '#3D7D78'];
  if (grade === 1) {
    // weighted jig: elongated head and skirt
    const g = ctx.createLinearGradient(-18, -10, 20, 12);
    g.addColorStop(0, metal[0]);
    g.addColorStop(1, metal[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.quadraticCurveTo(-8, -14, 13, -8);
    ctx.quadraticCurveTo(23, -3, 14, 6);
    ctx.quadraticCurveTo(-4, 13, -26, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#102F3B';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(8, -3 + i * 2.4);
      ctx.lineTo(20, -7 + i * 3.2);
      ctx.stroke();
    }
  } else if (grade === 2) {
    // deep glow: glowing teardrop with a halo
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    halo.addColorStop(0, 'rgba(150,255,232,0.34)');
    halo.addColorStop(1, 'rgba(150,255,232,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(-18, -10, 18, 12);
    g.addColorStop(0, metal[0]);
    g.addColorStop(1, metal[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-8, -14, 14, -5);
    ctx.quadraticCurveTo(24, 0, 12, 8);
    ctx.quadraticCurveTo(-6, 12, -22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFF7EF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, -1);
    ctx.quadraticCurveTo(0, -7, 12, -1);
    ctx.stroke();
  } else {
    // silver spoon: a shining oval blade
    const g = ctx.createLinearGradient(-20, -12, 20, 12);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, metal[0]);
    g.addColorStop(1, metal[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 21, 10, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-4, -2, 13, 4.5, -0.22, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }
  // eye + hook, shared
  ctx.fillStyle = '#B99A64';
  ctx.beginPath();
  ctx.arc(-22, -1, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C9D4D8';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, 1);
  ctx.quadraticCurveTo(-30, 12, -18, 15);
  ctx.quadraticCurveTo(-10, 16, -11, 9);
  ctx.stroke();
  ctx.restore();
}

/** Draw one piece of tackle centred at (x, y). `grade` is 0..2. */
export function drawTackle(ctx, track, grade, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (track === 'rod') rodIcon(ctx, grade);
  else if (track === 'reel') reelIcon(ctx, grade);
  else if (track === 'line') lineIcon(ctx, grade);
  else lureIcon(ctx, grade);
  ctx.restore();
}
