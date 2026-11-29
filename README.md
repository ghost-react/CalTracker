# CalTracker 🥗📸

A mobile-first Progressive Web Application (PWA) where users take a photo of a meal and instantly receive identified foods, estimated portions, calories, and complete macronutrient breakdowns, with seamless manual entry fallback.

---

## 🚀 Tech Stack

- **Framework:** Next.js 15 (App Router, Strict TypeScript, Server Actions)
- **Styling & Tokens:** Tailwind CSS with CSS custom properties (`light` & `data-theme="dark"`), DM Sans via `next/font`
- **Vision AI:** Google Gen AI SDK (`@google/genai`) using `gemini-3.8-flash` with strict JSON schema outputs and automatic 1-retry backoff
- **Database & Auth:** Supabase (PostgreSQL with RLS, pg_trgm similarity matching for food search)
- **Testing:** Vitest, Playwright/Puppeteer for mobile viewport verification

---

## 💻 Getting Started: Running Locally

Follow these step-by-step instructions to get CalTracker running on your local machine.

### 1. Prerequisites
Ensure you have the following installed:
- **Node.js**: Version `18.18.0` or higher (recommended: Node.js 20+ LTS)
- **npm**: Version 9+ (comes bundled with Node.js)
- **Git**

Verify your versions in the terminal:
```bash
node -v
npm -v
```

---

### 2. Clone the Repository
If you haven't already cloned the project, open your terminal and run:
```bash
git clone https://github.com/ghost-react/CalTracker.git
cd CalTracker
```

---

### 3. Install Dependencies
Install all required project packages:
```bash
npm install
```

---

### 4. Configure Environment Variables
Create your local environment configuration by copying the example file:

**macOS / Linux / Git Bash:**
```bash
cp .env.example .env.local
```

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` in your editor and configure the following:

```env
# AI Recognition Provider & Model
VISION_PROVIDER=gemini
VISION_MODEL=gemini-3.8-flash
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Auth & Database
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Daily Scan Quota
DAILY_SCAN_LIMIT_FREE=5
```

> **Note on Demo Mode:** If you do not have Supabase credentials yet, the application gracefully supports local mock/demo mode for development and testing.

---

### 5. Start the Development Server (`npm run dev`)

To start the Next.js development server, run:

```bash
npm run dev
```

#### What happens when you run this command:
1. **Next.js Server Starts:** Next.js compiles the TypeScript code and starts the local server at `http://localhost:3000`.
2. **Terminal Output:** You will see output similar to:
   ```text
      ▲ Next.js 15.1.7
      - Local:        http://localhost:3000
      - Network:      http://192.168.x.x:3000
      - Environments: .env.local

    ✓ Starting...
    ✓ Ready in 1500ms
   ```
3. **Open in Browser:** Open your web browser and navigate to:
   ```
   http://localhost:3000
   ```
4. **Fast Refresh / Hot Reloading:** As you edit code in `src/`, changes will automatically update in your browser without needing to restart the server.
5. **Mobile Viewport Tip:** Since CalTracker is designed mobile-first:
   - Open Developer Tools in your browser (`F12` or `Ctrl + Shift + I` / `Cmd + Option + I`).
   - Toggle Device Toolbar (`Ctrl + Shift + M` / `Cmd + Shift + M`).
   - Select **iPhone 14/15/16 Pro** or **Pixel 7/8** (390px - 430px) for the native phone layout. Tablet and desktop views are also fully responsive!
6. **Stopping the Server:** To stop the server at any time, press `Ctrl + C` in the terminal.

---

## 🔒 Privacy & Gemini API Key Notice

> [!WARNING]
> **Data Privacy Policy (Free Tier vs. Paid Tier):**
> Google Gemini's **free-tier API** may use input data (including uploaded meal photos) to train and improve Google products and services.
> 
> - **Developer Testing Only:** The free-tier API key (`GEMINI_API_KEY`) is strictly intended for developer evaluation and testing using your own test photos.
> - **Production & Real Users:** Real users' meal photos **must not** be submitted under the free tier. For production deployments with real user data, you must configure a **paid-tier Gemini API key** (Pay-as-you-go / Google Cloud Vertex AI) where customer data is not logged or used for model training.

---

## 🧪 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts local Next.js development server with hot-reload at `http://localhost:3000` |
| `npm run build` | Builds optimized production bundle |
| `npm start` | Runs the production server after building |
| `npm run test` | Runs the full Vitest unit & integration test suite |
| `npm run typecheck` | Validates TypeScript types across the entire codebase |
| `npm run lint` | Runs ESLint checks |
| `npm run format` | Checks code formatting with Prettier |
| `npm run format:fix` | Automatically formats files with Prettier |
| `npm run seed` | Seeds regional foods and starter database data |
| `npm run eval` | Runs the benchmark evaluation test harness |

---

## ❓ Troubleshooting

- **Port 3000 in use?**
  If another process is using port 3000, Next.js will prompt to use another port (e.g., `http://localhost:3001`), or you can run:
  ```bash
  npm run dev -- -p 3001
  ```
- **Module not found or cache issues?**
  Delete `.next` folder and reinstall node modules:
  ```bash
  rm -rf .next node_modules package-lock.json
  npm install
  npm run dev
  ```
