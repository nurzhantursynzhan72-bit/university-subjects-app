# University Subjects App (Тақырып №19 — Университет пәндері тізімі)

Интерактивті веб-қосымша: Frontend (HTML/CSS/JS) + Backend (Node.js HTTP server) + API (fetch) + EventEmitter + JSON.

## Функциялар
- Пәндер тізімін көру (GET /api/subjects)
- Жаңа пән қосу (POST /api/subjects)
- Пәнді өшіру (DELETE /api/subjects/:id)
- Health route (GET /api/health)
- Деректер `data/subjects.json` файлына сақталады ✅

## EventEmitter қайда қолданылды?
`events.js`:
- `subjectAdded` — пән қосылғанда лог
- `subjectDeleted` — пән өшірілгенде лог
- `requestLogged` — әр сұраныс лог
- `errorOccurred` — қате болғанда лог
- `dataSaved` — файлға жазылғанда лог

## Іске қосу
```bash
cd university-subjects-app
npm start
```

Браузер:
- http://localhost:3000