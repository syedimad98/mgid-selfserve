# AdBliss MGID Platform – Backend

Standalone Node.js/Express/MongoDB backend for **AdBliss MGID Platform**, integrating with the official **MGID Ads API v2.0** (`https://api.mgid.com`).

> **Note:** This application is completely separate from AdBliss SelfServe (Taboola) and does not share models, databases, routes, or business logic with it.

## Architecture

- **Runtime:** Node.js (ES Modules) + Express.js
- **Database:** MongoDB + Mongoose (`adbliss_mgid`)
- **Validation:** Zod (`src/config/env.js`, `src/validators/*`)
- **External API:** Axios via a single shared `MgidApiClient` (`src/services/mgid/mgidApiClient.js`)
- **Security:** Helmet, CORS, `express-rate-limit`, bcrypt password hashing, JWT authentication, AES-256-GCM encryption at rest for MGID API tokens

## Prerequisites

- Node.js 20+
- MongoDB 6+ running locally or remotely

## Installation & Setup

```bash
cd mgid-backend
npm install
cp .env.example .env
```

Generate a 32-byte hex `ENCRYPTION_KEY` and a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Environment Variables (`.env.example`)

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP server port | `5003` |
| `NODE_ENV` | `development` \| `test` \| `production` | `development` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:5175` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/adbliss_mgid` |
| `JWT_SECRET` | Secret for signing app JWTs (min 16 chars) | — |
| `JWT_EXPIRES_IN` | JWT expiration | `7d` |
| `MGID_BASE_URL` | MGID Ads API base URL | `https://api.mgid.com` |
| `MGID_API_TOKEN` | Optional default MGID Bearer token | `""` |
| `MGID_CLIENT_ID` | Optional default MGID numeric Client ID | `""` |
| `MGID_API_TIMEOUT_MS` | MGID HTTP timeout in ms | `30000` |
| `ENCRYPTION_KEY` | 64-char hex AES-256-GCM key | — |

## Development Commands

```bash
npm run dev     # Start with --watch
npm start       # Start production server
npm test        # Run Vitest suite (mocked MGID HTTP, no live credentials needed)
```

## Authentication Flow

1. `POST /api/auth/register` — Register user (bcrypt hash) and receive JWT.
2. `POST /api/auth/login` — Authenticate and receive JWT.
3. `GET /api/auth/me` — Retrieve current user (requires `Authorization: Bearer <jwt>`).
4. `POST /api/auth/logout` — Stateless JWT logout acknowledgement.

## Backend API Endpoints

### Accounts (`/api/accounts`, JWT required)
- `POST /api/accounts/credentials` — Save/update encrypted MGID `clientId` and `apiToken`
- `POST /api/accounts/test-connection` — Verify connectivity via `GET /v2/ads/account/{clientId}/campaigns`
- `GET /api/accounts/status` — Get connection status (never returns raw token)
- `GET /api/accounts/campaigns` — List account campaigns

### Campaigns (`/api/campaigns`, JWT required)
- `GET /api/campaigns` — List campaigns
- `POST /api/campaigns` — Create campaign (`product`, `push`, `content`, `search_feed`)
- `GET /api/campaigns/:campaignId` — Get campaign details
- `PATCH /api/campaigns/:campaignId` — Update campaign
- `DELETE /api/campaigns/:campaignId` — Delete campaign
- `PATCH /api/campaigns/:campaignId/status` — Activate/pause campaign
- `GET /api/campaigns/:campaignId/statistics` — Campaign daily statistics

### Media & Teasers (`/api/media`, `/api/teasers`, JWT required)
- `POST /api/media` — Upload media by URL (`POST /v2/ads/account/{clientId}/media`)
- `GET /api/teasers` — List teasers
- `POST /api/teasers` — Create teaser (verifies campaign, uploads `mediaUrl` if provided, creates teaser, saves local sync record)
- `GET /api/teasers/:teaserId` — Get teaser
- `PATCH /api/teasers/:teaserId` — Update `priceOfClick` (per OpenAPI `PatchTeaserInputModel`)
- `DELETE /api/teasers/:teaserId` — Delete teaser
- `PATCH /api/teasers/:teaserId/status` — Activate/pause teaser
- `GET /api/teasers/:teaserId/statistics` — Teaser daily statistics

### Targeting & Optimization (`/api/targeting`, JWT required)
- Providers (`push` campaigns): `GET/PUT/PATCH/DELETE /api/targeting/campaigns/:campaignId/providers/filters`, `PATCH .../batch-delete`, `GET/PATCH .../quality-factors`, `GET .../selective-bidding-statistics`
- Sources: `GET/PUT/PATCH/DELETE /api/targeting/campaigns/:campaignId/sources/filters`, `PATCH .../batch-delete`, `GET/PATCH .../quality-factors`, `GET .../selective-bidding-statistics`
- Widgets: `GET/PUT/PATCH/DELETE /api/targeting/campaigns/:campaignId/widgets/filters`, `PATCH .../batch-delete`, `GET/PATCH .../quality-factors`, `GET .../selective-bidding-statistics`

### Conversions (`/api/conversions`, JWT required)
- `GET /api/conversions/targets` — List conversion targets
- `POST /api/conversions/targets` — Create `url`, `event`, or `postback` target

### Reporting (`/api/reporting`, JWT required)
- `GET /api/reporting/campaigns/:campaignId/statistics` — Campaign daily statistics
- `GET /api/reporting/reports` — Custom report (`metrics`, `dimensions`, `filters`, `orders`, `limit`, `offset`)

### Dictionaries (`/api/dictionaries`)
- Public: `GET /browsers`, `/countries`, `/countries/:countryId/regions`, `/languages`, `/operating-systems`, `/search-feed-providers`
- Account-scoped (JWT required): `GET /tracking-macros`, `/campaigns/:campaignId/call-to-actions`

## Known MGID API v2.0 Limitations

- **No CampaignGroup:** MGID v2.0 does not support native campaign groups.
- **No account-profile or balance endpoint:** Use `GET /v2/ads/account/{clientId}/campaigns` for connectivity checks.
- **Teaser PATCH:** Only `priceOfClick` is editable via `PATCH /teasers/{teaserId}`.
- **Target GET/PATCH/DELETE by ID:** The supplied `openapimgid.json` only defines `GET /targets` and `POST /targets`.
