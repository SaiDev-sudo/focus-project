# ⌨️ PostFocus — Keyboard Post Navigator

A Chrome Extension to navigate and focus posts on any webpage using keyboard shortcuts.

## 🚀 Installation

1. Download or clone this folder
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked**
5. Select this folder (`focus-post-extension/`)
6. The extension icon will appear in your toolbar

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `J` | Focus next post |
| `K` | Focus previous post |
| `↓` / `→` | Focus next post (Arrow keys) |
| `↑` / `←` | Focus previous post (Arrow keys) |
| `Enter` | Open the focused post |
| `O` | Open focused post in new tab |
| `Esc` | Exit focus mode |

## ✅ Supported Sites

Works on most social/content sites including:
- **Twitter / X** (`x.com`, `twitter.com`)
- **Reddit** (old & new reddit, `reddit.com`)
- **LinkedIn** feed
- **Hacker News** (`news.ycombinator.com`)
- **Facebook** feed
- Any site with `<article>` tags or repeating post cards

## ⚙️ Settings (Popup)

Click the extension icon to:
- Toggle the extension on/off
- Enable/disable arrow key navigation
- Toggle background dimming
- Toggle smooth scrolling
- Rescan posts on the current page

## 📁 File Structure

```
focus-post-extension/
├── manifest.json       # Extension config (Manifest V3)
├── content.js          # Main logic: post detection & keyboard nav
├── content.css         # Focus highlight + dim overlay styles
├── popup.html          # Extension popup UI
├── popup.js            # Popup logic + settings
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```
