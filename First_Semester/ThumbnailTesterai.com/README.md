![ThumbnailTester Banner](../../assets/banners/thumbnail-tester-banner.jpg)

# ThumbnailTester

A local, client-side YouTube feed simulator for testing thumbnails and video titles before you publish.

---

## Why I built this

Thumbnails almost always look fine when they're filling your entire design canvas. The moment they land on YouTube next to twenty other videos—shrunk down on a phone screen, cropped near a timestamp badge, or sitting next to bright high-contrast competitors—weaknesses jump out immediately.

I built ThumbnailTester so anyone can drag in a few thumbnail drafts, type in their real title, and see how it actually looks inside a familiar YouTube feed without uploading anything to a server.

---

## What it does

- **Zero-upload privacy:** Images stay in your browser memory and never leave your device.
- **A / B / C / D Variations:** Upload up to four thumbnail candidates and switch between them with one click.
- **Multiple Feed Views:** Check how your video reads across **Desktop**, **Mobile**, **Sidebar**, and **Arena** layouts.
- **Title & Metadata Editor:** Edit the video title (with character count), channel name, view count, duration, and feed slot.
- **Visual Diagnostics:** Test readability with a **Squint Blur** slider, **B&W** mode, and **Safe Box** overlays (to make sure the timestamp doesn't cover important artwork).

---

## Screenshots

| Landing Page | Live Feed Studio |
| :---: | :---: |
| ![ThumbnailTester Home](../../assets/screenshots/thumbnail-tester-home.png) | ![ThumbnailTester Studio](../../assets/screenshots/thumbnail-tester-studio.png) |

---

## Running locally

```sh
npm install
npm run dev
```

Then open the local URL printed in your terminal (usually `http://localhost:4321`).

### Build for production

```sh
npm run build
npm run preview
```
