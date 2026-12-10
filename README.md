# DIS TCM

Tasks and Customer Management MVP for Dynamic InduTechno Solutions.

## Features

- Dashboard with open, overdue and escalated tasks
- Customer directory with search and segment filtering
- Customer creation with duplicate email/phone detection
- Task creation and status updates
- Operational task workflow foundations
- Local Express API with persistent JSON data
- Secure login with persistent bearer sessions
- Responsive modern login and authenticated workspace UI

## Run locally

```powershell
npm install
npm start
```

Open `http://127.0.0.1:5173/`. The API runs on `http://127.0.0.1:3001`.

## Demo login

- Email: `admin@dis.co.ke`
- Password: `Admin123!`

The demo account is intended for local development. Replace it with a production
identity provider or a database-backed account system before deployment.

## Validation

```powershell
npm run lint
npm run build
```
