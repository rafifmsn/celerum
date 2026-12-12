<p align="center">
  <img src="./celerum-thumb-1.jpg" alt="Celerum" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/rafifmsn/celerum/actions/workflows/ci.yml">
    <img src="https://github.com/rafifmsn/celerum/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <a href="https://go.dev/">
    <img src="https://img.shields.io/badge/Go-1.25+-00ADD8?logo=go&logoColor=white" alt="Go Version" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/github/license/rafifmsn/celerum" alt="License" />
  </a>
</p>

<p align="center">
  A self-hosted news intelligence engine in a single Go binary. Instead of paying for vector embeddings or drowning in raw RSS feeds, <code>celerum</code> deduplicates high-volume RSS/Atom streams into ranked breaking-event clusters using deterministic shingling and BM25 cosine similarity, then serves them over a live dashboard, Telegram/webhooks, and MCP.
</p>

<p align="center">
  <a href="#motivation">Motivation</a> &middot;
  <a href="#how-it-works">How It Works</a> &middot;
  <a href="#quickstart">Quickstart</a> &middot;
  <a href="#documentation">Documentation</a> &middot;
  <a href="#development">Development</a>
</p>

## Motivation

Real-time news monitoring today tends to split into two extremes: raw RSS readers that flood you with syndicated duplicates and rewrites, or heavy AI pipelines that burn embedding API credits and require a vector database just to group identical headlines.
Paid news terminals and proprietary alert APIs solve the signal problem, though they lock out self-hosted workflows and local AI agents.

Celerum treats event deduplication and ranking as a deterministic, zero-cost-per-article systems problem.
By clustering locally with 64-bit shingling, BM25/TF-IDF cosine similarity, and publisher-tier velocity scoring inside a single zero-CGO Go binary backed by SQLite, it runs on minimal hardware, spends LLM tokens only on corroborated breaking stories, and exposes live intelligence to both humans and MCP agents.

## How It Works

1. **Poll conditionally:** Fetches RSS and Atom feeds concurrently with Chrome TLS fingerprinting (`uTLS`) and RFC 7232 `ETag`/`Last-Modified` cursors, backing off on `304` responses and clamping invalid future timestamps.
2. **Cluster and score locally:** Strips stop-words, stems tokens, prunes candidate pairs via FNV-1a shingles, merges corroborating coverage with BM25/TF-IDF cosine similarity and Union-Find guards, and ranks clusters by inverted publisher tiers, keyword boosts, and a 2-hour half-life decay.
3. **Enrich and dispatch:** Optionally scrapes up to 3 articles (`direct`, `jina`, or `firecrawl`) and synthesizes a summary via any OpenAI-compatible `/chat/completions` endpoint with safe RSS fallback, sending breaking alerts immediately and flushing top-K digests to Telegram or webhooks with retry queues.
4. **Inspect or query via MCP:** Browse live telemetry, ranked clusters, raw feeds, source health, and System Doctor diagnostics in the embedded Astro + Starwind UI dashboard (`/api/events`), or connect an AI agent over stdio (`celerum mcp`) or `/mcp`.

<p align="center">
  <img src="./celerum-thumb-2.jpg" alt="Celerum Command Center Dashboard" width="100%" />
</p>

## Quickstart

#### Option 1: Docker Compose (recommended for 24/7 hosting)

```bash
cp .env.example .env
cp celerum.yaml.example celerum.yaml
docker compose up -d
```

#### Option 2: Build and Run Locally

Requires Go 1.25+ and Node.js 22+ (only needed to compile the embedded frontend).

```bash
npm --prefix web install && npm --prefix web run build
go build -o celerum ./cmd/celerum
./celerum run -addr :8080
```

Open `http://localhost:8080` to configure sources, scrapers, LLM settings, and dispatch targets directly in the dashboard, or pass `-c celerum.yaml` on first boot to seed from YAML.

#### Optional: Connect via MCP

```bash
./celerum mcp -c /path/to/celerum.yaml --read-only
```

## Documentation

- [CLI, Deployment, and MCP Usage](docs/usage.md): Full CLI command table, Docker Compose setup, SQLite seeding rules, and MCP transport configuration.
- [Architecture](docs/architecture.md): End-to-end pipeline diagram, clustering and velocity-scoring math, SQLite schema, and REST/SSE/MCP endpoints.
- [Benchmarks](docs/benchmarks.md): Micro-benchmark results (`4.21 ms` for 100 items, `80.16%` pair pruning) and reproduction commands.
- [Limitations](docs/limitations.md): Scraper trade-offs, config precedence, and operational boundaries.

## Development

Run the Go test suite and frontend typecheck/build from a cloned repository:

```bash
go test -v ./...
npm --prefix web run build
```
