# Project Larry Portfolio

A standalone React + Vite version of the Project Larry portfolio. The public portfolio does not require Base44, a database, or a login.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL printed in the terminal.
4. Run `npm run build` to create the production site in `dist/`.

## Publish with GitHub Pages

1. Create a GitHub repository and upload the contents of this folder.
2. Make sure the default branch is named `main`.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **GitHub Actions** as the source.
5. Push to `main`. The included workflow builds and publishes the site.

The Vite config uses relative asset paths so it works on a GitHub Pages project URL as well as a custom domain.

## Adding the rest of the showcase images

The first showcase, **Bad Piggies Inspired UI 2026**, is included at `src/assets/bad-piggies-inspired-ui.webp`.

The other project titles are already listed in `src/data/defaults.js`. Add each image to `src/assets/`, import it at the top of that file, then set the matching project's `image` field to the imported image. Until then, those projects appear as text placeholders rather than broken images.

## Remaining externally hosted assets

The original export did not include the profile/checkmark icons, payment icons, or background music. The current static content retains their original public media URLs where available. To make every asset fully independent of Base44 hosting, add the original files locally and update `src/data/defaults.js` and the Discord icon reference in `src/pages/Home.jsx`.
