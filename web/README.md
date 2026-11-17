# ContraDB on Next.js

This directory is the Next.js port of ContraDB. While the port is in
progress the Rails app in the parent directory keeps working, and both
apps read and write the same Postgres database.

## Setup

Use the Node version in `.nvmrc`, then:

```
npm install
cp .env.example .env.local   # then edit
npm run dev -- --port 3001   # Rails keeps port 3000
```

## Checks

```
npm test         # unit tests
npm run lint
npm run build
```
