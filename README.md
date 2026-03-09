# ECharts -> ImgBB URL Service

Node.js service that:

1. receives ECharts option data through API
2. renders chart image server-side
3. uploads image to ImgBB
4. returns public image URL

## Requirements

- Node.js `22.17.0`
- ImgBB API key

## Setup

```bash
npm install
cp .env.example .env
```

Set `IMGBB_API_KEY` in `.env`.

## Run

```bash
npm start
```

Server default URL: `http://localhost:3000`

## API

### Health Check

- `GET /health`

### Render and Upload

- `POST /api/echarts/render`
- `Content-Type: application/json`

Request body:

```json
{
  "width": 1000,
  "height": 600,
  "fileName": "sales-chart",
  "expiration": 3600,
  "option": {
    "title": { "text": "Sales" },
    "tooltip": {},
    "xAxis": { "type": "category", "data": ["Mon", "Tue", "Wed"] },
    "yAxis": { "type": "value" },
    "series": [{ "type": "bar", "data": [120, 200, 150] }]
  }
}
```

Notes:

- `option` is required
- `width/height` range: `100` to `4000`
- `expiration` optional, range: `60` to `15552000` (seconds)

Success response example:

```json
{
  "success": true,
  "url": "https://i.ibb.co/xxx/xxxx.png",
  "displayUrl": "https://i.ibb.co/xxx/xxxx.png",
  "deleteUrl": "https://ibb.co/xxxx/delete/xxxx",
  "mime": "image/png",
  "width": 1000,
  "height": 600,
  "sizeBytes": 48723
}
```
