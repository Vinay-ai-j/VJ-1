![UIExtract Banner](../../assets/banners/uiextract-banner.jpg)

# UIExtract

A Chrome extension that inspects the live design system of any webpage—colors, font scales, spacing, radii, shadows, and CSS variables—and exports clean tokens or code snippets right from your browser.

---

## Why I built this

When you land on a site with really clean spacing or typography and want to study how it's put together, clicking through dozens of nodes in browser DevTools takes forever. I wanted a quick way to snap a page's active styles, check its contrast and palette, and pull out clean reusable variables without writing everything down by hand.

---

## Screenshot

<p align="center">
  <img src="../../assets/screenshots/uiextract-popup.png" alt="UIExtract Extension Popup" width="380" />
</p>

---

## What it does

1. **1-Click Live Scan:** Reads computed styles directly from the active tab—no external servers, no uploads.
2. **CSS Variable Discovery:** Finds declared `:root` and `@theme` custom properties safely.
3. **Modern Color & Contrast Support:** Handles `oklch`, `lab`, `display-p3`, and `rgb/hex` values with WCAG 2.1 contrast checks.
4. **Element Picker (`Inspect`):** Hover and click any button, card, or section on the page to isolate just that component's styling.
5. **Flexible Exports:** Copy ready-to-use **Tailwind CSS** (`v3` config or `v4` `@theme`), **Shadcn/UI** CSS variables, **W3C Design Tokens JSON**, `system.md`, or structured prompts.
6. **Local Snap Library & Merge:** Save snaps locally and combine tokens across multiple pages.
7. **Side Panel Support:** Use it as a toolbar popup or dock it into Chrome's Side Panel (`Alt+Shift+E`).

---

## Installation (Chrome)

1. Open Chrome and go to `chrome://extensions/`.
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select this `UIExtractAi` folder.
5. Pin **UIExtract** to your toolbar and open it on any website.

---

## Project Structure

```text
UIExtractAi/
├── manifest.json          # Manifest V3 configuration & shortcuts
├── background.js          # Service worker (session storage & routing)
├── content.js             # In-page DOM scanner & element picker
├── content.css            # Highlight overlay & inspector toolbar
├── lib/
│   ├── messages.js        # Shared message types & storage keys
│   ├── color.js           # Color parser & WCAG contrast math
│   ├── exporters.js       # Tailwind, Shadcn, Tokens JSON, and prompt exporters
│   └── merge.js           # Local snap merge & synthesis
├── popup.html / popup.js  # Extension popup UI
├── sidepanel.html         # Docked side panel view
└── styles.css             # Extension styling
```
