# Overview

This is a Solana token monitoring application designed to track new token pools and assess their risk levels. The system continuously monitors the Solana blockchain for newly created token pools, evaluates them using external services like RugCheck, and presents real-time analytics through a comprehensive dashboard. The application helps users identify potentially risky tokens by analyzing market data, liquidity metrics, and risk scores.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Full-Stack Architecture
The application uses a modern full-stack architecture with separate client and server components:
- **Frontend**: React with TypeScript, using Vite for development and building
- **Backend**: Express.js server with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for schema management and queries
- **Real-time Communication**: WebSocket integration for live updates

## Frontend Architecture
Built with React 18 and modern tooling:
- **UI Framework**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom design tokens and dark theme support
- **State Management**: TanStack Query for server state and caching
- **Routing**: Wouter for lightweight client-side routing
- **Charts**: Chart.js for data visualization and analytics
- **Real-time Updates**: Custom WebSocket hook for live data streaming

## Backend Services Architecture
Modular service-oriented design with specialized components:
- **Token Monitoring**: SolanaMonitor service tracks new token pools and pool creation events
- **Risk Assessment**: RugCheckService integrates with RugCheck API for token risk scoring
- **Market Data**: MarketDataService aggregates data from Jupiter and Raydium APIs
- **WebSocket Service**: Handles real-time communication with frontend clients
- **Storage Layer**: Abstracted storage interface supporting both memory and database backends

## Database Schema Design
PostgreSQL database with three core tables:
- **Tokens**: Stores token metadata, risk scores, market metrics, and trading data
- **System Status**: Tracks API health, rate limits, and service monitoring
- **Users**: Basic user management (prepared for future authentication)

The schema uses Drizzle ORM with Zod validation for type safety and data integrity.

## Real-time Data Pipeline
Event-driven architecture for live monitoring:
- Solana blockchain event listening for new pool creation
- Automatic risk assessment triggered by new token detection
- WebSocket broadcasting of updates to connected clients
- Scheduled background jobs for periodic data refresh

## API Rate Limiting Strategy
Implements intelligent rate limiting across multiple external services:
- RugCheck API: 5,000 requests/day with automatic fallback
- Jupiter API: 1,000 requests/day with request counting
- Raydium API: 2,000 requests/day with health monitoring
- System status tracking for each service with latency monitoring

# External Dependencies

## Blockchain Infrastructure
- **Solana Web3.js**: Primary interface for Solana blockchain interaction and RPC calls
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Solana RPC**: Mainnet connection for real-time blockchain data access

## Third-Party APIs
- **RugCheck API**: Token risk assessment and security analysis service
- **Jupiter API**: DEX aggregator for token price and liquidity data
- **Raydium API**: AMM protocol integration for pool and trading metrics

## Development and Deployment
- **Drizzle Kit**: Database migrations and schema management tooling
- **Vite**: Frontend build tool with hot module replacement and optimization
- **Express Session Storage**: PostgreSQL session management with connect-pg-simple

## UI and Visualization
- **Radix UI Primitives**: Accessible component library for complex interactions
- **Chart.js**: Canvas-based charting library for risk analysis visualizations
- **Tailwind CSS**: Utility-first styling with custom design system integration

## Monitoring and Quality
- **Axios**: HTTP client with interceptors for API request management
- **Node-cron**: Scheduled task execution for background data processing
- **WebSocket (ws)**: Real-time bidirectional communication infrastructure