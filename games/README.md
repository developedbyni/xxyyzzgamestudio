# Games Folder

Each subfolder inside `games/` is automatically listed in the launcher as a game.

## How it works

1. **Add a game**: Create a new folder inside `games/` (for example `games/My Game/`) and place your `index.html` (or any `.html` file) inside it.
2. **Rename a game**: Rename its subfolder inside `games/`.
3. **Update a game**: Edit the `.html` file inside its folder. Changes appear live on the site as soon as you reload or click Sync Repo.
4. **Optional artwork & metadata**:
   - Add `cover.jpg` (or `.png` / `.webp`) for vertical cover art, or `banner.jpg` for the hero backdrop.
   - Add `meta.json` with optional fields like `{"description": "...", "version": "0.1.0"}`.
