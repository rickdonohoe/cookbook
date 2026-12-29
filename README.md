# cookbook
Public UK-friendly cookbook website with credited recipe sources.

## Maintaining the published index

The home page includes a static recipe index for a stable, fast first paint. After adjusting `recipes.json`, `photo-sizes.json` or `app-v5.js`, run `node build-home.cjs` and commit the regenerated `index.html` with the changes. The browser still refreshes recipe data from JSON and verifies the snapshot for freshness.

Keep source and thumbnail image ratios unchanged. In `photo-sizes.json`, dimensions are `[originalWidth, originalHeight, thumbWidth, thumbHeight, smallWidth, smallHeight]`; the final two values are optional and describe the responsive `small-food-*.webp` files. Regenerate the corresponding thumbnail variants whenever replacing a photo. Thumbnails use matching aspect ratios, never cropping.

The public website contains only the public recipe data and assets. The private recipe Markdown collection remains separate.
