![VJ-1 Banner](assets/banners/vj1-banner.jpg)

# VJ-1

Hey — I'm **Vinay**. **VJ-1** is where I collect small, practical tools I built during my First Semester whenever I ran into an everyday annoyance that kept slowing me down.

My goal here is simple: if a problem bugged me enough that I put together a fix for it (with a little help from AI along the way), I'd rather share it openly here so anyone else dealing with the same headache can use it right away—free, private, and running locally on your own machine.

---

## First Semester Projects

| Project | What problem it solves | Folder |
| :--- | :--- | :--- |
| **ThumbnailTester** | See how your video thumbnail and title actually look inside a real YouTube feed before you publish | [`First_Semester/ThumbnailTesterai.com`](First_Semester/ThumbnailTesterai.com) |
| **UIExtract** | Grab the colors, fonts, spacing, and component styles from any live webpage in one click | [`First_Semester/UIExtractAi`](First_Semester/UIExtractAi) |
| **NoirPDF** | Stop blinding white PDFs from hurting your eyes late at night without ruining photos or charts | [`First_Semester/NoirPDF`](First_Semester/NoirPDF) |

---

## 1. ThumbnailTester

![ThumbnailTester Banner](assets/banners/thumbnail-tester-banner.jpg)

### Why I built it
Every time you spend hours designing a thumbnail, it looks huge and crisp inside your editor—until you upload it to YouTube and realize the title gets cut off, the timestamp covers the bottom-right corner, or it blends right into the thumbnails next to it. I wanted a quick, zero-upload way to drop an image in and see how it actually competes in a real feed before hitting publish.

### What it does
- Lets you drag and drop thumbnail variations (`A / B / C / D`) and edit your video title, channel name, view count, and duration locally in the browser.
- Previews your video side-by-side inside a realistic YouTube feed (Desktop, Mobile, Sidebar, and Arena views).
- Includes quick visual checks like squint blur, black-and-white contrast, and safe-zone overlays so you can spot weak spots fast.

### How it looks

| Landing Page | Live Feed Studio |
| :---: | :---: |
| ![ThumbnailTester Home](assets/screenshots/thumbnail-tester-home.png) | ![ThumbnailTester Studio](assets/screenshots/thumbnail-tester-studio.png) |

### Run it locally
```sh
cd First_Semester/ThumbnailTesterai.com
npm install
npm run dev
```
More details inside [`First_Semester/ThumbnailTesterai.com/README.md`](First_Semester/ThumbnailTesterai.com/README.md).

---

## 2. UIExtract

![UIExtract Banner](assets/banners/uiextract-banner.jpg)

### Why I built it
Whenever I come across a clean website and want to understand how its visual hierarchy works—what grays it uses, how big its headings are relative to body text, or how much border radius gives it that feel—digging through DevTools element by element gets tedious fast. I wanted one button that reads the page's live styles and hands me a clean, reusable breakdown.

### What it does
- Scans the current webpage locally in Chrome (`Alt+Shift+E` or toolbar popup) to pull out colors, typography, spacing, border radii, shadows, and `:root` CSS variables.
- Includes an **Inspect** picker mode to click any button, card, or section on a page and isolate its exact styling.
- Exports clean tokens as Tailwind CSS (`v3` / `v4`), Shadcn theme variables, Design Tokens JSON, or structured prompts, and lets you save and merge snaps locally.

### How it looks

<p align="center">
  <img src="assets/screenshots/uiextract-popup.png" alt="UIExtract Extension Popup" width="380" />
</p>

### Load in Chrome
Open `chrome://extensions/`, turn on **Developer mode**, click **Load unpacked**, and select `First_Semester/UIExtractAi`.  
More details inside [`First_Semester/UIExtractAi/README.md`](First_Semester/UIExtractAi/README.md).

---

## 3. NoirPDF

![NoirPDF Banner](assets/banners/noirpdf-banner.jpg)

### Why I built it
Studying from research papers, lecture slides, and textbooks late at night means staring at massive bright white PDF pages even when the rest of your computer is in dark mode. Most dark-mode extensions either flash white before loading, turn photos and diagrams into creepy X-ray negatives, or fail completely on local `file://` PDFs. I built NoirPDF so reading PDFs at 2 AM feels easy on the eyes.

### What it does
- Toggles dark mode on web and embedded PDFs instantly (`Alt+Shift+D`) with five tuned presets (**Pure Black**, **Obsidian**, **Slate**, **Amber**, **Hi-Con**).
- Keeps images, diagrams, and charts in their natural colors instead of inverting them into negatives.
- Includes a full **NoirPDF Reader** workstation where you can drop any local PDF, search text, use a focus ruler, and export a darkened copy—100% locally in your browser with zero uploads.

### How it looks

| Extension Popup | NoirPDF Reader |
| :---: | :---: |
| <img src="assets/screenshots/noirpdf-popup.png" alt="NoirPDF Popup" width="320" /> | ![NoirPDF Reader](assets/screenshots/noirpdf-viewer.png) |

### Load in Chrome
Open `chrome://extensions/`, turn on **Developer mode**, click **Load unpacked**, and select `First_Semester/NoirPDF/extension`.  
More details inside [`First_Semester/NoirPDF/README.md`](First_Semester/NoirPDF/README.md).

---

## License

All three projects in **VJ-1** are open source under the [MIT License](LICENSE) — free to use, study, modify, and share.
