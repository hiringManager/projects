(() => {
  "use strict";

  const cfg = window.PORTFOLIO_CONFIG || {};
  const user = cfg.user || "hiringManager";
  const curated = cfg.curated || {};
  const cacheKey = "hm-index-cache-v3";
  const refreshInterval = 10 * 60 * 1000;
  const maxCacheAge = 7 * 24 * 60 * 60 * 1000;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    projects: [],
    profile: null,
    lastSync: null,
    loading: false,
    fromCache: false,
    hasNetworkError: false
  };

  const elements = {
    projectList: document.getElementById("project-list"),
    statPages: document.getElementById("stat-pages"),
    statRepos: document.getElementById("stat-repos"),
    statSince: document.getElementById("stat-since"),
    profileAvatar: document.getElementById("profile-avatar"),
    profileEyebrow: document.getElementById("profile-eyebrow"),
    brandName: document.getElementById("brand-name"),
    footerName: document.getElementById("footer-name"),
    footerAvatar: document.querySelector(".footer-person img"),
    profileBlog: document.getElementById("profile-blog"),
    syncLabel: document.getElementById("sync-label"),
    refreshButton: document.getElementById("refresh-button"),
    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toast-message"),
    emptyState: document.getElementById("empty-state"),
    footerYear: document.getElementById("footer-year"),
    hero: document.querySelector(".hero")
  };

  let toastTimer = null;
  let revealObserver = null;

  /* ---------------------------------------------------------
     Helpers
     --------------------------------------------------------- */

  const escapeHTML = (value = "") =>
    String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const pad = (value) => String(value).padStart(2, "0");

  const safeUrl = (value) => {
    try {
      const url = new URL(value, window.location.href);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "#";
    } catch {
      return "#";
    }
  };

  const humanize = (name) =>
    String(name)
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const formatRelative = (timestamp) => {
    if (!timestamp) return "not yet";
    const diff = Math.max(0, Date.now() - new Date(timestamp).getTime());
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric"
    });
  };

  const formatSync = (timestamp) => {
    if (!timestamp) return "syncing";
    if (Date.now() - new Date(timestamp).getTime() < 60 * 1000) return "synced just now";
    return `synced ${formatRelative(timestamp)}`;
  };

  const applyProfile = (incoming = {}) => {
    const profile = { ...(cfg.profile || {}), ...(incoming || {}) };
    const name = String(profile.name || "JD").trim();
    const location = String(profile.location || "").trim().replace(/\s*\/\s*/g, " / ");
    const since = profile.created_at ? new Date(profile.created_at).getFullYear() : "";
    const avatar = profile.avatar_url || `https://github.com/${user}.png?size=160`;
    const blog = profile.blog || cfg.profile?.blog;

    state.profile = profile;

    if (elements.brandName) elements.brandName.textContent = name;
    if (elements.footerName) elements.footerName.textContent = name;
    if (elements.profileEyebrow) {
      elements.profileEyebrow.textContent = location ? `${name} · ${location}` : name;
    }
    if (elements.profileAvatar) elements.profileAvatar.src = avatar;
    if (elements.footerAvatar) elements.footerAvatar.src = avatar;
    if (elements.statRepos) {
      elements.statRepos.textContent = pad(profile.public_repos || 0);
      elements.statRepos.dataset.value = String(profile.public_repos || 0);
    }
    if (elements.statSince) elements.statSince.textContent = since || "2020";
    if (elements.profileBlog) {
      if (blog && /^https?:\/\//i.test(blog)) {
        elements.profileBlog.href = blog;
        elements.profileBlog.hidden = false;
      } else {
        elements.profileBlog.hidden = true;
      }
    }
  };

  const animateCount = (element, target) => {
    if (!element) return;
    const from = Number(element.dataset.value || 0);
    const to = Number(target) || 0;
    element.dataset.value = String(to);

    if (reducedMotion || from === to) {
      element.textContent = pad(to);
      return;
    }

    const started = performance.now();
    const duration = 700;
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = pad(Math.round(from + (to - from) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------------------------------------------------------
     GitHub data
     --------------------------------------------------------- */

  const getPagesUrl = (repo) => {
    const homepage = String(repo.homepage || "").trim();
    if (
      homepage &&
      /^https?:\/\//i.test(homepage) &&
      !homepage.includes("github.com/") &&
      !homepage.includes(`github.io/${repo.name}`)
    ) {
      return homepage.endsWith("/") ? homepage : `${homepage}/`;
    }

    const root = `https://${user.toLowerCase()}.github.io/`;
    if (repo.name.toLowerCase() === `${user.toLowerCase()}.github.io`) return root;
    return `${root}${encodeURIComponent(repo.name)}/`;
  };

  const getExcludedRepos = () => {
    const excluded = new Set(cfg.excludeRepos || []);
    const host = window.location.hostname.toLowerCase();

    if (host === `${user.toLowerCase()}.github.io`) {
      const firstSegment = window.location.pathname.split("/").filter(Boolean)[0];
      if (firstSegment && !firstSegment.includes(".")) {
        excluded.add(decodeURIComponent(firstSegment).toLowerCase());
      }
    }

    return excluded;
  };

  const pathKey = (url) => {
    try {
      const parsed = new URL(url);
      const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
      return `${parsed.hostname.toLowerCase()}${pathname.toLowerCase()}`;
    } catch {
      return "";
    }
  };

  const isThisSite = (repo) => {
    const current = pathKey(window.location.href);
    const candidate = pathKey(getPagesUrl(repo));
    return Boolean(current && candidate && current === candidate);
  };

  const makeScreenshotUrl = (liveUrl) =>
    `https://api.microlink.io/?url=${encodeURIComponent(liveUrl)}&screenshot=true&meta=false&embed=screenshot.url`;

  const mapRepo = (repo) => {
    const override = curated[repo.name] || {};
    const liveUrl = safeUrl(override.url || getPagesUrl(repo));
    const repoUrl = safeUrl(`https://github.com/${user}/${encodeURIComponent(repo.name)}`);
    const hasDescription =
      typeof repo.description === "string" && repo.description.trim().length > 4;

    const summary =
      override.summary ||
      (hasDescription
        ? repo.description.trim()
        : "A live project published on GitHub Pages. Open it to see what it does.");

    return {
      id: repo.name,
      repoName: repo.name,
      repoUrl,
      liveUrl,
      title: override.title || humanize(repo.name),
      summary,
      summaryNeedsHelp: !override.summary && !hasDescription,
      category: classifyCategory(repo.name, summary),
      screenshot:
        override.screenshot || `assets/images/${encodeURIComponent(repo.name)}.gif`,
      screenshotFallback: makeScreenshotUrl(liveUrl),
      pushedAt: repo.pushed_at || repo.updated_at || repo.created_at || null
    };
  };

  const applyCurated = (project) => {
    const override = curated[project.repoName] || curated[project.id] || {};
    const merged = { ...project };

    if (override.title) merged.title = override.title;
    if (override.summary) {
      merged.summary = override.summary;
      merged.summaryNeedsHelp = false;
    }
    if (override.screenshot) merged.screenshot = override.screenshot;
    merged.category = classifyCategory(merged.repoName, merged.summary);
    if (override.url) merged.liveUrl = safeUrl(override.url);

    return merged;
  };

  const sortProjects = (projects) => {
    const pinned = (Array.isArray(cfg.pinned) ? cfg.pinned : []).map((name) =>
      String(name).toLowerCase()
    );

    const pinnedProjects = [];
    const rest = [];

    projects.forEach((project) => {
      const name = String(project.repoName || project.id).toLowerCase();
      if (pinned.includes(name)) pinnedProjects.push(project);
      else rest.push(project);
    });

    pinnedProjects.sort(
      (a, b) =>
        pinned.indexOf(String(a.repoName || a.id).toLowerCase()) -
        pinned.indexOf(String(b.repoName || b.id).toLowerCase())
    );

    // Fisher-Yates shuffle: everything except the pinned projects changes
    // order on every page load.
    for (let i = rest.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }

    return [...pinnedProjects, ...rest];
  };

  const fetchProjects = async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 14000);

    try {
      const requestOptions = {
        cache: "no-store",
        signal: controller.signal,
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28"
        }
      };

      const [response, profileResponse] = await Promise.all([
        fetch(
          `https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`,
          requestOptions
        ),
        fetch(`https://api.github.com/users/${encodeURIComponent(user)}`, requestOptions).catch(
          () => null
        )
      ]);

      if (!response.ok) {
        const error = new Error(`GitHub API responded with ${response.status}`);
        error.status = response.status;
        throw error;
      }

      const repos = await response.json();
      if (!Array.isArray(repos)) throw new Error("Unexpected GitHub API response");

      let profile = null;
      if (profileResponse && profileResponse.ok) {
        try {
          profile = await profileResponse.json();
        } catch {
          profile = null;
        }
      }

      const excluded = getExcludedRepos();
      const pages = repos.filter(
        (repo) =>
          repo &&
          repo.has_pages === true &&
          !repo.archived &&
          !excluded.has(String(repo.name).toLowerCase()) &&
          !isThisSite(repo)
      );

      return {
        projects: sortProjects(pages.map(mapRepo)),
        profile
      };
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const fallbackSnapshot = () => {
    const fallbackRepos = (cfg.fallback || []).map((repo) => ({
      ...repo,
      has_pages: true
    }));
    return sortProjects(fallbackRepos.map(mapRepo));
  };

  const readCache = () => {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.projects) || !parsed.savedAt) return null;
      if (Date.now() - parsed.savedAt > maxCacheAge) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  const writeCache = () => {
    try {
      localStorage.setItem(
        cacheKey,
        JSON.stringify({
          savedAt: state.lastSync,
          profile: state.profile,
          projects: state.projects
        })
      );
    } catch {
      // A blocked or full storage locker should never break the page.
    }
  };

  /* ---------------------------------------------------------
     Rendering
     --------------------------------------------------------- */

  // Automatic type detection from the repo name and description.
  // First matching rule wins, so the more specific types come first.
  const CATEGORY_RULES = [
    {
      name: "Music",
      pattern:
        /(music|musical|chord|harmon|bansuri|flute|sargam|raga|taal|tala|swara|cadence|surround|enclosure|piano|synth|rhythm|notation|scale|audio|song|melody|jazz|improvis|tanpura|tabla)/i
    },
    {
      name: "Language",
      pattern:
        /(language|serbian|latinica|ćirilica|cirilica|cyrillic|translat|vocab|grammar|phrase|word|zdravo)/i
    },
    {
      name: "Games",
      pattern: /(game|gaming|castle|siege|arcade|rpg|godot|unity|player)/i
    },
    {
      name: "Learning",
      pattern:
        /(academy|course|curriculum|lesson|learn|guide|tutorial|training|trainer|licens|sales|seller|selling|study|education|quiz|practice|drill)/i
    },
    {
      name: "Desktop",
      pattern:
        /(desktop|launcher|start page|widget|window|tui|terminal|shell|dashboard|workspace)/i
    }
  ];

  const CATEGORY_ORDER = ["Music", "Language", "Learning", "Games", "Desktop", "Other"];

  const classifyCategory = (name = "", summary = "") => {
    const text = `${name} ${summary}`;
    const rule = CATEGORY_RULES.find((entry) => entry.pattern.test(text));
    return rule ? rule.name : "Other";
  };

  const groupProjects = (projects) => {
    const groups = new Map();

    projects.forEach((project) => {
      const category = project.category || "Other";
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(project);
    });

    return [...groups.entries()]
      .sort((a, b) => {
        if (b[1].length !== a[1].length) return b[1].length - a[1].length;
        return CATEGORY_ORDER.indexOf(a[0]) - CATEGORY_ORDER.indexOf(b[0]);
      })
      .map(([category, items]) => ({ category, projects: items }));
  };

  const renderProject = (project, index, featured = false) => {
    const number = pad(index + 1);
    const fallbackInitial = (project.title.match(/[A-Za-z0-9]/) || ["h"])[0].toUpperCase();
    const imageLoading = index < 4 ? "eager" : "lazy";
    const updatedLabel = project.pushedAt ? `updated ${formatRelative(project.pushedAt)}` : "live";

    return `
      <article
        class="project${featured ? " is-featured" : ""}"
        data-repo="${escapeHTML(project.repoName)}"
        aria-labelledby="project-title-${index}-${escapeHTML(project.repoName)}"
      >
        <a
          class="project-visual"
          href="${escapeHTML(project.liveUrl)}"
          target="_blank"
          rel="noopener"
          aria-label="Open ${escapeHTML(project.title)} (live site)"
        >
          <div class="project-screen">
            <div class="screenshot-fallback" aria-hidden="true">
              <span>${number}</span>
              <strong>${escapeHTML(fallbackInitial)}</strong>
              <span class="fallback-footer">
                <span>${escapeHTML(project.title)}</span>
                <span>github pages</span>
              </span>
            </div>
            <img
              src="${escapeHTML(safeUrl(project.screenshot))}"
              alt="Animated preview of ${escapeHTML(project.title)}"
              loading="${imageLoading}"
              decoding="async"
              referrerpolicy="no-referrer"
              data-screenshot-for="${escapeHTML(project.repoName)}"
              data-fallback-src="${escapeHTML(safeUrl(project.screenshotFallback))}"
            />
          </div>
        </a>

        <div class="project-copy">
          <div class="project-meta">
            <span class="project-number">${number}</span>
            <span class="project-updated" title="Last updated">
              <span class="status-dot" aria-hidden="true"></span>
              ${escapeHTML(updatedLabel)}
            </span>
          </div>

          <h3 class="project-title" id="project-title-${index}-${escapeHTML(project.repoName)}">
            <a class="project-title-link" href="${escapeHTML(project.liveUrl)}" target="_blank" rel="noopener">
              ${escapeHTML(project.title)}<span class="project-title-arrow" aria-hidden="true">↗</span>
            </a>
          </h3>
          <p class="project-summary" data-summary-for="${escapeHTML(project.repoName)}">${escapeHTML(project.summary)}</p>

          <div class="project-links">
            <a class="project-link project-link-primary" href="${escapeHTML(project.liveUrl)}" target="_blank" rel="noopener">
              Open live site <span aria-hidden="true">↗</span>
            </a>
            <a class="project-link" href="${escapeHTML(project.repoUrl)}" target="_blank" rel="noopener">
              View source <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </article>`;
  };

  const bindScreenshotFallbacks = () => {
    elements.projectList.querySelectorAll(".project-screen img").forEach((image) => {
      const loaded = () => image.classList.add("is-loaded");
      const failed = () => {
        const fallback = image.dataset.fallbackSrc;
        if (fallback && image.dataset.fallbackApplied !== "true") {
          image.dataset.fallbackApplied = "true";
          image.src = fallback;
          return;
        }
        image.classList.add("is-failed");
      };

      if (image.complete) {
        if (image.naturalWidth > 0) loaded();
        else failed();
      }

      image.addEventListener("load", loaded);
      image.addEventListener("error", failed);
    });
  };

  const observeCards = () => {
    const cards = elements.projectList.querySelectorAll(".project");

    if (!("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("is-visible"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry, index) => {
            if (!entry.isIntersecting) return;
            revealObserver.unobserve(entry.target);
            const delay = reducedMotion ? 0 : Math.min(index * 70, 350);
            window.setTimeout(() => entry.target.classList.add("is-visible"), delay);
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
      );
    }

    cards.forEach((card) => {
      if (!card.classList.contains("is-visible")) revealObserver.observe(card);
    });
  };

  const renderProjects = (projects) => {
    elements.emptyState.hidden = projects.length > 0;
    elements.projectList.setAttribute("aria-busy", "false");

    let cardIndex = 0;
    elements.projectList.innerHTML = groupProjects(projects)
      .map((group) => {
        const headingId = `group-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
        const cards = group.projects
          .map((project, index) => renderProject(project, index, cardIndex++ === 0))
          .join("");

        return `
          <section class="project-group" aria-labelledby="${headingId}">
            <div class="project-group-heading">
              <h3 id="${headingId}">${escapeHTML(group.category)}</h3>
              <span>${pad(group.projects.length)} ${group.projects.length === 1 ? "project" : "projects"}</span>
            </div>
            <div class="projects">${cards}</div>
          </section>`;
      })
      .join("");

    bindScreenshotFallbacks();
    observeCards();
  };

  const updateStats = () => {
    animateCount(elements.statPages, state.projects.length);
    const repos = Number(state.profile?.public_repos || 0);
    if (elements.statRepos) {
      animateCount(elements.statRepos, repos);
      elements.statRepos.dataset.value = String(repos);
    }
    if (elements.statSince) {
      const year = state.profile?.created_at
        ? new Date(state.profile.created_at).getFullYear()
        : 2020;
      elements.statSince.textContent = year;
    }
  };

  const updateSyncUi = () => {
    elements.syncLabel.textContent = state.hasNetworkError
      ? "last known index"
      : state.fromCache
        ? "cached · refreshing"
        : formatSync(state.lastSync);
    updateStats();
  };

  const applyProjects = (projects) => {
    state.projects = sortProjects(projects);
    renderProjects(state.projects);
    updateSyncUi();
  };

  const showToast = (message, isError = false) => {
    window.clearTimeout(toastTimer);
    elements.toastMessage.textContent = message;
    elements.toast.classList.toggle("is-error", isError);
    elements.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 3400);
  };

  /* ---------------------------------------------------------
     README summaries for future projects without descriptions
     --------------------------------------------------------- */

  const cleanReadme = (markdown) => {
    const text = String(markdown)
      .replace(/^---[\s\S]*?---/m, "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/^#{1,6}\s+.*$/gm, " ")
      .replace(/^\s*[-*+>|].*$/gm, " ")
      .replace(/[`*_~]/g, "")
      .replace(/\r/g, "")
      .replace(/[ \t]+/g, " ")
      .trim();

    const paragraphs = text
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
      .filter((paragraph) => paragraph.length >= 35);

    if (!paragraphs.length) return "";
    const summary = paragraphs[0];
    return summary.length > 260 ? `${summary.slice(0, 257).trim()}…` : summary;
  };

  const fetchReadme = async (repoName) => {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(user)}/${encodeURIComponent(repoName)}/readme`,
        {
          cache: "no-store",
          headers: {
            Accept: "application/vnd.github.raw",
            "X-GitHub-Api-Version": "2022-11-28"
          }
        }
      );
      if (response.ok) return await response.text();
    } catch {
      // Fall through to the raw host below.
    }

    // raw.githubusercontent.com is not subject to the API rate limit.
    for (const name of ["README.md", "readme.md", "README.markdown"]) {
      try {
        const response = await fetch(
          `https://raw.githubusercontent.com/${encodeURIComponent(user)}/${encodeURIComponent(repoName)}/HEAD/${name}`,
          { cache: "no-store" }
        );
        if (response.ok) return await response.text();
      } catch {
        // Try the next filename.
      }
    }

    return "";
  };

  const enrichMissingSummaries = async (projects) => {
    const needy = projects.filter((project) => project.summaryNeedsHelp);
    if (!needy.length) return;

    await Promise.all(
      needy.map(async (project) => {
        try {
          const summary = cleanReadme(await fetchReadme(project.repoName));
          if (!summary) return;

          project.summary = summary;
          project.summaryNeedsHelp = false;
          const target = elements.projectList.querySelector(
            `[data-summary-for="${CSS.escape(project.repoName)}"]`
          );
          if (target) target.textContent = summary;
        } catch {
          // A missing README should never break the index.
        }
      })
    );

    writeCache();
  };

  /* ---------------------------------------------------------
     Loading
     --------------------------------------------------------- */

  const setLoading = (isLoading) => {
    elements.refreshButton.classList.toggle("is-loading", isLoading);
    elements.refreshButton.disabled = isLoading;
  };

  const loadProjects = async ({ manual = false, silent = false } = {}) => {
    if (state.loading) return;
    state.loading = true;
    setLoading(true);

    const previousIds = new Set(state.projects.map((project) => project.id));

    try {
      const result = await fetchProjects();
      const projects = result.projects;
      if (!projects.length) throw new Error("No public repositories with GitHub Pages found");

      const newProjects = projects.filter((project) => !previousIds.has(project.id));
      state.projects = projects;
      if (result.profile) {
        applyProfile(result.profile);
      }
      state.lastSync = Date.now();
      state.fromCache = false;
      state.hasNetworkError = false;

      applyProjects(projects);
      writeCache();
      enrichMissingSummaries(projects);

      if (manual) {
        showToast(`Refreshed — ${projects.length} live project${projects.length === 1 ? "" : "s"}.`);
      } else if (newProjects.length && previousIds.size) {
        const label =
          newProjects.length === 1 ? newProjects[0].title : `${newProjects.length} new projects`;
        showToast(`${label} added to the index.`);
      }
    } catch {
      state.hasNetworkError = true;
      state.fromCache = false;

      if (state.projects.length) {
        updateSyncUi();
        if (manual || !silent) {
          showToast("Could not reach GitHub. Showing the last synced index.", true);
        }
      } else {
        state.projects = fallbackSnapshot();
        state.lastSync = null;
        applyProjects(state.projects);
        if (manual || !silent) {
          showToast("Could not reach GitHub. Showing an offline snapshot.", true);
        }
      }
    } finally {
      state.loading = false;
      setLoading(false);
    }
  };

  /* ---------------------------------------------------------
     Events
     --------------------------------------------------------- */

  const bindScrollProgress = () => {
    let ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const value = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      document.documentElement.style.setProperty("--scroll", `${value.toFixed(2)}%`);
      ticking = false;
    };
    const request = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    update();
  };

  const bindHeroGlow = () => {
    const hero = elements.hero;
    if (!hero || reducedMotion || !window.matchMedia("(hover: hover)").matches) return;

    let frame = null;
    hero.addEventListener(
      "pointermove",
      (event) => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          const rect = hero.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
          const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100;
          hero.style.setProperty("--mx", `${x.toFixed(1)}%`);
          hero.style.setProperty("--my", `${y.toFixed(1)}%`);
          frame = null;
        });
      },
      { passive: true }
    );
  };

  const bindEvents = () => {
    elements.refreshButton.addEventListener("click", () => {
      loadProjects({ manual: true });
    });

    let lastVisibilityFetch = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (
        document.visibilityState === "visible" &&
        !state.loading &&
        Date.now() - lastVisibilityFetch > 5 * 60 * 1000
      ) {
        lastVisibilityFetch = Date.now();
        loadProjects({ silent: true });
      }
    });

    window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadProjects({ silent: true });
      }
    }, refreshInterval);

    window.setInterval(() => {
      if (state.lastSync && !state.loading) updateSyncUi();
    }, 60 * 1000);
  };

  const init = () => {
    elements.footerYear.textContent = new Date().getFullYear();
    applyProfile(cfg.profile || {});
    bindEvents();
    bindScrollProgress();
    bindHeroGlow();

    const cached = readCache();
    if (cached) {
      if (cached.profile) applyProfile(cached.profile);
      if (cached.projects.length) {
        const cachedProjects = cached.projects.map(applyCurated);
        state.projects = cachedProjects;
        state.lastSync = cached.savedAt;
        state.fromCache = true;
        applyProjects(cachedProjects);
      }
    }

    if (reducedMotion) {
      document.body.classList.add("is-ready");
    } else {
      window.setTimeout(() => document.body.classList.add("is-ready"), 80);
    }

    loadProjects({ silent: Boolean(cached) });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
