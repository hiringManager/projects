# JD — Live projects

A quiet, dark-mode index of projects published on GitHub Pages by [JD](https://github.com/hiringManager).

This folder is the complete, self-contained site. The page asks the GitHub API which public repositories have Pages enabled, then builds the project list and a small profile summary from GitHub. When a new Pages site is published, it appears here automatically — no rebuild required. Results are cached in `localStorage`, with a small offline snapshot as a fallback.

## Deploy to GitHub Pages

The simplest route is to copy the contents of this folder to the root of a GitHub repository (or a `/docs` folder), then:

1. Push to `main`.
2. Open **Settings → Pages** in the repository.
3. Choose **Deploy from a branch**, select `main`, and choose `/ (root)` or `/docs`.
4. Save. GitHub will publish the site at:

   - `https://hiringManager.github.io/<repo-name>/` for a project site, or
   - `https://hiringManager.github.io/` if the repository is named `hiringManager.github.io`.

There is no build step. `.nojekyll` is included so GitHub serves the files as-is.

If you deploy with GitHub Actions and want to publish this folder directly, set the upload path to `Projects Portfolio`.

The index automatically excludes the Pages site that is serving it, so it never lists itself.

## Optional notes

The site works with zero configuration. To give a project a hand-written title, summary, or preview, add it to `assets/js/projects.js`:

```js
curated: {
  "my-repo": {
    title: "My Project",
    screenshot: "assets/images/my-repo.gif",
    summary: "A short, human description of what it does."
  }
}
```

You can also skip the config: save an animated preview as `assets/images/<repo-name>.gif` and it will be picked up automatically. Anything else falls back to the repository name, description or README, and a live screenshot from [Microlink](https://microlink.io) — or, if those fail too, an animated placeholder so every card still moves.

To keep specific projects at the top of the index regardless of their last update, list their repository names in `pinned` inside `assets/js/projects.js`:

```js
pinned: ["zdravo", "private-investigator-licensing"]
```

Pinned projects appear in that order; everything else is sorted by most recent push.

## Local preview

Preview over HTTP so the page can reach the GitHub API:

```sh
python -m http.server 4173
```

Then open `http://localhost:4173/Projects%20Portfolio/`.

## Notes

- The index refreshes on load, every 10 minutes, when the tab becomes active again, and whenever the refresh button is pressed.
- New projects discovered during a refresh get a small toast notification.
- The header pulls JD's name, location, avatar, repository count, join year, and YouTube link from GitHub.
- GitHub allows 60 unauthenticated API requests per hour per IP. Cached data is used if the API is unavailable.
- Motion respects `prefers-reduced-motion`.
