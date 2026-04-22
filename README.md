# Mini-Job Orchestrator UI

A modern, dynamic React-based dashboard for orchestrating and monitoring background jobs.

## How to Setup and Run

You only need one command to start the development server:

```bash
npm run dev
```

_(Ensure you have Node.js installed and have run `npm install` beforehand if starting from scratch)._

## Brief API Summary

This UI currently simulates interaction with the following backend API endpoints:

- `POST /jobs`: Submit a new job (includes payload, client ID, tier, and job type).
- `POST /jobs/{job_id}/cancel`: Cancel a pending job.
- `GET /jobs`: List all jobs with filtering options (tier, status).
- `GET /jobs/{job_id}`: Retrieve detailed information for a specific job.
- `GET /metrics`: Get aggregation metrics such as status distribution and cost by tier.

## Design Decisions

- **Single-File Component Architecture**: We chose to implement the entire UI logic and styles within a single file for maximum portability and rapid iteration during this prototype phase.
- **Inline Styling**: Employed inline styles instead of CSS files to eliminate configuration overhead and ensure styles strictly follow components.
- **Dark Mode Aesthetic**: A custom color palette (e.g., `#0E0B07` backgrounds, `#00E87A` success signals) combined with monospace fonts gives the application a premium, developer-focused "control center" feel.
- **Simulated Backend Loop**: Instead of requiring a running Python/FastAPI backend to preview the UI, we implemented a simulated worker loop directly in React using `useEffect`. This allows reviewers to interact with the dashboard, submit jobs, and watch mock job state transitions natively.

## Trade-offs

- **State Management**: We opted for simple React `useState` hooks. While perfect for a prototype, this will become difficult to maintain as complexity grows. With another day, we would migrate to `Context` or a library like Zustand.
- **No Real API Integration**: We deliberately avoided fetching from a real backend. With another day, we would swap out the simulation loop for actual `fetch` calls against the FastAPI endpoints.
- **Responsive Design**: The dashboard is optimized for desktop viewing. We skipped mobile-responsiveness to focus purely on the complex data-dense layouts.

- **Routing**: View switching is currently handled by conditional rendering rather than a router like React Router. With another day, we would implement proper URL routing. -!

- **Routing**: View switching is currently handled by conditional rendering rather than a router like React Router. With another day, we would implement proper URL routing.

[Mini Job Orchestrator Screenshot](./1.png)
![Mini Job Orchestrator Screenshot](."C:\Users\user\OneDrive\Desktop\1.png")
