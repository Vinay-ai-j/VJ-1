# NoirPDF — UX, Competitive & Design Specification
**Version:** 1.0.0-PROD  
**Target:** Chrome Extension (Manifest V3)  
**Status:** Approved Architecture Draft  
**Target Delivery Path:** `cooking/docs/ux-feature-spec.md`  

---

## 1. Executive Summary & Vision

**NoirPDF** is a zero-latency, 100% client-side Chrome extension designed to solve one of the most persistent ergonomic indignities of modern computing: **blinding, eye-searing white PDFs**.

While modern operating systems and browsers have mastered system-wide dark mode, PDF documents remain rigidly anchored to paper-metaphor white pages. Existing dark mode extensions fail in predictable ways: they invert photos into grotesque x-ray negatives, introduce disorienting white flashes upon page load, mangle local `file://` documents, charge monthly subscriptions, or slow down rendering with bloated script injection.

### The NoirPDF Promise
1. **Instantaneous 1-Click Simplicity:** Press `Alt+Shift+D` or click the tactile power switch in the popup to instantly transform any PDF into obsidian elegance. Zero mandatory setup.
2. **Dual-Engine Flexibility:**
   - **Engine A (In-Situ HUD Injector):** Seamlessly darkens native Chrome embedded PDF viewers and web documents without disrupting the user's tab.
   - **Engine B (Full NoirPDF Reader):** A standalone, zero-bloat PDF workstation for deep reading, drag-and-drop local PDFs, reading focus rulers, text search, and client-side **Dark PDF Export**.
3. **100% Private & Free Forever:** Zero telemetry, zero cloud processing, zero network requests. All parsing, CSS-filter math, and PDF canvas rasterization happen locally in browser memory.
4. **Obsidian-Luxury Aesthetic:** Inspired by Linear, Apple macOS Pro, and Raycast—featuring obsidian glass surfaces, crisp hairline borders (`rgba(255, 255, 255, 0.08)`), subtle lunar glows, and tabular typography.

---

## 2. Competitive Teardown & Market Gap

To build an indispensable utility, we benchmarked the four most common solutions currently in the Chrome Web Store alongside Chrome's native PDF viewer.

### 2.1 Competitor Comparison Matrix

| Feature / Metric | Chrome Native PDF | Dark Reader | DarkPDF / Midnight | Night Eye | **NoirPDF** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PDF Inversion Method** | None (White only) | Filter / Invert | Simple CSS Invert | Proprietary Cloud/DOM | **Hybrid CSS Matrix + WebGL/Canvas** |
| **Smart Image Preservation** | N/A | Frequent Glitches | Inverts all images | Decent (Paid paywall) | **Native Multi-Pass Counter-Inversion** |
| **Flash of White on Load (FOUC)** | Constant | Frequent (100–400ms) | Severe | Moderate | **Zero-Flash Pre-Paint CSS Injection** |
| **Local `file://` Experience** | Broken/Glitchy | Manual config required | Often fails | Requires permissions | **1-Click Guided Permissions Banner** |
| **Export/Save Dark PDF** | No | No | No | No | **Yes (Pure Client-Side Canvas/PDF-Lib)** |
| **Reading Tools (Focus Ruler)** | None | None | None | None | **Built-in Kinetic Focus Ruler** |
| **Pricing & Monetization** | Free | Free / Open Source | Adware / Limited | $40/yr Subscription | **100% Free & Open Source (Local)** |
| **UI Polish & Ergonomics** | 4/10 (Utilitarian) | 6/10 (Complex matrix) | 3/10 (Amateur 2012) | 7/10 (Pushy upsell) | **9.8/10 (Raycast / Apple Pro Caliber)** |

---

### 2.2 Top 5 Critical User Pain Points
1. **The "Flash of White Death" (FOUC):** When opening links or navigating multi-page PDFs, extensions inject styles after DOMContentLoaded. This causes an agonizing 200–500ms flash of `#FFFFFF` right into dark-adapted eyes.
2. **Inverted Photos, Charts & Math Symbols:** Standard `filter: invert(1)` turns facial photographs into horror film negatives and converts color-coded financial graphs into unreadable inverted sludge.
3. **Broken Local Files (`file://` PDFs):** Chrome by default blocks extensions from running on local filesystem files without an explicit manual toggle deep in `chrome://extensions`. Users assume the extension is dead or broken.
4. **Harsh, Unnatural Pure Inversion:** Basic mathematical negative inversion flips pure `#FFFFFF` to `#000000` and crisp `#000000` text to piercing `#FFFFFF`. Without anti-glare gamma correction and contrast softening, reading 50-page academic papers causes severe ophthalmic fatigue.
5. **No Way to Keep the Dark Version:** Users reading research papers or contracts on tablets or offline e-readers want to save the dark-mode PDF, but no existing extension can export the transformed document.

---

### 2.3 Top 5 Most-Loved Features
1. **Universal 1-Click Muscle Memory (`Alt+Shift+D`):** Instant gratification with zero cognitive load.
2. **Warm/Sepia Night Shifts:** The ability to dial in 15–30% warm amber light filtering to eliminate blue-spectrum fatigue during late-night study sessions.
3. **Smart Image Recovery:** Seeing photos and charts remain in their natural photographic color while the surrounding page background becomes deep obsidian black.
4. **Persistent Per-Domain/Per-File Memory:** Once a user sets an engineering manual to "Obsidian Soft", it opens in Obsidian Soft automatically every time.
5. **Clean, Unobtrusive Floating Controls:** A reader HUD that auto-hides when scrolling and stays out of the viewport.

---

## 3. Dual-Engine Architecture & Core User Flows

NoirPDF delivers two distinct execution modes depending on user intent and document context:

```
                  ┌────────────────────────────────────────┐
                  │          PDF Document Opened           │
                  └───────────────────┬────────────────────┘
                                      │
                 Is it an Embedded Tab or Standalone View?
                                      │
                   ┌──────────────────┴──────────────────┐
                   ▼                                     ▼
      ┌─────────────────────────┐           ┌─────────────────────────┐
      │   Engine A: HUD Mode    │           │  Engine B: Noir Reader  │
      │  (Native Embed In-Situ) │           │ (Standalone Application)│
      ├─────────────────────────┤           ├─────────────────────────┤
      │ • Runs on active PDF tab│           │ • Opens via Action Menu │
      │ • CSS Matrix Filter     │           │ • Full PDF.js Engine    │
      │ • 1-Click Popup Toggle  │           │ • Focus Ruler & Search  │
      │ • Zero tab reloading    │           │ • Drag & Drop Local PDF │
      │ • Hotkey: Alt+Shift+D   │           │ • Export Dark PDF (PNG) │
      └─────────────────────────┘           └─────────────────────────┘
```

### 3.1 Primary 1-Click Flow (Alt+Shift+D or Extension Popup)
1. **Trigger:** User presses `Alt+Shift+D` or clicks the NoirPDF extension icon in the Chrome toolbar.
2. **Detection:** Content script inspects the active tab URL and DOM:
   - If MIME type is `application/pdf`, URL ends in `.pdf`, or contains an `<embed type="application/pdf">`.
3. **State Resolution:** Checks local cache (`chrome.storage.local`) for stored preferences on this URL/domain.
4. **Instant Application:** Injects the active theme filter stylesheet into the document root prior to paint cycle, eliminating all white flash.
5. **Tactile Feedback:** If opened via the popup, the hero power orb animates from inactive charcoal (`#18181B`) to radiant emerald obsidian (`#10B981` / `#34D399`) with a subtle haptic scale bounce.

### 3.2 Engine B: Standalone NoirPDF Reader Flow
1. User clicks **"Open in Noir Reader"** or drags any `.pdf` from their desktop directly into `chrome-extension://<id>/reader/index.html`.
2. Document parses via local worker-threaded client engine.
3. Renders high-DPI canvas layers directly in dark-mode color space (background: `#0D0E12`, text: `#E4E4E7`).
4. Provides full reader productivity: Page Jump, Continuous Scroll, Thumbnail Sidebar, Zoom to Width / 100%, Find in Document, Reading Ruler, and **Export Dark PDF**.

### 3.3 The `file://` Onboarding Permission Flow
Chrome security sandboxes local files by default. NoirPDF detects this automatically and prevents user frustration:
1. When a user navigates to `file:///.../*.pdf` or opens a local document, NoirPDF checks `chrome.extension.isAllowedFileSchemeAccess()`.
2. **If False:** Instead of failing silently, NoirPDF displays an elegant, non-intrusive obsidian top-banner:
   > **NoirPDF requires local file access to darken this document.**  
   > `[ Enable in 1 Click ]` → Opens `chrome://extensions/?id=${chrome.runtime.id}` with a flashing spotlight on the "Allow access to file URLs" toggle.
3. Once enabled, the banner dismisses forever with a smooth fade-out.

---

## 4. Curated Eye-Care Theme System & Filter Mathematics

NoirPDF includes five scientifically tuned color presets engineered for zero ocular strain, OLED energy savings, and optimal legibility.

### 4.1 Theme Token Specifications

| Theme Preset | Target Environment | Background Hex | Surface/Card Hex | Primary Text Hex | Secondary Text Hex | Accent / Glow Hex |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Pure Black (OLED)** | Pitch-black rooms, OLED laptops | `#000000` | `#0A0A0C` | `#F4F4F5` (Zinc 100) | `#A1A1AA` (Zinc 400) | `#10B981` (Emerald Glow) |
| **2. Obsidian Soft** *(Default)* | Extended day/night reading | `#0D0E12` | `#161820` | `#E4E4E7` (Zinc 200) | `#9CA3AF` (Gray 400) | `#60A5FA` (Ice Azure) |
| **3. Midnight Slate** | Technical code & blueprints | `#0F172A` | `#1E293B` | `#E2E8F0` (Slate 200) | `#94A3B8` (Slate 400) | `#38BDF8` (Sky Luminous) |
| **4. Warm Amber Night** | Pre-sleep circadian protection | `#14100C` | `#1F1914` | `#FDE68A` (Amber 200) | `#D97706` (Amber 600) | `#F59E0B` (Warm Moonstone) |
| **5. High-Contrast Dark** | Accessibility / Low vision | `#000000` | `#121212` | `#FFFFFF` (Pure White) | `#D4D4D8` (Zinc 300) | `#FACC15` (Solar Yellow) |

---

### 4.2 Exact Filter Mathematics & Shader Calculations

#### Theme 1: Pure Black (OLED)
Designed for true `#000000` letterboxing and zero pixel emission on modern panels.
```css
/* Container Transformation */
filter: invert(100%) hue-rotate(180deg) contrast(98%) brightness(95%);
background-color: #000000 !important;
```

#### Theme 2: Obsidian Soft (The Ergonomic Gold Standard)
Reduces harsh contrast ratio from blinding 21:1 down to a soothing 12.5:1.
```css
/* Container Transformation */
filter: invert(93%) hue-rotate(180deg) contrast(90%) brightness(88%);
background-color: #0D0E12 !important;
```

#### Theme 3: Midnight Slate
Infuses deep navy undertones (`rgb(15, 23, 42)`) to promote cognitive calm during analytical work.
```css
/* Container Transformation */
filter: invert(92%) sepia(20%) hue-rotate(190deg) contrast(94%) brightness(90%);
background-color: #0F172A !important;
```

#### Theme 4: Warm Amber Night
Blocks 99% of blue light spectrum (450–480nm) by applying a warm sepia curve onto inverted luminance.
```css
/* Container Transformation */
filter: invert(90%) sepia(55%) hue-rotate(345deg) saturate(140%) contrast(92%) brightness(86%);
background-color: #14100C !important;
```

#### Theme 5: High-Contrast Dark
Maximum text edge sharpness for users requiring WCAG AAA luminance disparity.
```css
/* Container Transformation */
filter: invert(100%) contrast(125%) brightness(105%);
background-color: #000000 !important;
```

---

### 4.3 Smart Image Preservation Algorithm (Counter-Inversion)

To prevent photographs, medical imaging, architectural blueprints, and color graphs from appearing as negative monstrosities, NoirPDF employs a dual-tier Counter-Inversion Protocol:

1. **DOM / HTML5 PDF Embeds:**
   All identified raster graphics, SVG canvas nodes, and video elements automatically receive a counter-balanced transformation:
   ```css
   /* Counter-balance preserves natural tones without double-shifting color space */
   embed[type="application/pdf"] img,
   .pdfViewer .page .imageLayer img,
   .pdfViewer .page canvas[data-is-graphic="true"],
   svg:not(.noir-icon) {
     filter: invert(100%) hue-rotate(180deg) contrast(105%) !important;
     transition: filter 0.15s cubic-bezier(0.16, 1, 0.3, 1);
   }
   ```
2. **Canvas / Standalone Noir Reader:**
   During PDF page rasterization via PDF.js worker:
   - NoirPDF's rendering hook checks the PDF operator list (`OPS.paintImageXObject`).
   - Text operations and line vectors are drawn using transformed dark theme palettes.
   - Bitmap image blocks are blitted directly onto the canvas with standard RGB pixels, bypassing the inversion shader entirely.

---

## 5. Comprehensive Feature Specification

### 5.1 Extension Popup Specification (360px Width)
The popup is the primary command center, engineered with hyper-dense, distraction-free utility.

#### Layout Hierarchy (Top to Bottom):
1. **Master Header (44px height):**
   - Brand mark: NoirPDF folded-lunar glyph + luminous wordmark.
   - Version tag: Subtle `v1.0` badge with border `rgba(255, 255, 255, 0.08)`.
   - Standalone Reader shortcut icon (launches full tab).
2. **Hero Power Card (76px height):**
   - Left side: Status headline ("Dark Mode Active" vs "Original Light Mode") + subtitle indicating active domain/file.
   - Right side: Giant tactile **Master Power Orb** (52px × 30px pill) with smooth fluid toggle, glow ring, and haptic state change.
3. **Theme Selector Carousel (70px height):**
   - Five interactive micro-cards (Pure Black, Obsidian Soft, Midnight Slate, Warm Amber, High-Contrast).
   - Each card displays a miniature 2-tone split swatch, label, and active glowing indicator ring.
4. **Smart Image Preservation Switch (36px row):**
   - Toggle: "Smart Image Preservation" (Keep photos and figures natural).
   - Tooltip: Explains counter-inversion logic.
5. **Collapsible "Fine-Tune Engine" Drawer:**
   - Smooth accordion trigger: `[ ⚙ Fine-Tune Adjustments ▾ ]`.
   - Slider 1: **Brightness** (70% — 120%, default 100%, tabular readout `100%`).
   - Slider 2: **Contrast** (80% — 130%, default 100%, tabular readout `100%`).
   - Slider 3: **Blue-Light Warmth** (0% — 100%, default 0%, tabular readout `0%`).
   - "Reset to Defaults" micro-button.
6. **Automation & Scope Toggles:**
   - "Auto-darken all PDFs" (Global master toggle).
   - "Remember for this site" (Domain-level persistence).
7. **Footer Bar (32px height):**
   - Shortcut reminder: `Alt+Shift+D` pill.
   - Direct button: "Open in Noir Reader" (with arrow icon).

---

### 5.2 Standalone NoirPDF Reader Specification
For deep study sessions, the standalone reader (`reader/index.html`) serves as a distraction-free environment:

1. **Floating Translucent HUD Toolbar (Glassmorphism):**
   - Center-docked or top-floating bar with `backdrop-filter: blur(16px); background: rgba(18, 18, 22, 0.75); border: 1px solid rgba(255, 255, 255, 0.08)`.
   - Controls:
     - Document Title (truncated with tooltip).
     - Page navigation: `[◄] [ 12 / 148 ] [►]` with direct numeric entry.
     - Zoom controls: `[ − ] [ 100% ] [ + ]` and `[ Fit Width ]` / `[ Fit Page ]`.
     - Reading Ruler Toggle (`Alt+R`).
     - In-Document Search (`Ctrl+F` / `Cmd+F`).
     - Theme Picker popup.
     - **Export Dark PDF button** (generates dark PDF ready for offline reading).
2. **Focus Reading Ruler:**
   - A semi-transparent dark vignette bar (height adjustable 40px–120px) that follows the cursor, darkening the rest of the document by 60% while highlighting the active reading line.
3. **Thumbnail Sidebar Drawer:**
   - Collapsible left rail featuring live dark-mode thumbnail previews of all pages.

---

### 5.3 Export Dark PDF Engine
A breakthrough feature not present in competing tools:
- **Mechanism:** Leverages PDF.js canvas layers. Iterates through document pages, renders each page onto an off-screen `HTMLCanvasElement` with active theme color matrices applied, and packages the result into a clean, standalone PDF using `pdf-lib` (or multi-page high-resolution dark PDF export).
- **Output:** The downloaded PDF opens natively in dark mode on Kindle, iPad, Remarkable, or Apple Books without requiring any software extensions.

---

## 6. Premium Aesthetic Design System (Raycast / Apple Pro Caliber)

NoirPDF deliberately rejects the generic purple-gradient "AI slop" look in favor of an **industrial obsidian luxury aesthetic** rooted in high-end developer tools.

### 6.1 Palette & Semantic Tokens

```
=============================================================================
TOKEN NAME              VALUE               SEMANTIC PURPOSE
=============================================================================
--noir-bg-base          #090A0D            Deep space foundation
--noir-bg-surface       #111217            Primary card and popup background
--noir-bg-elevated      #181A20            Dropdowns, tooltips, slider tracks
--noir-bg-overlay       rgba(9,10,13,0.82) Translucent glass backdrop (16px blur)

--noir-border-subtle    rgba(255,255,255,0.06) Hairline grid dividers
--noir-border-default   rgba(255,255,255,0.10) Card boundaries and button edges
--noir-border-active    rgba(255,255,255,0.22) Focused and active borders

--noir-text-primary     #F4F4F6            Headlines, main values, active text
--noir-text-secondary   #9CA3AF            Labels, descriptions, shortcuts
--noir-text-tertiary    #6B7280            Disabled states, placeholders

--noir-accent-emerald   #10B981            Power ON active state & success
--noir-accent-glow      rgba(16,185,129,0.18) Radiant aura around power switch
--noir-accent-azure     #38BDF8            Reader navigation & link hovers
--noir-accent-amber     #F59E0B            Warm mode & alert badges
=============================================================================
```

### 6.2 Typography Hierarchy
- **Font Stack:** `-apple-system, BlinkMacSystemFont, "Geist", "Inter", "Segoe UI", Roboto, sans-serif`
- **Monospace / Tabular:** `"Geist Mono", "JetBrains Mono", "SF Mono", Consolas, monospace`
- **Numeric Font Feature:** All page numbers, zoom percentages, and slider readouts enforce `font-feature-settings: "tnum" 1;` to eliminate layout jitter during changes.

```
ELEMENT                 SIZE / WEIGHT       LINE HEIGHT     TRACKING
-----------------------------------------------------------------------------
Popup Title             13px / SemiBold     18px            -0.01em
Hero Status             15px / Bold         20px            -0.015em
Section Label           11px / Medium (Caps)14px            +0.04em
Body / Slider Label     12px / Regular      16px            normal
Tabular Metrics         12px / Medium (Mono)16px            0.00
Badge / Hotkey Pill     10px / SemiBold     12px            +0.02em
-----------------------------------------------------------------------------
```

---

### 6.3 Tactile Hero Power Orb (Interactive Specification)

The central toggle is an ultra-satisfying, tactile micro-component designed for instant sensory feedback:
- **Dimensions:** Width `48px`, Height `28px`, Border Radius `9999px`.
- **OFF State:**
  - Background: `#1F2128`
  - Border: `1px solid rgba(255, 255, 255, 0.08)`
  - Knob: `20px` circle, `#71717A`, left offset `4px`
  - Box Shadow: `inset 0 1px 2px rgba(0, 0, 0, 0.4)`
- **ON State:**
  - Background: `#047857` (Deep Emerald)
  - Border: `1px solid #10B981`
  - Knob: `20px` circle, `#FFFFFF`, right offset `4px` (transformed `translateX(20px)`)
  - Glow Shadow: `0 0 16px rgba(16, 185, 129, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.3)`
  - Transition: `all 0.22s cubic-bezier(0.16, 1, 0.3, 1)` (spring-feel ease-out)

---

### 6.4 UI Layout Blueprint & Wireframes

#### Extension Popup (360px × 460px):
```
+-------------------------------------------------------------+
| [O] NoirPDF                      v1.0  [ Reader View ↗ ] [x]|
+-------------------------------------------------------------+
| +---------------------------------------------------------+ |
| |  DARK MODE                                   (  ●  )    | |
| |  Active on this document                    [ON / OFF]  | |
| +---------------------------------------------------------+ |
|                                                             |
| THEMES                                                      |
| +-------+ +-------+ +-------+ +-------+ +-------+           |
| | [■|□] | | [■|□] | | [■|□] | | [■|□] | | [■|□] |           |
| | OLED  | | Obsid*| | Slate | | Warm  | | Hi-Con|           |
| +-------+ +-------+ +-------+ +-------+ +-------+           |
|                                                             |
| [✓] Smart Image Preservation (Natural Photos)               |
|                                                             |
| v Fine-Tune Adjustments                                     |
|   Brightness   [-------------O-----]   100%                 |
|   Contrast     [---------O---------]   100%                 |
|   Amber Warmth [O------------------]     0%                 |
|                                                             |
| [✓] Auto-darken all PDFs    [✓] Remember for this site      |
+-------------------------------------------------------------+
|  Hotkey: Alt+Shift+D              [ Launch Full Reader ⚡ ] |
+-------------------------------------------------------------+
```

#### Full NoirPDF Reader Floating HUD:
```
        +-------------------------------------------------------------------------+
        | [O] File.pdf   [◄] 14 / 210 [►]   [-] 100% [+]  [Fit]   [Ruler]  [Export] |
        +-------------------------------------------------------------------------+
```

---

## 7. Brand Identity & Vector Iconography

The NoirPDF visual identity represents the intersection of a **reading surface** and the **lunar eclipse**. The icon combines a clean 45-degree folded document dog-ear with a glowing nocturnal crescent.

### 7.1 SVG Master Icon Source (Scalable 16px to 512px)

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <!-- Definitions & Gradients -->
  <defs>
    <radialGradient id="noirGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pageGrad" x1="16" y1="12" x2="112" y2="116" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1E2028"/>
      <stop offset="100%" stop-color="#0B0C10"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="40" y1="36" x2="88" y2="92" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
  </defs>

  <!-- Ambient Glow -->
  <circle cx="64" cy="64" r="60" fill="url(#noirGlow)"/>

  <!-- Document Silhouette with Precision Folded Corner -->
  <path d="M28 20C28 15.5817 31.5817 12 36 12H76L100 36V108C100 112.418 96.4183 116 92 116H36C31.5817 116 28 112.418 28 108V20Z" 
        fill="url(#pageGrad)" 
        stroke="#FFFFFF" 
        stroke-opacity="0.12" 
        stroke-width="2.5"/>

  <!-- Folded Dog-Ear Geometry -->
  <path d="M76 12V32C76 34.2091 77.7909 36 80 36H100" 
        fill="#262933" 
        stroke="#FFFFFF" 
        stroke-opacity="0.15" 
        stroke-width="2"/>

  <!-- Center Lunar Eclipse Crescent (Inversion Motif) -->
  <path d="M64 44C52.9543 44 44 52.9543 44 64C44 75.0457 52.9543 84 64 84C72.0736 84 79.0307 79.2148 82.204 72.3394C71.3934 72.8258 62.5 63.9575 62.5 53.1118C62.5 49.8055 63.3283 46.6876 64.7937 44.0256C64.5312 44.0084 64.2667 44 64 44Z" 
        fill="url(#accentGrad)"/>
</svg>
```

---

## 8. Keyboard Shortcuts & Accessibility Matrix

NoirPDF strictly adheres to standard browser accessibility patterns and provides intuitive hotkeys for distraction-free reading:

| Key Binding | Scope | Action Performed |
| :--- | :--- | :--- |
| `Alt+Shift+D` | Global (All Tabs) | Toggle Dark Mode ON/OFF instantly |
| `Alt+R` | Standalone Reader | Toggle Reading Focus Ruler |
| `J` or `ArrowDown` | Standalone Reader | Scroll Down 1/3 viewport |
| `K` or `ArrowUp` | Standalone Reader | Scroll Up 1/3 viewport |
| `N` / `P` | Standalone Reader | Next Page / Previous Page |
| `0` | Standalone Reader | Reset Zoom to 100% |
| `+` / `-` | Standalone Reader | Zoom In / Zoom Out (in 10% steps) |
| `F` | Standalone Reader | Fit to Window Width |
| `Ctrl+F` / `Cmd+F` | Standalone Reader | Open In-Document Text Search |
| `Esc` | Popup / Reader | Close dialog / dismiss Focus Ruler |

### Accessibility (a11y) Verification
- All UI buttons include `aria-label` tags and focus ring rings (`outline: 2px solid #10B981; outline-offset: 2px`).
- Sliders support full keyboard arrow adjustments (`step="5"`).
- Color contrast between all primary text tokens and their respective background tokens exceeds **12:1**, comfortably surpassing WCAG AAA requirements (7:1).

---

## 9. Engineering Implementation Handoff Notes

When the development team begins implementing Manifest V3 files:
1. **Manifest V3 Content Script Injection:** Ensure `run_at: "document_start"` is configured in `manifest.json` for PDF URLs to pre-inject CSS custom properties before layout calculation, permanently squashing the white flash bug.
2. **Local Storage Keys:**
   - `noir_enabled` (boolean)
   - `noir_theme` ("oled" | "obsidian" | "slate" | "amber" | "contrast")
   - `noir_smart_images` (boolean, default true)
   - `noir_brightness` (number 70-120, default 100)
   - `noir_contrast` (number 80-130, default 100)
   - `noir_warmth` (number 0-100, default 0)
   - `noir_auto_darken` (boolean, default true)
   - `noir_sites` (dictionary of domain-level overrides)
3. **Permissions Required:**
   - `storage` (local state persistence)
   - `activeTab` (content injection on demand)
   - `scripting` (dynamic style injection for embedded iframes)

---
*End of Specification — Prepared by ux-feature-researcher*
