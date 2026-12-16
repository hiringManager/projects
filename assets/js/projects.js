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

  // Pinned projects stay at the top of their section, in this order.
  // Everything else is shuffled on every load. Remove a name to unpin it.
  pinned: ["zdravo", "cadence"],

  profile: {
    name: "JD",
    location: "Alabama / Arkansas",
    public_repos: 45,
    created_at: "2020-05-07T22:43:46Z",
    avatar_url: "https://github.com/hiringManager.png?size=160",
    blog: "https://www.youtube.com/iusegentoobtw"
  },

  curated: {
    "bansuri-studio": {
      title: "Bansuri Studio",
      screenshot: "assets/images/bansuri-studio.gif",
      summary:
        "A two-in-one bansuri workspace: Sargam Studio turns MusicXML sheet music into sargam notation with live playback, and the flute studio charts 6- and 7-hole fingerings across thaats and ragas with a built-in synth."
    },

    "bansuri-sadhana": {
      title: "Bansuri Sadhana",
      screenshot: "assets/images/bansuri-sadhana.gif",
      summary:
        "A complete, playable course in the Indian bamboo flute: ten modules from holding the instrument and first notes through sargam, techniques, 42 ragas, ten talas, a practice room, repertoire and reference, with every musical example synthesized live in the browser."
    },

    "defend-your-castle": {
      title: "Defend Your Castle",
      screenshot: "assets/images/defend-your-castle.gif",
      summary:
        "An arcade castle-defense game with that old flash-game itch: crush waves of stickmen, chain combos, sweep up loot, and pour it into a 50-node upgrade tree. Bosses, abilities, and a legacy mode keep each siege going."
    },

    "private-investigator-licensing": {
      title: "PI Academy",
      screenshot: "assets/images/private-investigator-licensing.gif",
      summary:
        "A self-paced private investigator curriculum covering legal foundations, case management, surveillance, interviews, records research, digital investigations, and the business side of the trade. Includes lesson quizzes, a state-by-state licensing directory, field-ready forms, and browser-saved progress."
    },

    "chord-generator": {
      title: "Harmoniq",
      screenshot: "assets/images/harmoniq.gif",
      summary:
        "An experimental harmonic workbench for poking at music theory: build progressions on a circle of fifths, branch into new keys, audition voicings, sketch melodies with the built-in synth, then drop a beat underneath."
    },

    "zdravo": {
      title: "Zdravo",
      screenshot: "assets/images/zdravo.gif",
      summary:
        "A two-way Serbian language trainer: practice Serbian to English and English to Serbian, switching between Latinica and Ćirilica as you go."
    },

    "launcher": {
      title: "Launcher",
      screenshot: "assets/images/launcher.gif",
      summary:
        "A browser start page disguised as a tiny desktop: keep notes, tasks, and a pomodoro timer close at hand, launch your everyday apps, and redecorate the scene with changing skies, weather, and waves."
    },

    "cadence": {
      title: "Cadence",
      screenshot: "assets/images/cadence.gif",
      summary:
        "An interactive, offline-first music theory guide that goes from the musical alphabet to jazz harmony, chromatic harmony, counterpoint and music history. Every notation example is clickable sheet music, and every concept can be heard."
    },

    "enclosure-trainer": {
      title: "Surround",
      screenshot: "assets/images/enclosure-trainer.gif",
      summary:
        "A chromatic-enclosure practice trainer for chord tones: surround any chord, inversion or progression, with a sampled piano, backing tracks, wait-for-me checking from keyboard, MIDI or mic, ear quizzes, a practice log and MIDI export."
    },

    "sales-academy": {
      title: "Sales Academy",
      screenshot: "assets/images/sales-academy.gif",
      summary:
        "A practice studio for modern sellers: 86 lessons, 18 simulations, 80 objection plays, flashcards, drills and a capstone, built around the psychology, questions, objections and close of real sales conversations."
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
