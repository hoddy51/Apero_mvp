# Apero MVP - Event Management Platform

A full-stack event management platform built with React, TypeScript, and Node.js.

## Features

- Event creation and management
- LINE integration for authentication and notifications
- Stripe payment processing
- User profiles and preferences
- Real-time updates

## Prerequisites

- Node.js 18+
- MySQL database
- pnpm package manager

## Setup

1. Install dependencies:

```bash
npx pnpm install
```

2. Configure environment variables:

Copy `.env.example` to `.env` and configure the required variables:

```bash
cp .env.example .env
```

Required environment variables:
- `VITE_APP_ID` - Application identifier
- `JWT_SECRET` - Secret key for JWT tokens
- `DATABASE_URL` - MySQL connection string

Optional environment variables:
- `LINE_CHANNEL_ID` - LINE Messaging API channel ID
- `LINE_CHANNEL_SECRET` - LINE Messaging API channel secret
- `LINE_LOGIN_CHANNEL_ID` - LINE Login channel ID
- `LINE_LOGIN_CHANNEL_SECRET` - LINE Login channel secret
- `STRIPE_SECRET_KEY` - Stripe API secret key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret

3. Set up the database:

```bash
npx pnpm db:push
```

## Development

Start the development server:

```bash
npx pnpm dev
```

The application will be available at `http://localhost:3000`

## Building

Build the application for production:

```bash
npx pnpm build
```

## Testing

Run tests:

```bash
npx pnpm test
```

Type check:

```bash
npx pnpm check
```

## Production

Start the production server:

```bash
npx pnpm start
```

## Project Structure

```
apero_mvp/
├── client/           # React frontend application
│   ├── src/         # Source code
│   └── public/      # Static assets
├── server/          # Node.js backend application
│   ├── _core/       # Core server modules
│   └── *.ts         # API endpoints and services
├── shared/          # Shared code between client and server
├── drizzle/         # Database migrations
└── dist/            # Built application
```

## Tech Stack

### Frontend
- React 19
- TypeScript
- Tailwind CSS
- Radix UI components
- TanStack Query
- tRPC client
- Wouter (routing)

### Backend
- Node.js
- Express
- tRPC
- Drizzle ORM
- MySQL
- Stripe
- LINE Messaging API
- JWT authentication

## License

MIT
