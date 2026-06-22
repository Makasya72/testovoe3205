## Стек

- Backend: Node.js, TypeScript, NestJS
- Frontend: React, TypeScript, Vite, Zustand
- Хранение данных: in-memory
- Docker: `Dockerfile` для backend/frontend и `docker-compose.yml`

## Функциональность

- `POST /api/jobs` создает задание и запускает фоновую обработку URL.
- `GET /api/jobs` возвращает список заданий со статусом и статистикой.
- `GET /api/jobs/:id` возвращает детали задания и статус каждого URL.
- `DELETE /api/jobs/:id` отменяет задание и помечает не начатые URL как `cancelled`.
- Для каждого URL выполняется HTTP `HEAD`-запрос.
- Перед сохранением результата применяется случайная задержка от 0 до 10 секунд.
- На одно задание выполняется не больше 5 одновременных `HEAD`-запросов.
- Несколько заданий могут обрабатываться одновременно.
- Frontend позволяет создать задание, выбрать активное, смотреть прогресс, получать обновления через polling и отменять задание.

## Инструкция по запуску

Требуется Node.js 20+.

```bash
npm install
npm run dev
```

После запуска:

- Web: `http://localhost:5173`
- API: `http://localhost:3000/api`

Запуск через Docker:

```bash
docker compose up --build
```

После запуска через Docker:

- Web: `http://localhost:8080`
- API: `http://localhost:3000/api`


