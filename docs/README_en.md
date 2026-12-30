<br />
<p align="center">
    <img src="../logos/logo,transparent.png" alt="hero" width="250" height="250">
  <h2 align="center" style="font-weight: 600">Illustrate Viewer</h2>
  <p align="center">
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/releases/latest"><img src="https://img.shields.io/github/v/release/NineNightMeow/Illustrate-viewer?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/stargazers"><img src="https://img.shields.io/github/stars/NineNightMeow/Illustrate-viewer?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/releases"><img src="https://img.shields.io/github/downloads/NineNightMeow/Illustrate-viewer/total?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/LICENSE"><img src="https://img.shields.io/github/license/NineNightMeow/Illustrate-viewer?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow"><img src="https://img.shields.io/badge/%F0%9F%8E%89_Create_by_Natsuki-pink?style=flat-square" /></a>
  </p>

  <p align="center">
    An open-source, lightweight, modern illustration manager and viewer.
    <br />
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/" target="blank"><strong>🌎 GitHub Repository</strong></a>&nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/releases" target="blank"><strong>📦️ Download</strong></a>&nbsp;&nbsp;&nbsp;&nbsp;
  </p>

<p align="center">
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/README.md" target="blank"><strong>🇨🇳 简体中文</strong></a>&nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/docs/README_jp.md" target="blank"><strong>🇯🇵 日本語</strong></a>&nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/docs/README_en.md" target="blank"><strong>🇺🇸 English</strong></a>&nbsp;&nbsp;&nbsp;&nbsp;
    <br />
  </p>
</p>

![images](https://github.com/NineNightMeow/Illustrate-viewer/raw/main/image.png)

---

I started collecting illustrations back when I had just entered middle school. What began as a collection of a few dozen or a few hundred images grew into several thousand over time. At the same time, the collection became increasingly diverse, with different art styles, different artists, and vague default filenames. By then, it was already too late to open, sort, and rename every file manually.

Later, after I became an artist myself, the problem grew even more obvious whenever I wanted to find references or a particular design while drawing. Before opening SAI2 or CAD, I would spend ages rummaging through folders.

So I began wondering whether there could be a lightweight app designed specifically from the perspective of illustration collectors and artists. That idea became the original design philosophy behind Illustrate Viewer.

---
## ✨ Features

- 🖼️ Local-first image library and reference management
- 📂 Browse local folders directly—no importing or copying required
- 📚 Manage multiple libraries and switch between them quickly
- 🗂️ Virtualized gallery for smooth browsing of large image collections
- 👀 Quick Preview and a full-featured image viewer
- 🪟 Standalone reference window with always-on-top, zoom, pan, and opacity controls
- ❤️ Favorites, collections, tags, and smart collections
- 🔍 Image search and multi-criteria filtering
- 🎨 Dominant-color analysis, color picker, and image color information
- 🧬 Image fingerprints and similar/duplicate image detection
- ℹ️ Metadata such as image dimensions, format, and transparency
- 🌓 Light/Dark/System theme modes
- 🌈 Multiple theme accent colors
- 💎 Liquid Glass interface effects
- 🖼️ Custom application backgrounds
- ⌨️ Keyboard shortcut system and shortcut reference page
- 🌏 Simplified Chinese/Traditional Chinese/English/Japanese
- 💾 Local SQLite metadata storage
- 🔒 Runs locally with no dependency on cloud services
- 🚀 Lightweight build based on Vue 3 + TypeScript + Tauri 2

## 0.1.1

Incomplete scans preserve favorites, tags and collections. This update fixes blank galleries and off-center previews, adds editable smart collection rules and shows analysis progress on Library cards. [Release notes and recovery instructions (Chinese)](RELEASE_NOTES_v0.1.1.md)

## 📢 Todo List

- [x] 🖼️ Local-folder image libraries
- [x] 🗂️ Virtualized image gallery
- [x] 👀 Quick Preview
- [x] 🔎 Full Viewer
- [x] 🪟 Standalone Reference Window
- [x] ❤️ Favorites system
- [x] 📁 Collections system
- [x] 🏷️ Tags system
- [x] ✨ Smart collections
- [x] 🔍 Search and combined filters
- [x] 🎨 Dominant-color analysis and color picker
- [x] ℹ️ Image metadata analysis
- [x] 🧬 Basic similar/duplicate image detection
- [x] 🌓 Light/Dark/System Mode
- [x] 🌈 Theme accent colors
- [x] 🖼️ Custom backgrounds
- [x] 💎 Liquid Glass
- [x] ⌨️ Keyboard shortcut system
- [x] 🤟 Multilingual support
- [x] ⚡ Thumbnail cache and task queue
- [x] 🛡️ Database migration and recovery safeguards
- [x] 🖥️ DPI handling and reference-window geometry restoration
- [x] 🚀 Virtualization and performance optimization for large libraries
- [ ] 🧪 More comprehensive real-world performance testing with 10k+ images
- [ ] 🤖 Local models / AI-powered automatic tagging
- [ ] 🧠 Intelligent classification and recommendations based on image content
- [ ] 🔎 Natural-language image search
- [ ] 🧬 Embedding/vector similarity search
- [ ] 🏷️ Automatic tags for characters, clothing, composition, scenes, and more
- [ ] 🧹 AI-assisted tag organization and deduplication
- [ ] 🌐 Pixiv artwork search
- [ ] 👤 Pixiv artist/user search
- [ ] 🖼️ Quickly add Pixiv search results to the reference workflow
- [ ] 🔗 Unified search entry point for external image sources
- [ ] 📥 Optional workflow for downloading/saving external images locally
- [ ] 🧩 Plugin/provider extension API
- [ ] ☁️ Optional cross-device metadata synchronization
- [ ] 🖥️ More comprehensive multi-monitor/mixed-DPI testing
- [ ] 📦 Official release and future update mechanism
- [ ] 🖥️ Cross-platform support (Windows/macOS/Linux)
- [ ] ❀ Dedicated optimization for pen displays (?)

---

## 📦️ Installation

### 1. Install the Windows Client

Visit the project's [Releases](https://github.com/NineNightMeow/Illustrate-viewer/releases) page and download the latest version.

The Windows version is currently available as:

- `.exe`: NSIS installer, recommended for most users
- `.msi`: Windows Installer package

After downloading, simply run the installer.

> The current version primarily targets Windows x64.

### 2. System Requirements

- Windows 10 version 1809 or later
- Windows 11
- x64 architecture
- Microsoft Edge WebView2 Runtime

Most recent Windows systems already include the WebView2 Runtime.

Uninstalling Illustrate Viewer does not automatically delete your user settings or local metadata.

---

## 🖼️ Basic Usage

1. Launch Illustrate Viewer.

2. Click **Open Folder** and choose a local image folder as your library.

3. Browse images in the gallery and organize your library with search, filters, tags, collections, and other tools.

4. Double-click an image to open it in the Viewer.

5. In the gallery, press:

   - `Space`: Quickly preview an image
   - `S`: Add to/remove from favorites
   - `B`: Open the standalone reference window
   - `Ctrl + F`: Focus the search field
   - `Ctrl + Mouse Wheel`: Adjust gallery thumbnail size

6. In Settings, you can configure:

   - Application language
   - Light/Dark/System Mode
   - Theme accent color
   - Custom background
   - Liquid Glass
   - Keyboard shortcut reference

---

## ⚙️ Development

#### 1. Clone the Project

```sh
git clone https://github.com/NineNightMeow/Illustrate-viewer.git
cd Illustrate-viewer
```
#### 2. Install Dependencies

The project uses pnpm to manage frontend dependencies.
```sh
pnpm install
```

#### 3. Start the Frontend Development Environment

```sh
pnpm dev
```
#### 4. Start the Tauri Desktop Development Environment
```sh
pnpm tauri dev
```

---

## 🔧 Build the Client

If the Releases page does not provide a suitable installer, you can build the client yourself.

#### 1. Prepare the Development Environment

Install the following in advance:

- Node.js
- pnpm
- Rust
- Cargo
- The Windows development prerequisites required by Tauri
#### 2. Install Dependencies
```sh
pnpm install
```
#### 3. Type Check
```sh
pnpm typecheck
```
#### 4. Build the Frontend
```sh
pnpm build
```

#### 5. Build the Windows Client
```sh
pnpm tauri build
```

When the build is complete, the installers can usually be found in:
```
src-tauri/target/release/bundle/
```
__This includes__:
```
nsis/
```
which can be used to generate an `.exe` installer.

__It also includes__:
```
msi/
```
which can be used to generate an `.msi` installer.

---

## ⭐ Support the Project

If Illustrate Viewer helps with your drawing, design, or reference-image organization workflow, please consider giving the project a Star ⭐.

Your support motivates us to keep improving the project.
(Working full steam ahead on the cross-platform version! x)

---

## ✅ Feedback

If you encounter a problem or have a feature suggestion, feel free to submit an Issue or Pull Request.

Issues: [Open one here owo](https://github.com/NineNightMeow/Illustrate-viewer/issues)

When reporting a bug, we recommend including:

- Illustrate Viewer version
- Windows version
- Steps to reproduce the issue
- Relevant screenshots
- Any necessary error logs

This information will help us identify the issue more quickly.
