# InvenTree - Inventory Management System

## Overview

InvenTree is a full-stack inventory management web application. It provides a dashboard with analytics, inventory item tracking with categories and suppliers, stock movement recording, and role-based access control (admin vs staff). The app is built with a React frontend and Express backend, using PostgreSQL for data storage via Drizzle ORM.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Overall Structure

The project follows a monorepo layout with three main directories:

- **`client/`** — React single-page application (frontend)
- **`server/`** — Express API server (backend)
- **`shared/`** — Shared types, schemas, and API contract definitions used by both client and server

### Frontend Architecture

- **Framework**: React with TypeScript
- **Bundler**: Vite (with HMR in development via `server/vite.ts`)
- **Routing**: Wouter (lightweight client-side router)
- **State/Data Fetching**: TanStack React Query for server state management
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives with Tailwind CSS
- **Forms**: React Hook Form with Zod validation via `@hookform/resolvers`
- **Charts**: Recharts for dashboard analytics
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

Key frontend patterns:
- Protected routes via a `ProtectedRoute` wrapper component that checks auth state
- Layout shell with a sidebar navigation component
- Custom hooks (`use-auth.ts`, `use-inventory.ts`) encapsulate all API calls and React Query logic
- API contract from `shared/routes.ts` is used on the client for type-safe request/response validation

### Backend Architecture

- **Framework**: Express 5 on Node.js
- **Language**: TypeScript, run via `tsx` in development
- **Build**: esbuild for server bundling, Vite for client bundling (orchestrated by `script/build.ts`)
- **API Pattern**: RESTful JSON API under `/api/*` prefix
- **Authentication**: Passport.js with Local Strategy (username/password), session-based auth using `express-session`
- **Password Hashing**: Node.js `crypto.scrypt` with random salt
- **Session Storage**: MemoryStore (should be replaced with `connect-pg-simple` for production)
- **Static Serving**: In production, serves built client files from `dist/public`; in development, Vite middleware handles it

The server entry point (`server/index.ts`) sets up Express middleware, registers routes, and conditionally uses Vite dev server or static file serving.

### Shared Layer (`shared/`)

- **`schema.ts`**: Drizzle ORM table definitions and Zod insert schemas for all entities (users, items, categories, suppliers, stock_movements)
- **`routes.ts`**: API contract object defining method, path, input validation (Zod), and response schemas for every endpoint. This acts as a single source of truth used by both frontend and backend.

### Database

- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with `drizzle-zod` for automatic Zod schema generation from table definitions
- **Schema Management**: `drizzle-kit push` for applying schema changes (no migration files needed for development)
- **Connection**: `node-postgres` (pg) Pool, configured via `DATABASE_URL` environment variable
- **Tables**:
  - `users` — Authentication with role-based access (admin/staff)
  - `categories` — Item categories with dynamic custom fields stored as JSONB
  - `suppliers` — Vendor/supplier information
  - `items` — Inventory items with SKU, quantity, reorder level, category reference, supplier reference, and dynamic attributes (JSONB)
  - `stock_movements` — Records of stock in/out with quantity, reason, user, and item references

### Authentication & Authorization

- Session-based auth with Passport.js Local Strategy
- Passwords hashed with scrypt + random salt
- Role-based access: `admin` and `staff` roles
- Admin-only operations (e.g., creating/updating/deleting items, categories, suppliers, and users) are checked server-side
- Admin cannot delete their own account (server-side + UI prevention)
- User Management page (/users) is admin-only (sidebar link conditionally rendered)
- Frontend redirects unauthenticated users to `/auth` page

### Key Scripts

- `npm run dev` — Start development server with Vite HMR
- `npm run build` — Build client (Vite) and server (esbuild) for production
- `npm start` — Run production build
- `npm run db:push` — Push Drizzle schema to database

## External Dependencies

### Database
- **PostgreSQL** — Primary data store, required via `DATABASE_URL` environment variable

### Key NPM Packages
- **drizzle-orm** + **drizzle-kit** — ORM and schema management
- **express** — HTTP server framework
- **passport** + **passport-local** — Authentication
- **@tanstack/react-query** — Server state management on frontend
- **recharts** — Dashboard charts
- **shadcn/ui** (Radix UI + Tailwind CSS) — UI component library
- **zod** — Runtime validation shared between client and server
- **react-hook-form** — Form state management
- **wouter** — Client-side routing
- **date-fns** — Date formatting

### Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (required)
- `SESSION_SECRET` — Session encryption key (falls back to a default in development)

### Replit-Specific Integrations
- `@replit/vite-plugin-runtime-error-modal` — Error overlay in development
- `@replit/vite-plugin-cartographer` — Dev tooling (conditionally loaded)
- `@replit/vite-plugin-dev-banner` — Dev environment banner (conditionally loaded)