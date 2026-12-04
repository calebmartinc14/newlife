# NewLife 3D

A Spanish-language academic concept website about two prosthesis proposals in Granada: a made-to-measure hand and a catalog forearm. It includes a scrolling website, an interactive 3D demonstration, and an integrated **10-slide presentation**.

The proposed AI, IoT, cloud, and manufacturing services are project concepts. The implemented software is the website and its presentation interface. Real photographs show independent prosthetics initiatives, with source and license credits; they do not depict NewLife clients or products.

## Features

- Responsive sections covering the idea, product, process, enabling technologies, sustainability, market, and future research.
- Presentation mode with slide selection, arrow-key navigation, touch gestures, and optional fullscreen.
- A visual **Vista general** overview with ten selectable slide cards and five previews. Slide 5 shows two reference photographs, also visible below the interactive demo on the page.
- The page and deck answer four questions about the problem, the proposals, digital workflows, and validation, closing with a request for a pilot partner. The **Guion de defensa** includes a seven-minute run of show and sample answers to investor-style questions.
- The live 3D demo uses geometry from two credited prosthesis designs: the Raptor Reloaded hand and the Kwawu 4.0 forearm socket. Switch between them, separate and revise the wrist cuff, or remove and replace the forearm module. Rotation and zoom work with mouse, touch, keyboard, or on-screen controls, with static previews as a fallback.
- Presentation focus management, live slide announcements, and reduced-motion styles.
- Responsive WebP photographs with JPEG fallbacks; slide images render on first visit.
- Proportionate photo and diagram frames with separate captions; mobile slides show visuals immediately below their headings.
- Visible content and expanded navigation when JavaScript is unavailable.
- Skip-to-content navigation, accessible active-section indicators, and public references.
- A dated manufacturer comparison and research citations shared with the relevant slides.
- Canonical and social-card metadata with an editable local sharing preview.
- Static HTML, CSS, and JavaScript; no package installation or build step.

## Run locally

From the repository root, with Python 3 installed:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open <http://localhost:8000>. Stop the server with `Ctrl+C`.

The website uses Google Fonts over the network and falls back to system sans-serif fonts. All site images and scripts are local.

The published URL is **https://calebmartinc14.github.io/newlife/**. Canonical, Open Graph, and Twitter/X metadata use this address and a local 1200×630 PNG preview. To update the preview, edit `dist/assets/social-preview.svg` and run `python scripts/render_social_preview.py` with the optional browser tooling below. If the hosting URL changes, update the metadata and `SITE_URL` in `scripts/check_site.py`.

### Presentation controls

Click **Presentar** or **Presentar el proyecto** to start from the cover. **Vista general** opens a visual slide overview with the most recently viewed slide marked; the same control is available inside the presentation. See **Guion de defensa** on the scrolling page to rehearse before starting. Leave the final **Petición a los inversores** slide visible to start the discussion.

| Control | Action |
| --- | --- |
| Arrow keys / Page Up / Page Down in slide view | Previous or next slide |
| Home / End in slide view | First or last slide |
| Slide selector | Jump to a slide |
| Vista general | Show all ten slide cards and select any slide |
| Arrow keys / Home / End on overview cards | Move focus between cards |
| Enter on an overview card | Open that slide |
| Volver / Esc in the overview | Resume the current slide |
| Horizontal swipe | Previous or next slide on touch devices |
| Ver apartado web | Close the presentation and open its associated section |
| Esc / Volver a la web | Close the presentation |

Fullscreen depends on browser support. A browser may consume the first Escape press to leave fullscreen.

On the page, choose **Abrir visor 3D**. The same WebGL viewer loads automatically on slide 4. For the hand, choose **Separar soporte** then **v02 · Más holgura**. For **Antebrazo AF-01**, choose **Separar módulo** then **Colocar recambio**. These changes illustrate the two academic workflows using external reference geometry. With the model focused, use the arrow keys to rotate or tilt, `+`/`−` to zoom, and `0` to reset the camera. Dragging or pinching over the model in the presentation does not advance the slide.

## Repository layout

```text
newlife-site/
├── .github/workflows/     # Automated checks and manual Pages deployment
├── .openai/hosting.json   # Existing project-specific hosting configuration
├── dist/                 # Editable website and deployment root
│   ├── assets/           # Reference photos, diagrams, 3D meshes, and sharing preview
│   ├── index.html        # Page content, references, and presentation shell
│   ├── site.css          # Theme, page layout, navigation, and illustrations
│   ├── site.js           # Navigation, scroll status, and optional reveal effects
│   ├── presentation.css  # Presentation-only styles
│   ├── presentation.js   # Slide content and presentation behavior
│   └── hand-viewer.js    # WebGL renderer and controls for both models
├── docs/                 # Project review and asset credits
├── scripts/              # Static/browser checks and optional image optimization
└── CONTRIBUTING.md
```

**`dist/` is the source of truth**, despite its conventional build-output name. Edit the site files directly and keep them in Git. No build is required to deploy; maintenance scripts regenerate individual assets when needed.

The parent workspace contains `source-docs/` (the assignment and class notes in PDF) and `tools-temp/` (one-off editing scripts, download/transfer helpers, note images, and a deployment archive). The source PDFs are not published with the site. The Git repository starts at `newlife-site/`.

## Checks

Install Python **3.10+** and Node.js **24+**, then run:

```sh
python scripts/check_site.py
```

The checker verifies page metadata, canonical/sharing URLs, the sharing PNG's dimensions, unique IDs, image alternative text and dimensions, local assets (including `srcset`), fragment links, ARIA target references, slide-section destinations, and JavaScript syntax. It resolves local paths with exact filename casing for compatibility with GitHub Pages. It does not fetch external links.

### Browser checks

Install the optional browser tooling, then run:

```sh
python -m pip install playwright==1.65.2
python -m playwright install chromium
python scripts/check_browser.py
```

The browser check starts and stops its own local preview server. It covers disabled/failed JavaScript, responsive navigation, WebP selection, photo layout, all ten slides at desktop and mobile sizes, overview navigation, keyboard controls, focus, fullscreen, and swipes. It also checks 3D rotation, zoom, pause, reset, both model workflows, and fallbacks when WebGL, the script, or a mesh is unavailable. It blocks remote font requests to exercise the system-font fallback. Use `--screenshots EXISTING_DIRECTORY` to save page, slide, overview, and demo screenshots.

GitHub Actions runs static, browser, and Chromium axe-core accessibility/reflow checks on pushes and pull requests. See [CONTRIBUTING.md](CONTRIBUTING.md) for the optional accessibility tooling, Firefox/WebKit commands, and additional manual checks. The latest review is in [ACCESSIBILITY_REVIEW.md](docs/ACCESSIBILITY_REVIEW.md).

## Image maintenance

The optimized images are ready to serve. To regenerate them after editing the JPEG working masters:

```sh
python -m pip install Pillow==13.0.0
python scripts/optimize_images.py
```

This produces 640, 1024, and 1536-pixel-wide WebP copies. The current full-size pair totals **403,140 bytes**, compared with **782,963 bytes** for the JPEG pair: **48.5% smaller**. The 640-pixel pair totals about **88 KB**. Browsers select an appropriate variant using `<picture>` and `srcset`.

To re-import the original licensed photographs and regenerate all variants, run `python scripts/optimize_images.py --download`. The import verifies source checksums and creates the 1536×1024 JPEG working masters. See [asset credits](docs/ASSET_CREDITS.md) for photo context, sources, licenses, and modification details.

See [3D asset credits and regeneration](docs/ASSET_CREDITS.md#3d-reference-models) for the pinned CAD sources and the optional commands to regenerate the two display meshes and previews. The deployed site does not need those modeling tools.

## GitHub repository

The project repository is [calebmartinc14/newlife](https://github.com/calebmartinc14/newlife).

To get a local copy:

```sh
git clone https://github.com/calebmartinc14/newlife.git
```

From the repository root, review and publish future changes with:

```sh
git status
git diff
git add dist README.md CONTRIBUTING.md docs scripts .github .gitignore .gitattributes .editorconfig
git commit -m "Update site"
git push origin main
```

### Deploy with GitHub Pages

1. In the GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions → Deploy GitHub Pages → Run workflow** and select `main`.
3. After validation and deployment complete, use the URL shown in the deployment job or Pages settings.

Deployment is manually triggered. Run the workflow again to publish later updates. The workflow uploads only `dist/`, and relative asset paths support the GitHub Pages project URL `https://calebmartinc14.github.io/newlife/` once Pages is enabled and deployed.

For other static hosts, set the publish directory to `dist` and leave the build command empty.

## Project review and next steps

See [the project review](docs/PROJECT_REVIEW.md) for the folder analysis, completed improvements, and remaining recommendations. [Research notes](docs/RESEARCH_NOTES.md) document the dated manufacturer comparison and research sources. Useful follow-ups include real screen-reader/native Safari testing, a performance benchmark, and the owner's licensing decision.

## Licensing

A code license has not been selected. The reference photographs have their own documented licenses; see [asset credits](docs/ASSET_CREDITS.md) for their attribution and the remaining logo/earlier-artwork provenance details.
