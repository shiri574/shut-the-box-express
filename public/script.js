const TILE_COUNT = 12;
const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const tilesEl = document.getElementById('tiles');
const scoreEl = document.getElementById('score');
const sumEl = document.getElementById('sum');
const bestEl = document.getElementById('best');
const msgEl = document.getElementById('message');
const rollBtn = document.getElementById('roll');
const backBtn = document.getElementById('back');
const newBtn = document.getElementById('newgame');
const dieEls = [document.getElementById('die1'), document.getElementById('die2')];

let bestScore = null; // lowest remaining score, null = none yet
let closed, selected, history, target, dice, rolled, gameOver;

function newGame() {
  closed = Array(TILE_COUNT + 1).fill(false); // index 1..12
  selected = [];
  history = [];
  target = 0;
  dice = [0, 0];
  rolled = false;
  gameOver = false;
  msgEl.textContent = '';
  render();
}

const total = (arr) => arr.reduce((a, b) => a + b, 0);

function openSum() {
  let s = 0;
  for (let i = 1; i <= TILE_COUNT; i++) if (!closed[i]) s += i;
  return s;
}

// can the open tiles (from 'from' upward) add up to t?
function canMake(t, from = 1) {
  if (t === 0) return true;
  for (let i = from; i <= TILE_COUNT && i <= t; i++) {
    if (!closed[i] && canMake(t - i, i + 1)) return true;
  }
  return false;
}

async function roll() {
  if (gameOver || rolled) return;
  rollBtn.disabled = true;
  try {
    const res = await fetch('/api/roll');
    const { d1, d2 } = await res.json();
    dice = [d1, d2];
  } catch (err) {
    msgEl.textContent = 'Could not reach the server.';
    rollBtn.disabled = false;
    return;
  }
  target = dice[0] + dice[1];
  selected = [];
  rolled = true;
  msgEl.textContent = '';
  render();
  if (!canMake(target)) endGame();
}

function tileClick(n) {
  if (!rolled || gameOver || closed[n]) return;

  if (selected.includes(n)) {
    selected = selected.filter((x) => x !== n);
  } else {
    if (total(selected) + n > target) return; // would go over the roll
    selected.push(n);
  }

  if (total(selected) === target) {
    history.push({ tiles: [...selected], target, dice: [...dice] });
    selected.forEach((x) => (closed[x] = true));
    selected = [];
    rolled = false;
    render();
    if (openSum() === 0) endGame();
    return;
  }
  render();
}

// BACK: un-pick the last selected tile, otherwise undo the last closed move
function back() {
  if (selected.length > 0) {
    selected.pop();
  } else if (history.length > 0) {
    const m = history.pop();
    m.tiles.forEach((t) => (closed[t] = false));
    target = m.target;
    dice = m.dice;
    rolled = true;
    gameOver = false;
    msgEl.textContent = '';
  }
  render();
}

async function loadBest() {
  try {
    const res = await fetch('/api/best');
    bestScore = (await res.json()).best;
  } catch (err) {}
  showBest();
}

function showBest() {
  bestEl.textContent = `Best: ${bestScore === null ? '-' : bestScore}`;
}

async function saveBest(score) {
  try {
    const res = await fetch('/api/best', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score }),
    });
    const prev = bestScore;
    bestScore = (await res.json()).best;
    showBest();
    return prev === null || bestScore < prev;
  } catch (err) {
    return false;
  }
}

async function endGame() {
  gameOver = true;
  rolled = false;
  const score = openSum();
  if (score === 0) {
    msgEl.className = 'message win';
    msgEl.textContent = 'You shut the box! Score: 0';
  } else {
    msgEl.className = 'message';
    msgEl.textContent = `No more moves. Your score: ${score}`;
  }
  render();

  const isNew = await saveBest(score);
  if (isNew) msgEl.textContent += '  New best!';
}

function drawDie(el, value) {
  el.innerHTML = '';
  el.classList.toggle('hidden', value === 0);
  for (let i = 0; i < 9; i++) {
    const p = document.createElement('span');
    p.className = 'pip' + (value && PIPS[value].includes(i) ? ' on' : '');
    el.appendChild(p);
  }
}

function render() {
  tilesEl.innerHTML = '';
  for (let n = 1; n <= TILE_COUNT; n++) {
    const b = document.createElement('button');
    b.className = 'tile';
    if (closed[n]) b.classList.add('closed');
    else if (selected.includes(n)) b.classList.add('selected');
    if (!rolled) b.classList.add('waiting');
    b.textContent = n;
    b.addEventListener('click', () => tileClick(n));
    tilesEl.appendChild(b);
  }

  scoreEl.textContent = openSum();
  sumEl.textContent = target > 0 ? target : '';
  drawDie(dieEls[0], dice[0]);
  drawDie(dieEls[1], dice[1]);
  rollBtn.disabled = rolled || gameOver;
}

rollBtn.addEventListener('click', roll);
backBtn.addEventListener('click', back);
newBtn.addEventListener('click', newGame);

loadBest();
newGame();
