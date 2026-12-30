# TaskFlow

A responsive single-page To-Do app built with React, Vite and Tailwind CSS v4.

## Features

- Create, edit, complete and delete tasks with a due date/time and priority.
- Search and filter tasks by status or priority.
- Auto-saving task and settings storage via `localStorage`.
- Toast notifications with the required add, update and completion feedback.
- Due and overdue reminders checked every 30 seconds, with optional browser notifications.
- Light and dark themes, animation toggle, clear-completed and reset-data controls.
- Productivity dashboard with totals, completion rate, progress, status and priority breakdowns.
- Slide-in cards, hover lift, completion pulse and delete collapse animations.

## Getting started

The Vite app is in this `todo` directory. The API lives in `todo/server` and requires MongoDB plus a configured single-user sign-in.

1. Copy `server/.env.example` to `server/.env` and replace the example values with your MongoDB connection string, your own login email and password, and a long random `TODO_AUTH_SECRET`. Do not commit `server/.env`.
2. Start the API from this directory:

```bash
npm run server:dev
```

3. In a second terminal, start the Vite app from this directory:

```bash
npm run dev
```

Open the local URL printed by Vite.

Without all three `TODO_LOGIN_EMAIL`, `TODO_LOGIN_PASSWORD`, and `TODO_AUTH_SECRET` values, the login screen explains the missing configuration and task endpoints remain protected. This project has no user registration or password reset flow; it supports one account configured by the operator. The signed-in browser session expires after 12 hours.

## Scripts

```bash
npm run dev      # Start the development server
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build
npm run lint     # Run ESLint
```

## Browser notifications

Browser notifications require permission and work on `localhost` or an HTTPS origin. In-app banners
and due reminders continue to work without native notification access.

## Data

Task data is stored under `taskflow.tasks.v1` and settings under `taskflow.settings.v1`. Reminder
history uses session storage under `taskflow.notified.v1`.
