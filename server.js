const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const DATA_FILE = path.join(__dirname, 'data.json');

const CONFIG = {
  totalNumbers: 50,
  maxPerPerson: 999,
  title: '🎄 Новогодняя лотерея 2026'
};

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return { participants: [] };
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.get('/api/taken', (req, res) => {
  const data = loadData();
  const taken = data.participants.flatMap(p => p.numbers);
  res.json({ taken, config: CONFIG });
});

app.post('/api/book', (req, res) => {
  const { firstName, lastName, numbers } = req.body;
  if (!firstName || !lastName || !Array.isArray(numbers) || numbers.length === 0) {
    return res.status(400).json({ error: 'Заполните имя и выберите номера' });
  }
  const data = loadData();
  const taken = data.participants.flatMap(p => p.numbers);
  const conflict = numbers.find(n => taken.includes(n));
  if (conflict) return res.status(400).json({ error: `Номер ${conflict} уже занят` });

  const fullName = `${firstName.trim()} ${lastName.trim()}`.toLowerCase();
  if (data.participants.some(p => `${p.firstName} ${p.lastName}`.toLowerCase() === fullName)) {
    return res.status(400).json({ error: 'Вы уже участвуете в лотерее' });
  }

  data.participants.push({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    numbers,
    time: new Date().toISOString()
  });
  saveData(data);
  res.json({ ok: true, numbers });
});

app.get('/api/participants', (req, res) => {
  res.json(loadData().participants);
});

app.get('/admin', (req, res) => {
  const data = loadData();
  let html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>🎄 Админка лотереи</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; background: #1a1a2e; color: #fff; padding: 20px; margin: 0; }
  h1 { color: #ffd700; text-align: center; text-shadow: 0 0 20px rgba(255,215,0,0.5); }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; background: rgba(255,255,255,0.05); border-radius: 10px; overflow: hidden; }
  th, td { padding: 12px 15px; text-align: left; border-bottom: 1px solid rgba(255,255,255,0.1); }
  th { background: #c41e3a; color: white; }
  tr:hover { background: rgba(255,215,0,0.1); }
  .numbers { color: #ffd700; font-weight: bold; }
  .count { text-align: center; font-size: 1.3em; color: #2e8b57; margin: 20px 0; }
  .btn { display: inline-block; padding: 12px 24px; background: #2e8b57; color: white; text-decoration: none; border-radius: 8px; margin: 5px; font-weight: bold; transition: all 0.2s; }
  .btn:hover { transform: translateY(-2px); box-shadow: 0 4px 15px rgba(46,139,87,0.5); }
  .btn-winner { background: #c41e3a; }
  .btn-winner:hover { box-shadow: 0 4px 15px rgba(196,30,58,0.5); }
  .actions { text-align: center; margin: 20px 0; }
</style>
</head>
<body>
<h1>🎄 Админка лотереи</h1>
<p class="count">Всего участников: ${data.participants.length}</p>
<div class="actions">
  <a class="btn btn-winner" href="/api/winner">🎲 Разыграть победителя</a>
  <a class="btn" href="/">🏠 На главную</a>
</div>
<table>
  <tr><th>№</th><th>Имя</th><th>Фамилия</th><th>Номера</th><th>Время</th></tr>`;

  data.participants.forEach((p, i) => {
    html += `<tr>
      <td>${i + 1}</td>
      <td>${p.firstName}</td>
      <td>${p.lastName}</td>
      <td class="numbers">${p.numbers.join(', ')}</td>
      <td>${new Date(p.time).toLocaleString('ru-RU')}</td>
    </tr>`;
  });

  html += `</table></body></html>`;
  res.send(html);
});

app.get('/api/winner', (req, res) => {
  const data = loadData();
  if (data.participants.length === 0) return res.json({ winner: null });
  const winner = data.participants[Math.floor(Math.random() * data.participants.length)];
  res.json({ winner });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`🎅 Лотерея работает на порту ${PORT}`));
