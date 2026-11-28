# MarginMind – Your Voice-Powered Business Profit Detective

MarginMind is a voice-first financial intelligence web platform built for small business owners, shopkeepers, retailers, and small manufacturers. Owners can record transactions, ask questions, detect profit leaks, and run What-If business simulations in **Tamil, Hindi, English, Kannada, Malayalam, Telugu**, and code-mixed speech (**Tanglish / Hinglish**).

## Tech Stack

- **Frontend:** Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Next.js Server Route Handlers, Zod Validation, `bcryptjs`, HttpOnly `jose` JWT Sessions
- **Database:** Prisma ORM (zero-config SQLite for local development + `prisma/schema.postgresql.prisma` and `prisma/rls-postgres.sql` for PostgreSQL / Supabase / Neon production deployments)
- **AI & Multilingual Voice Abstraction:** Configurable provider routing for **Sarvam AI**, **Google Gemini**, **Google Cloud Speech/TTS**, **Microsoft Azure Speech**, and **OpenAI**, plus a deterministic multilingual NLU parser and honest browser capability checks.

## Local Setup

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `AUTH_SECRET` with a strong secret key (`openssl rand -base64 32`).

2. Install dependencies & push the database schema:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Configuring Cloud AI & Indian-Language Voice Providers

MarginMind ships with a deterministic multilingual engine so every text query, transaction extraction, profit leak check, and What-If simulation works immediately. To enable **server-side audio transcription and neural Indian-language voices** across Tamil (`ta-IN`), Hindi (`hi-IN`), English (`en-IN`), Kannada (`kn-IN`), Malayalam (`ml-IN`), and Telugu (`te-IN`), configure one or more keys in `.env`:

- **Sarvam AI (Recommended for Indian-language STT, TTS & code-switching):**
  Set `SARVAM_API_KEY` (uses `saarika:v2.5` for STT and `bulbul:v2` for TTS).
- **Google Gemini (Multilingual LLM + Multimodal Audio STT):**
  Set `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-2.5-flash`.
- **Google Cloud Speech-to-Text / Text-to-Speech:**
  Set `GOOGLE_CLOUD_API_KEY`.
- **OpenAI (Optional LLM):**
  Set `OPENAI_API_KEY` and `OPENAI_MODEL=gpt-4o-mini`.

> **Honest Language Policy:** MarginMind never silently falls back to English while claiming to support another Indian language. If a browser lacks native voice synthesis or speech recognition for a regional language and cloud speech keys are not configured, the UI informs the user clearly and provides text input and written responses.

## Production PostgreSQL / Supabase Deployment

1. Copy `prisma/schema.postgresql.prisma` over `prisma/schema.prisma`.
2. Set `DATABASE_URL` in `.env` to your PostgreSQL connection string.
3. Run `npx prisma migrate deploy && npx prisma generate`.
4. Optionally apply `prisma/rls-postgres.sql` for database-level Row-Level Security policies.

## Running Tests & Production Build

```bash
npm test
npm run build
```
