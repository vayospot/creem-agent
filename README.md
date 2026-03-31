# 🍦 Creem Agent: The Autonomous AI SaaS Manager

Meet **Alfred**. Alfred is your full-time AI store operations worker for Creem.

He runs 24/7 as a background worker inside OpenClaw, monitors your store, catches failed payments and churn in real-time via webhooks, sends proactive alerts to Discord, and answers natural language questions about revenue, subscribers, transaction history, and anything creem related.

Most bots just forward webhooks.  
**Alfred acts.**

## 🏗️ Architecture

This repository contains three decoupled components:

1. **The ClawHub Skill (`/skills/creem-agent/`)**: An Agent Skills-compatible toolkit that gives OpenClaw the tools to interact with Creem via CLI and REST.
2. **The Security Relay (`/relay/`)**: An Express server handling Creem's strict HMAC signature verification and deduplicating webhook retries.
3. **The Brain (`/templates/`)**: Personality files (`SOUL.md`, `HEARTBEAT.md`, etc.) + OpenClaw config

## 🚀 Quick Start & Installation

### 1. Set Up [OpenClaw](https://docs.openclaw.ai/start/getting-started) and [Creem](https://docs.creem.io/getting-started/quickstart)

### 2. Clone & Install

```bash
git clone https://github.com/vayospot/creem-agent.git
cd creem-agent

npm install
```

### 3. Copy Files to OpenClaw

```bash
# Copy the skill
cp -r skills/creem-agent ~/.openclaw/workspace/skills/

# Copy personality & config files
cp template/* ~/.openclaw/workspace/
```

### 4. Configure Environment Variables

```bash
cp .env.example .env

# Edit .env and fill in your keys
nano .env
```

### 5. Run Alfred (2 terminals)

**Terminal 1 – Security Relay**

```bash
npm run dev
```

**Terminal 2 – OpenClaw**

```bash
openclaw gateway restart
```

Alfred is now live in your Discord.

---

## 📦 One-Click Install on ClawHub

This skill is published on **ClawHub** as `creem-agent`.
You can install with a single command:

```bash
openclaw skill install creem-agent
```
