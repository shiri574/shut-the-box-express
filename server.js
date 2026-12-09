const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

const BEST_FILE = path.join(__dirname, 'best.json');

// best = LOWEST remaining score so far (null = no game finished yet)
function readBest() {
  try {
    const v = JSON.parse(fs.readFileSync(BEST_FILE, 'utf8')).lowest;
    return Number.isInteger(v) ? v : null;
  } catch (err) {
    return null; // no file yet
  }
}

app.use(express.json());

// serve the front-end from /public
app.use(express.static(path.join(__dirname, 'public')));

// roll two dice
app.get('/api/roll', (req, res) => {
  const die = () => 1 + Math.floor(Math.random() * 6);
  res.json({ d1: die(), d2: die() });
});

// lowest score so far (score = sum of the tiles left open, 0 = box shut)
app.get('/api/best', (req, res) => {
  res.json({ best: readBest() });
});

app.post('/api/best', (req, res) => {
  const score = Number(req.body.score);
  let best = readBest();
  if (Number.isInteger(score) && score >= 0 && score <= 78 && (best === null || score < best)) {
    best = score;
    fs.writeFileSync(BEST_FILE, JSON.stringify({ lowest: best }));
  }
  res.json({ best });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Shut the Box running at http://localhost:${PORT}`);
  });
}

module.exports = app; 
