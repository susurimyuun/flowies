# Purple ASCII Lilies (11 Blooms)

A real-time generative 3D-shaded ASCII bouquet of **11 blooming purple lilies** on a pitch-black canvas, with staggered stem growth, 6-petal unfurling, directional ASCII edge strokes, soft bloom haze, and an endless organic breeze.

## Publish as a Public Link on GitHub Pages

1. Create a new **public** repository on [GitHub](https://github.com/new) (for example, `purple-ascii-lilies`).
2. Upload all files in this folder (or push via Git):
   ```bash
   git init
   git add .
   git commit -m "Add 11 purple ASCII lilies"
   git branch -M main
   git remote add origin https://github.com/<your-username>/purple-ascii-lilies.git
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings → Pages**:
   - Under **Build and deployment**, set **Source** to **Deploy from a branch** (or **GitHub Actions** — a ready-to-use workflow is included in `.github/workflows/pages.yml`).
   - If using **Deploy from a branch**, select **`main`** and **`/ (root)`**, then click **Save**.
4. Wait ~1 minute, and your public link will be live at:
   ```
   https://<your-username>.github.io/purple-ascii-lilies/
   ```

## Local Preview

Simply open `index.html` in any modern browser, or run a local server:
```bash
npx serve .
```
