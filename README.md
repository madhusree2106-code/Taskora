# TASKORA – Smart Productivity Manager

A futuristic, glassmorphic productivity and task management web application built strictly with **HTML5**, **CSS3**, and **Vanilla JavaScript**. Designed as a zero-dependency static site ready for direct deployment on **GitHub Pages**.

## Features

- **Executive Dashboard**: Greeting, live date, four dynamic KPI cards (Total, Completed, In Progress, Overdue), animated SVG completion ring, Today's Tasks, Upcoming Deadlines, and a Canvas Weekly Productivity chart.
- **Full Task Management**: Create, edit, complete, and delete tasks via an accessible modal with validation, confirmation dialogs, priority levels (`High`, `Medium`, `Low`), due dates/times, and automatic overdue detection.
- **Built-in & Custom Categories**: Includes `Personal`, `College`, `Projects`, and `Work`, plus inline custom category creation and management.
- **My Tasks & Live Filtering**: Real-time search across titles, descriptions, and categories, plus filters by category, priority, status (including `Overdue`), and sorting by due date, priority, or creation date.
- **Today & Upcoming Views**: Focused daily execution progress bar and chronological grouping (`Overdue`, `Tomorrow`, `Next 7 Days`, `Later & Unscheduled`).
- **Interactive Monthly Calendar**: Navigate across months, inspect tasks directly on due dates, highlight today, and manage tasks in the selected day agenda panel.
- **Kanban Board**: Interactive three-column workflow (`To Do`, `In Progress`, `Completed`) supporting HTML5 drag-and-drop as well as quick move buttons.
- **Analytics**: Overall completion ring, Completed vs. Pending Canvas donut chart, Weekly Productivity Canvas bar chart, and category-wise breakdown bars.
- **Settings & Persistence**: Dark/Light theme toggle, custom category manager, clear completed tasks, and reset application data — all permanently persisted in `localStorage`.

## Project Structure

```text
├── index.html   # Semantic HTML5 layout, views, modals, and SVG iconography
├── style.css    # Pure CSS3 dual-theme design system, glassmorphism, and responsive layout
├── script.js    # Vanilla JavaScript state engine, Canvas charts, Kanban DnD, and localStorage
└── README.md    # Documentation and deployment guide
```

## Running Locally

Because TASKORA uses pure HTML, CSS, and JavaScript with no build tools required, you can serve the directory with any static HTTP server:

```bash
# Python 3
python3 -m http.server 8080

# Or Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.

## Deploying to GitHub Pages

1. Push `index.html`, `style.css`, `script.js`, and `README.md` to your GitHub repository.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select your main branch (`main`) and root folder (`/`), then click **Save**.
5. Your live TASKORA app will be published at `https://<your-username>.github.io/<repository-name>/`.
