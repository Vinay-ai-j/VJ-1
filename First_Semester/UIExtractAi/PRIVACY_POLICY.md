# Privacy Policy for UIExtract AI

**Last Updated: August 2026**

## 1. Overview
UIExtract AI ("the Extension") is committed to protecting your privacy. This Privacy Policy explains how our extension operates, what data is processed, and our strict commitment to zero remote data collection.

---

## 2. 100% Local, Client-Side Execution ($0 Remote Servers)
* **Local Processing:** All design extraction, color analysis, typography scanning, and full-page screenshot stitching take place **100% locally on your device** within your Google Chrome browser sandbox.
* **No Remote Analytics or Tracking:** UIExtract AI does not operate remote servers, tracking databases, or third-party telemetry scripts.
* **No Personal Data Collection:** We do not collect, store, transmit, sell, or share any personal information, browsing history, login credentials, or user-identifiable data.

---

## 3. Permissions Justification
UIExtract AI requests only the minimal permissions necessary to provide its core features:
* **`activeTab` & `scripting`:** Used strictly to inspect DOM elements and extract computed CSS variables and typography on the active tab when explicitly clicked by the user.
* **`storage`:** Used solely to cache your recent scan data and saved design merge library locally on your device.
* **`clipboardWrite`:** Allows 1-click copying of extracted prompts, Tailwind configs, and design system tokens to your clipboard.
* **`sidePanel`:** Enables running UIExtract AI as a dedicated browser sidepanel.
* **`unlimitedStorage`:** Allows saving high-fidelity design tokens and design snapshots in your browser without hitting Chrome local storage quotas. All data remains 100% on your local machine. File exports (such as `.tokens.json` and `.cursorrules`) are initiated directly via client-side Blob URLs with no downloads permission required.

---

## 4. Third-Party AI Platforms
When using the "SEND TO" feature (Claude, ChatGPT, Gemini, Lovable, v0), UIExtract AI opens the respective official website and populates your chat input with your extracted design prompt. Interactions on those third-party platforms are governed by their respective privacy policies.

---

## 5. Contact
If you have any questions or feedback regarding this Privacy Policy, please contact the developer via the GitHub repository or Chrome Web Store support page.
