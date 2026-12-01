# Outfit Studio (AI 换装)

An AI virtual try-on studio app for ai-space.

## Features

- **Person Photo + Garment Reference or Prompt**: Upload a clear full-body or upper-body photo (JPG, PNG, WebP up to 25 MB; oversized photos are automatically optimized in-browser for fast upload), optionally attach a clothing reference image, or describe the outfit change in Chinese or English.
- **Garment Scope & Fidelity**: Choose Full Outfit, Top Only, Bottom Only, or Outerwear, and toggle pose & background preservation.
- **Before / After Comparison**: Drag the interactive split slider, view side-by-side, inspect full-screen in a lightbox, download, or click **Style Further** to iteratively layer another garment onto a generated result.
- **Local Lookbook**: Every try-on is persisted locally in SQLite under `SPACE_APP_DATA_DIR` so you can browse, compare, regenerate, and download offline.
- **Bilingual & Theme-aware**: Full Chinese (`中`) and English (`EN`) UI with System / Light / Dark themes.

## Model Configuration

Outfit Studio uses ai-space's `POST /api/model/image` endpoint under the tag `tryon` (defaulting to `codex/intermediate` in `space.yaml`). You can override the picture model anytime in **Space Settings → Models** without editing the app.

## Privacy

Photos and results are stored in your Space. Generating sends the person photo and the clothing reference to the picture model your Space uses. With the default codex runtime, that is OpenAI.

## Install

Install it from the app store in your Space, or run `space app install outfit-studio`. It needs a picture model (a codex runtime by default).

MIT licensed.
