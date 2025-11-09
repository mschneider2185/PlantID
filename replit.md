# Plant Identification App

## Overview

A photo-based plant identification application that leverages AI (OpenAI's GPT-4 Vision) to analyze plant images and provide comprehensive care information. Users can capture or upload plant photos to receive instant identification along with detailed care instructions, soil requirements, and companion planting recommendations. The app features a clean, mobile-first interface with a history view for tracking previously identified plants.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR and optimized production builds
- Wouter for lightweight client-side routing (alternative to React Router)
- Single-page application (SPA) architecture with file-based route organization

**State Management & Data Fetching**
- TanStack Query (React Query) for server state management, caching, and data synchronization
- Query client configured with aggressive caching (`staleTime: Infinity`) to minimize unnecessary refetches
- Custom query functions with 401 handling for unauthenticated requests
- No global state management library - relies on React Query and local component state

**UI Component Library**
- Shadcn UI (New York style) with Radix UI primitives for accessible, unstyled components
- Tailwind CSS for utility-first styling with custom design tokens
- Custom CSS variables for theming (light/dark mode support via class-based dark mode)
- Component aliases configured for clean imports (`@/components`, `@/lib`, etc.)

**Design System**
- Typography: Inter for UI elements, Lora for plant names (warmth and readability)
- Spacing system based on Tailwind units (3, 4, 6, 8, 12) for consistent rhythm
- Photo-first approach with generous image displays and card-based layouts
- Mobile-optimized with touch-friendly tap targets and responsive breakpoints

### Backend Architecture

**Server Framework**
- Express.js server with TypeScript for API endpoints
- ESM module system throughout the codebase
- Custom middleware for request logging, JSON parsing, and raw body capture
- Vite integration in development mode for seamless HMR and SSR capabilities

**API Design**
- RESTful API structure with `/api` prefix for all endpoints
- File upload handling via Multer (memory storage for processing before external storage)
- Primary endpoints:
  - `POST /api/analyze-plant` - Accepts image uploads, processes via OpenAI Vision API
  - `GET /api/plants` - Retrieves all plant identifications
  - `GET /api/plants/:id` - Retrieves single plant by ID

**Data Storage Strategy**
- In-memory storage implementation (`MemStorage`) as the current data layer
- Interface-based storage abstraction (`IStorage`) allows easy swapping to persistent database
- Schema defined with Drizzle ORM and Zod for validation
- PostgreSQL schema ready for migration (via `@neondatabase/serverless` and `drizzle-orm`)
- Plant identification data structure includes: common/scientific names, difficulty, care instructions, soil info, companion plants

**Rationale for In-Memory Storage**
- Simplifies initial development and deployment
- No database setup required for prototyping
- Clear migration path via interface pattern when persistent storage is needed
- Schema already defined for easy database integration

### External Dependencies

**AI/ML Services**
- **OpenAI API (GPT-4 Vision)**: Core plant identification engine
  - Analyzes uploaded plant images
  - Extracts structured JSON data (plant name, care requirements, companion plants)
  - Provides detailed care instructions (watering, sunlight, temperature, humidity)
  - Generates soil composition and pH recommendations

**Database (Configured but not actively used)**
- **Neon Serverless Postgres**: PostgreSQL database ready for integration
  - Drizzle ORM configured for schema management and migrations
  - Connection pooling via `@neondatabase/serverless`
  - Schema includes JSONB fields for flexible care data storage
  - Migration system configured via `drizzle-kit`

**UI Component Libraries**
- **Radix UI**: Complete suite of accessible, unstyled component primitives
  - Dialog, Dropdown, Toast, Accordion, and 20+ other components
  - Handles accessibility, keyboard navigation, and focus management
- **Shadcn UI**: Pre-styled component recipes built on Radix primitives
- **Lucide React**: Icon library for consistent iconography

**Build & Development Tools**
- **Vite**: Fast development server and build tool with plugin ecosystem
- **TypeScript**: Type safety across frontend and backend
- **Tailwind CSS**: Utility-first CSS framework with custom configuration
- **PostCSS & Autoprefixer**: CSS processing pipeline

**Form Handling & Validation**
- **React Hook Form**: Performant form state management
- **Zod**: Schema validation library integrated with Drizzle ORM
- `@hookform/resolvers` for Zod integration with React Hook Form

**Image Processing**
- **Multer**: Multipart form data handling for file uploads
- Base64 encoding for image transmission to OpenAI API
- In-memory buffer processing (no disk writes required)

**Session Management (Configured)**
- `connect-pg-simple`: PostgreSQL session store (ready for authentication features)

**Deployment Considerations**
- Environment variable required: `OPENAI_API_KEY` for AI functionality
- Optional: `DATABASE_URL` when migrating from in-memory to persistent storage
- Build outputs to `dist/` with separate public assets directory
- Production server runs compiled ESM bundle