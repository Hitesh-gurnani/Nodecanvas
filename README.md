# AI Mindmap

An interactive mind-mapping app powered by AI (Google Gemini), with user authentication and persistent storage in AWS DynamoDB.

## Prerequisites

- **Node.js** 18+ and npm
- **AWS account** (for DynamoDB)
- **Google AI API key** (for Gemini)

## Setup

### 1. Clone and install

```bash
cd ai-mindmap
npm install
```

### 2. Environment variables

Create a `.env.local` file in the project root with:

```env
# Google Gemini (required for AI mindmap generation)
GEMINI_API_KEY=your_gemini_api_key

# JWT auth (use a long random string in production)
JWT_SECRET=your_jwt_secret

# AWS DynamoDB
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# Optional: override table names (defaults: AIMindmapNodes, AIMindmapUsers)
# DYNAMODB_TABLE=AIMindmapNodes
# DYNAMODB_USERS_TABLE=AIMindmapUsers
```

**Getting a Gemini API key:** [Google AI Studio](https://aistudio.google.com/apikey)

**JWT secret:** Generate a secure value, e.g. `openssl rand -base64 32`.

### 3. Create DynamoDB tables

Create the nodes and users tables in AWS:

```bash
# Nodes table (mindmap data)
npm run db:create

# Users table (auth)
npm run db:create:users
```

Tables use on-demand billing and the default names `AIMindmapNodes` and `AIMindmapUsers` unless overridden in `.env.local`.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Local development with DynamoDB Local (optional)

To develop without AWS, run [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html) and point the app at it.

1. Start DynamoDB Local (e.g. on port 8000).
2. In `.env.local`, add:

   ```env
   DYNAMODB_LOCAL=true
   DYNAMODB_ENDPOINT=http://localhost:8000
   ```

3. Create tables locally:

   ```bash
   npm run db:create:local
   npm run db:create:users:local
   ```

4. Run the app with `npm run dev` as above.

To tear down local tables:

```bash
npm run db:delete:local
```

---

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run db:create` | Create nodes table (AWS) |
| `npm run db:create:local` | Create nodes table (DynamoDB Local) |
| `npm run db:create:users` | Create users table (AWS) |
| `npm run db:create:users:local` | Create users table (DynamoDB Local) |
| `npm run db:delete` | Delete tables (AWS) |
| `npm run db:delete:local` | Delete tables (DynamoDB Local) |

---

## Tech stack

- **Next.js 16** (App Router)
- **React 19**
- **Tailwind CSS**
- **AWS DynamoDB** – nodes and users
- **Google Gemini** – AI mindmap generation
- **JWT** – auth (cookie-based)

---

## Deploy

Set the same environment variables in your hosting provider (e.g. Vercel). Ensure both DynamoDB tables exist in your AWS account and that the app’s AWS credentials have read/write access to them.
