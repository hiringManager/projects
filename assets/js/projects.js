/*
 * Optional hand-written notes.
 *
 * Projects are discovered from the GitHub API, so new Pages sites show up
 * automatically even if they are not listed here. Add an entry only when you
 * want a custom title, summary, animated preview, or URL.
 */
window.PORTFOLIO_CONFIG = {
  user: "hiringManager",
  excludeRepos: ["hiringManager.github.io", "projects"],

  profile: {
    name: "JD",
    location: "Alabama / Arkansas",
    public_repos: 45,
    created_at: "2020-05-07T22:43:46Z",
    avatar_url: "https://github.com/hiringManager.png?size=160",
    blog: "https://www.youtube.com/iusegentoobtw"
  },

  curated: {
    "defend-your-castle": {
      title: "Defend Your Castle",
      screenshot: "assets/images/defend-your-castle.gif",
      summary:
        "An arcade-style castle defense game built around that old flash-game itch: click and hold to crush waves of stickmen, chain combos, sweep up loot, and pour it into a 50-node upgrade tree. Bosses, abilities, and a legacy mode keep each siege going."
    },

    "private-investigator-licensing": {
      title: "PI Academy",
      screenshot: "assets/images/private-investigator-licensing.gif",
      summary:
        "A complete, self-paced private investigator curriculum covering legal foundations, case management, surveillance, interviews, records research, digital investigations, and the business side of an investigative practice. It includes lesson quizzes, a state-by-state licensing directory, field-ready forms, and progress saved in the browser."
    },

    "chord-generator": {
      title: "Harmoniq",
      screenshot: "assets/images/harmoniq.gif",
      summary:
        "An experimental harmonic workbench for people who like to poke at music theory. Build progressions on a circle of fifths, branch into new keys, audition chord voicings, and sketch melodies with a built-in synth — then drop a beat underneath it all."
    },

    "zdravo": {
      title: "Zdravo",
      screenshot: "assets/images/zdravo.gif",
      summary:
        "A Duolingo-style Serbian course that teaches both Latinica and Ćirilica. Follow a winding skill path, collect XP and hearts, keep a streak alive, and switch scripts — or show both at once — while learning practical, everyday phrases."
    },

    "launcher": {
      title: "Launcher",
      screenshot: "assets/images/launcher.gif",
      summary:
        "A browser start page disguised as a tiny desktop. Keep notes, tasks, and a pomodoro timer close at hand, launch the apps you use every day, and redecorate the whole scene with changing skies, weather, and waves."
    }
  },

  // Used only if GitHub cannot be reached and there is no cache yet.
  fallback: [
    {
      name: "defend-your-castle",
      description: "An arcade castle defense game with combos, bosses, and a 50-node upgrade tree.",
      pushed_at: "2026-12-09T22:52:24Z"
    },
    {
      name: "private-investigator-licensing",
      description: "A self-paced private investigator curriculum with lessons, quizzes, and a state licensing directory.",
      pushed_at: "2026-12-09T22:12:57Z"
    },
    {
      name: "chord-generator",
      description: "An experimental harmonic workbench built with the Web Audio API.",
      pushed_at: "2026-12-06T20:41:58Z"
    },
    {
      name: "zdravo",
      description: "A playful Serbian language course with Latin and Cyrillic scripts.",
      pushed_at: "2026-12-06T15:14:19Z"
    },
    {
      name: "launcher",
      description: "A customizable browser start page with widgets and animated scenery.",
      pushed_at: "2026-12-03T01:40:02Z"
    }
  ]
};
