# Dreamcatcher

*Podcasts that will catch your dreams.*

Dreamcatcher is a responsive full-stack podcast application with a custom pixel-art interface, designed around sleep and relaxation.

![Dreamcatcher desktop home page](docs/media/video-Home-outzoomed.gif)

**former Academic team project turned into my own**

## Overview

Dreamcatcher makes it easy to discover podcasts by title or genre, browse episodes and build a personal listening collection. It has a night-sky inspired Design, supporting the idea of falling asleep or to relax.

The original application was developed by a team of three at Anhalt University of Applied Sciences across the modules *Web- und Mediengestaltung* and *Web-Engineering*. This repository presents my subsequently reworked portfolio edition, published with the agreement of my teammates. It is intended for local demonstration, not as a publicly hosted service.

## My contributions

I was responsible for the original visual identity, a lot of the frontend design and implementation, and the complete server-side development in the Web-Engineering semester.

<details>
<summary><strong>UI/UX design, pixel art and frontend development</strong></summary>

- Designed and implemented the homepage, navigation and header, Dreamcards, Dreamy Picks discovery section and responsive layouts.
- Drew the original pixel-art assets, including the dreamcatcher motifs, decorative frames, buttons and night-sky background.
- Created the animated pixel-art background and hand-drawn loading animation.
- Reworked the initial search and navigation features and adapted the audio player interface to the shared visual style.
- Iterated on the design across desktop, tablet and mobile, replacing an earlier illustrated header with a more responsive layout.

</details>

<details>
<summary><strong>Backend development</strong></summary>

- Designed and implemented the Express REST API and its route structure.
- Developed the MongoDB database integration, data models and persistence for user accounts, favorites and saved playlist entries.
- Implemented server-side registration, login and JWT authentication, bcrypt password hashing and authorization of protected routes.
- Developed profile and account-management endpoints, request validation and API error handling.
- Integrated the backend with the frontend's account and personal collection workflows.

</details>

<details>
<summary><strong>Team collaboration</strong></summary>

The original application was a collaborative project. My teammates contributed to the initial frontend login and audio player implementations, early search and navigation functionality, debugging and feature development. I developed the server-side authentication and backend API, while the player and login interfaces build on the team's frontend work. The current interface revises and extends that shared foundation.

</details>

<details>
<summary><strong>Portfolio redevelopment</strong></summary>

After the academic project, I continued developing the application using AI-assisted refactoring and debugging. This edition includes:

- A reorganized frontend with modular styles, clearer component responsibilities and separated player and API logic.
- A local Docker Compose setup for Express and MongoDB, replacing the dependency on the university-hosted backend.
- Reworked authentication and session handling, playback queue management and error feedback.
- Dependency updates, input validation improvements, removal of obsolete configuration and documentation for local installation.

</details>

## Features

| Discovery | Playback and personalization |
| --- | --- |
| Search podcasts by title or genre | Audio player and playback controls |
| Dreamy Picks discovery carousel | Local playback queue |
| Interactive Dreamcards and episode details | Saved favorites and playlist |
| Loading, empty and error states | Registration, login and account settings |

## Responsive design

The interface adapts navigation, content layout and Dreamcard presentation to different screen sizes.

| Tablet / compact laptop | Mobile |
| :---: | :---: |
| <img src="docs/media/tablet.png" alt="Compact layout of the Dreamcatcher home page" width="430"> | <img src="docs/media/mobile-s.png" alt="Mobile layout of the Dreamcatcher home page" width="209"> |

### Dreamy Picks on desktop, tablet and mobile

#### Desktop

![Desktop Dreamy Picks](docs/media/desktop%20dp.png)

| Tablet | Mobile |
| :---: | :---: |
| <img src="docs/media/tablet dp.png" alt="Tablet Dreamy Picks carousel" width="430"> | <img src="docs/media/mobile-s-dp.png" alt="Mobile Dreamy Picks carousel" width="209"> |

## Application previews

### Home and discovery

![Animated overview of Dreamcatcher](docs/media/video-Home.gif)

#### Additional home page preview

![Home page demonstration](docs/media/video-Home-outzoomed.gif)

### Genre search

![Genre search demonstration](docs/media/Genre-Search.gif)

### Audio player

![Audio player demonstration](docs/media/player.gif)

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, CSS, JavaScript, Parcel |
| Backend | Node.js, Express |
| Database | MongoDB |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| Local infrastructure | Docker Compose |
| External podcast catalog | [fyyd](https://fyyd.de/) |

The frontend communicates with the local Express API for authentication and personal collections. Podcast discovery uses the fyyd API, and audio is streamed from external episode hosts.

```mermaid
flowchart LR
    UI["Frontend · Parcel"]
    API["Backend · Express"]
    DB[("MongoDB")]
    FYYD["fyyd podcast API"]
    AUDIO["External episode hosts"]
    UI -->|Local REST API| API
    API --> DB
    UI -->|Podcast discovery| FYYD
    UI -->|Audio playback| AUDIO
```

## Getting started

### Prerequisites

- Node.js 22 (the Docker runtime baseline) and npm
- Docker with Docker Compose
- An internet connection for dependencies, podcast metadata and audio

The examples below use Windows PowerShell. Begin in the repository root.

### 1. Configure the local backend

Create a random signing secret if a local `.env` file does not already exist.

```powershell
if (-not (Test-Path .env)) {
    $secret = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
    Set-Content -Path .env -Value "SECRET_KEY=$secret" -Encoding ascii
}
```

The `.env.example` file documents the required variable. Never commit `.env`.

### 2. Start the backend and database

Start your Docker engine, then run:

```powershell
docker compose up -d --build
docker compose ps
```

Check the API at <http://localhost:4000/api/v1/health>.
A successful response is `{"status":"ok"}`.

### 3. Start the frontend

Open another terminal in the repository root.

```powershell
cd Frontend
npm ci
npm start
```

Open <http://127.0.0.1:1234> and use fictional demo credentials.

### 4. Stop the application

Stop Parcel using Ctrl+C. From the repository root, run:

```powershell
docker compose down
```

The local MongoDB volume is retained.

### Optional: Build the frontend

```powershell
cd Frontend
npm run build
```

This creates the local frontend build; it does not deploy the application.

## Project structure

```text
Dreamcatcher/
  Backend/
    database/       MongoDB connection and schemas
    middleware/     Authentication and validation
    routes/         REST API routes
    utils/          Response helpers
    API.md          API documentation
  Frontend/
    img/            Visual assets
    scripts/        Application logic
    styles/         Modular stylesheets
    index.html
  docs/
    media/          Portfolio screenshots and demonstrations
  compose.yaml
  .env.example
  README.md
```

For endpoint details, see [Backend/API.md](Backend/API.md).

<details>
<summary><strong>Project scope and credits</strong></summary>

Dreamcatcher is a learning and portfolio project, not a production-ready service. The backend is bound to the local machine and MongoDB has no published host port. No public hosting, purchased domain or paid hosting subscription is required. Email-based password recovery is not available in the local edition.

The original UI artwork and animations were created by me. Podcast cover art, metadata and audio are supplied by external providers and remain subject to their respective rights and terms. Third-party podcast content is not my own artwork.

The original academic application was created collaboratively by a three-person team; this repository documents my visual design, frontend and backend contributions, and subsequent redevelopment with their consent.

</details>
