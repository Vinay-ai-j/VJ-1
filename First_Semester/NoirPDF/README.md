![NoirPDF Banner](../../assets/banners/noirpdf-banner.jpg)

# NoirPDF

A fast, offline-first Chrome extension that turns bright white PDFs and documents into calm dark mode—without turning photos and diagrams into inverted negatives.

---

## Why I built this

Reading lecture notes, research papers, or long PDFs late at night shouldn't feel like staring into a flashlight. Even when your whole laptop is in dark mode, PDFs almost always open as glaring white pages. Most extensions either flash white while loading, invert photos into strange X-ray colors, or stop working on local `file://` documents.

NoirPDF was built to fix all of that cleanly, locally, and without needing an account or server.

---

## Screenshots

| Extension Popup | NoirPDF Reader |
| :---: | :---: |
| <img src="../../assets/screenshots/noirpdf-popup.png" alt="NoirPDF Popup" width="320" /> | ![NoirPDF Reader](../../assets/screenshots/noirpdf-viewer.png) |

---

## What it does

- **1-Click & Hotkey Toggle (`Alt+Shift+D`):** Darken web PDFs or open documents immediately without reloading your tab.
- **Five Eye-Care Themes:** Switch between **Pure Black** (OLED), **Obsidian**, **Slate**, **Amber** (warm night tint), and **Hi-Con**.
- **Smart Image Preservation:** Keeps photos, charts, and diagrams in their natural colors while darkening the page background and text.
- **Fine-Tune Controls:** Adjust brightness, contrast, and warmth to match your room lighting, and save preferences per site.
- **Built-in NoirPDF Reader:** Drag and drop any local PDF into the standalone reader for continuous scrolling, search, a reading focus ruler, and offline dark-mode PDF export—all in browser memory.

---

## Installation (Chrome)

1. Open Chrome and go to `chrome://extensions/`.
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the `extension` folder inside `NoirPDF/`:
   ```text
   NoirPDF/extension
   ```
5. Pin **NoirPDF** to your toolbar.  
   *(Optional: In `chrome://extensions/`, open NoirPDF's **Details** and enable **Allow access to file URLs** if you want to darken local `file://` PDFs opened directly in Chrome tabs.)*

---

## Folder Structure

```text
NoirPDF/
├── docs/                  # Design & technical research notes
└── extension/             # Load this folder as an unpacked Chrome extension
    ├── manifest.json      # Manifest V3 config & Alt+Shift+D shortcut
    ├── background/        # Service worker
    ├── content/           # In-page dark-mode CSS & detection
    ├── popup/             # Extension popup UI & theme controls
    ├── viewer/            # Standalone PDF.js dark reader & exporter
    ├── shared/            # Shared config & UI effects
    ├── lib/               # Bundled PDF.js & pdf-lib
    └── assets/            # Icons & sample PDF
```
