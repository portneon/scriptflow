# ScriptFlow Project Context & Handover Document

Dear Antigravity IDE / Future Assistant,

Here is the complete state and context of **ScriptFlow** (a premium, WriterDuet-like screenplay collaborative editor and database manager) to help you seamlessly resume development.

---

## 1. Project Overview & Current State

ScriptFlow has been fully refactored from a legacy Python-based monolithic prototype into a modular, production-ready TypeScript + Node.js application.

*   **Architecture:**
    *   **Backend:** MVC (Model-View-Controller) structure using pure Node.js HTTP server (no external heavy frameworks) and **Sequelize ORM** interacting with a local MySQL database.
    *   **Frontend:** Modular component-based architecture (ES Modules). The legacy monolithic `app.ts` has been split into dedicated components, services, and state controllers.
*   **Database (MySQL):** Automatically created and synced via Sequelize (`alter: true`). Tables: `users`, `projects`, `transactions`.
*   **Authentication:** Cookie-based session authentication. It is **fully active** (`AUTH_ENABLED = true` in frontend and route middleware checks in backend).
*   **Key Features:**
    *   **Interactive Screenplay Editor:** Screenplay formatting rules based on the Fountain syntax.
    *   **Index Cards Storyboard:** Drag-and-drop corkboard layout representing scene cards.
    *   **Character & Location Database:** Dynamically extracts characters from dialogues and stores profiles.
    *   **Analytics / Stats:** Generates writing analytics (Dialogue vs. Action ratio) and estimates Gunning Fog Readability score.
    *   **Duet Collaboration Simulator:** Simulates a remote user ("Leo") typing and commenting.
    *   **Razorpay Payment Gateway Simulator:** Fully functioning billing simulation that upgrades users to Premium status.

---

## 2. Directory & Codebase Map

The project files are arranged modularly as follows:

```
scriptflow/
├── backend/
│   ├── config/
│   │   └── db.ts             # Database config (MySQL 127.0.0.1:3306) & auto-creation logic
│   ├── constants/
│   │   └── messages.ts       # Centralized backend success/error messages
│   ├── controllers/
│   │   ├── aiController.ts   # Google Gemini API proxy controller
│   │   ├── authController.ts # User register/login/logout & session management
│   │   ├── paymentController.ts # Razorpay transaction creation & lookup
│   │   └── projectController.ts # Project saving and retrieving
│   ├── models/
│   │   ├── index.ts          # Sequelize relationship mappings
│   │   ├── Project.ts        # Project model schema
│   │   ├── Transaction.ts    # Transaction model schema
│   │   └── User.ts           # User model schema
│   ├── routes/
│   │   └── index.ts          # Core API Routing Dispatcher
│   ├── utils/
│   │   ├── auth.ts           # Cookie parser, password hashing, and session store
│   │   └── logger.ts         # Logger capturing method names, API paths, and timings
│   ├── server.ts             # Main Node.js server entry point
│   └── tests/
│       └── run.ts            # Node-native mock unit tests for Auth Controllers
│
├── frontend/
│   ├── components/
│   │   ├── auth.ts           # Handles authentication UI overlay states & forms
│   │   ├── cards.ts          # Storyboard index cards drag-and-drop & sorting
│   │   ├── collab.ts         # Leo collaboration simulator
│   │   ├── database.ts       # UI grids for character & location database
│   │   ├── editor.ts         # Text editor event listeners & format bindings
│   │   ├── payments.ts       # Razorpay modal triggers & simulator handler
│   │   ├── stats.ts          # Analytics updates & Gunning Fog calculation
│   │   └── transactions.ts   # billing history list visualizer
│   ├── constants/
│   │   ├── messages.ts       # Centralized UI text alerts & prompts
│   │   └── selectors.ts      # CSS Class & ID selectors
│   ├── controllers/
│   │   └── appController.ts  # State Manager (ApplicationState class) & Routing
│   ├── services/
│   │   ├── api.ts            # HTTP wrappers for server APIs
│   │   └── storage.ts        # LocalStorage helpers & re-exports of Fountain parsers
│   ├── utils/
│   │   └── fountain.ts       # Regex-based Fountain-to-HTML & HTML-to-Fountain compilers
│   ├── app.ts                # Main Client Initializer (handles document.readyState check)
│   ├── index.html            # Main UI Skeleton (Sleek dark theme, formal styling)
│   ├── styles.css            # Custom CSS Styling tokens, dark themes, & animations
│   └── tests/
│       └── run.ts            # Frontend unit tests for Fountain parser
│
├── tsconfig.json             # TypeScript compiler options
├── package.json              # Script flows & dev/prod dependencies
└── PROJECT_CONTEXT.md        # Handover and status documentation
```

---

## 3. How to Start and Run the Project

1.  **Dependencies:** Ensure you have Node.js and a running MySQL instance (default configuration looks for Host: `127.0.0.1`, Port: `3306`, User: `root`, Password: ``, Database: `scriptflow_db` which is auto-created).
2.  **Compile TypeScript:**
    ```bash
    npm run build
    ```
    This compiles the TS files to JS in the same directory using `tsc`.
3.  **Start Development Server:**
    ```bash
    npm run dev
    ```
    This starts a file watcher alongside running the Node server on **`http://localhost:8000`**.
4.  **Run Unit Test Suites:**
    ```bash
    npm run build && node backend/tests/run.js && node frontend/tests/run.js
    ```

---

## 4. Troubleshooting & Notes

*   **Initialization Race Conditions:** The application startup checks `document.readyState`. If the page is already parsed, it initializes immediately. This prevents ES Modules loading asynchronously from missing the `DOMContentLoaded` event.
*   **Centralized Constants:** Do not write hardcoded strings or alerts inside components or controllers. Use `backend/constants/messages.ts` and `frontend/constants/messages.ts`.
*   **Styling Theme:** The UI is customized to a subtle, solid formal aesthetic, avoiding neon colors or flashy styles, as per user preferences.
*   **Logger:** The backend server uses a unified logger that prints JSON-structured logs containing Method names, API routes, request IDs, timestamps, and request durations.

Good luck! You've got a clean, highly modular, fully unit-tested TypeScript project to work with.

Sincerely,
Your Pair Programming Assistant
