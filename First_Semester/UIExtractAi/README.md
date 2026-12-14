# ⚡ UIExtract AI - Design System & Prompt Engine (Chrome Extension)

A next-generation Chrome Extension that extracts the live design system of any webpage (Colors, Typography scales, Spacing tokens, Border radii, Box shadows, CSS variables, and Components) and exports tailored AI prompts & production code (Tailwind v3/v4, Shadcn/UI, Design Tokens JSON).

---

## 🌟 Key Features

1. **1-Click Live Extraction (Auto-Scan)**: Instantly scans live computed DOM without sending data to external servers ($0 infra).
2. **Deep CSS Variable Scanner**: Discovers declared `:root` and `@theme` CSS custom properties with CORS-safe guards.
3. **Modern Color Engine**: Full support for `oklch`, `lab`, `display-p3`, and `rgb/hex` color models.
4. **WCAG 2.1 Contrast Checker**: Automatic real-world text-on-background contrast rating (AA/AAA badges).
5. **Interactive Element Inspector (Pick Mode)**: Hover & click any button, card, or hero element on the live page to isolate its styles and generate a scoped prompt.
6. **Multi-Format Code Exporters**:
   - 🤖 **AI Prompt Brief** (Claude 3.7 Sonnet, Cursor Composer, Lovable, ChatGPT, v0)
   - ⚡ **Tailwind CSS** (v3 `tailwind.config.js` & v4 `@theme` CSS)
   - 🎨 **Shadcn/UI Theme** (CSS variables matching Radix/Shadcn naming)
   - 📦 **W3C Design Tokens JSON**
7. **Free Built-in Design Merge**: Save snaps to local storage, search past snaps, and synthesize components from multiple websites into a single prompt.
8. **Side Panel & Shortcut Support**: Use as a popup or dock into Chrome Side Panel (`Alt+Shift+E`).

---

## 🚀 Quick Start & Installation

1. Open Google Chrome and navigate to:
   ```
   chrome://extensions/
   ```
2. Toggle **Developer mode** to **ON** (top right corner).
3. Click **Load unpacked** (top left).
4. Select the directory:
   ```
   C:\UIExtractAi
   ```
5. Pin the **UIExtract AI** extension to your toolbar and visit any site (e.g. `https://linear.app`, `https://stripe.com`).

---

## 🛠️ Tech Stack & Architecture

- **Manifest Version**: Manifest V3 (`minimum_chrome_version: "116"`)
- **Execution Mode**: 100% Client-Side In-Browser (0 latency, 0 server cost)
- **State Management**: `chrome.storage.session` for active tab scans, `chrome.storage.local` for Snap Library
- **Permissions**: `activeTab`, `scripting`, `storage`, `unlimitedStorage`, `clipboardWrite`, `sidePanel` (zero sensitive downloads permission)

---

## 📂 Project Directory Structure

```
C:\UIExtractAi/
├── manifest.json          # Manifest V3 configuration & commands
├── background.js          # Service worker (session storage & routing)
├── content.js             # In-page DOM scanner & element picker
├── content.css            # Highlight boundary box & toolbar
├── lib/
│   ├── messages.js        # Single source of truth message types
│   ├── color.js           # oklch/lab/p3 parser & WCAG contrast math
│   ├── exporters.js       # AI Prompt, Tailwind, Shadcn, Tokens JSON
│   └── merge.js           # Design Merge & token synthesis
├── popup.html / popup.js  # 4-tab modern UI (Tokens, Components, Export, Library)
├── sidepanel.html         # Docked side panel view
├── styles.css             # Light & Dark theme responsive styling
├── generate-icons.js      # PNG icon generator
└── icons/                 # 16, 32, 48, 128 PNG icons
```
