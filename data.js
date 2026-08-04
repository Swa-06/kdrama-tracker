/* ==========================================================================
   data.js
   Static reference data for KDrama Tracker.
   - DRAMA_DB: the catalog of dramas shown on Home/Watchlist/Favorites
   - STATUS:   the fixed set of watch statuses a user can assign
   - makePoster(): builds a fully offline poster (no network image requests)
     using an inline SVG data URI, so the app works with zero internet access.
   ========================================================================== */

/**
 * Watch status constants. Keys are what we store; label/color are for UI.
 */
const STATUS = {
  PLAN_TO_WATCH: { key: "plan-to-watch", label: "Plan to Watch", color: "#8A8F98" },
  WATCHING: { key: "watching", label: "Watching", color: "#F0B90B" },
  COMPLETED: { key: "completed", label: "Completed", color: "#3DDC97" },
  ON_HOLD: { key: "on-hold", label: "On Hold", color: "#5CA8E0" },
  DROPPED: { key: "dropped", label: "Dropped", color: "#E63950" }
};

/**
 * Looks up a STATUS entry by its key. Falls back to PLAN_TO_WATCH.
 * @param {string} key
 * @returns {{key:string,label:string,color:string}}
 */
function getStatusByKey(key) {
  return Object.values(STATUS).find((s) => s.key === key) || STATUS.PLAN_TO_WATCH;
}

/**
 * Builds an offline poster image as an SVG data URI.
 * Every drama gets a deterministic two-tone gradient (derived from its id)
 * plus its title, so no external image hosts are ever required.
 * @param {number} seed - drama id, used to pick a color pair deterministically
 * @param {string} title
 * @returns {string} data URI usable directly in an <img src>
 */
function makePoster(seed, title) {
  const palettes = [
    ["#E63950", "#8A1538"],
    ["#F0B90B", "#B5790A"],
    ["#5CA8E0", "#1F4E79"],
    ["#8B5CF6", "#3B1F73"],
    ["#3DDC97", "#0E6B4F"],
    ["#FF7A59", "#9c1779"],
    ["#EC4899", "#701A4F"],
    ["#38BDF8", "#0B4A66"]
  ];
  const [c1, c2] = palettes[seed % palettes.length];
  const initials = title
    .split(" ")
    .filter((w) => w.length && /[A-Za-z0-9]/.test(w[0]))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
      <defs>
        <linearGradient id="g${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
        <radialGradient id="r${seed}" cx="50%" cy="20%" r="80%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.25)"/>
          <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
        </radialGradient>
      </defs>
      <rect width="400" height="600" fill="url(#g${seed})"/>
      <rect width="400" height="600" fill="url(#r${seed})"/>
      <text x="200" y="320" font-family="Poppins, Arial, sans-serif" font-size="140"
            font-weight="700" fill="rgba(255,255,255,0.92)" text-anchor="middle"
            dominant-baseline="middle">${initials}</text>
    </svg>`.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * The full drama catalog. `episodesWatched`/`status`/`favorite` are NOT stored
 * here — those live per-user in Local Storage (see storage.js). This array is
 * the read-only "catalog" layer.
 */
const DRAMA_DB = [
  {
    id: 1,
    title: "Crash Landing on You",
    genres: ["Romance", "Comedy", "Drama"],
    year: 2019,
    episodes: 16,
    rating: 9.2,
    trending: true,
    popular: true,
    description:
      "A South Korean heiress paraglides into North Korea after a freak accident and falls for the stern army officer who hides her from the regime, sparking a romance across the border."
  },
  {
    id: 2,
    title: "Queen of Tears",
    genres: ["Romance", "Melodrama", "Comedy"],
    year: 2024,
    episodes: 16,
    rating: 8.9,
    trending: true,
    popular: true,
    description:
      "A department store heiress and her quiet legal-team husband drift toward divorce until a shocking diagnosis forces them to confront the love they buried under corporate rivalry."
  },
  {
    id: 3,
    title: "Goblin",
    genres: ["Fantasy", "Romance", "Drama"],
    year: 2016,
    episodes: 16,
    rating: 8.9,
    trending: false,
    popular: true,
    description:
      "An immortal goblin general seeks the bride who can end his cursed existence, only to find her in a high schooler with memories that link her to his centuries-old tragedy."
  },
  {
    id: 4,
    title: "Vincenzo",
    genres: ["Crime", "Action", "Comedy"],
    year: 2021,
    episodes: 20,
    rating: 8.8,
    trending: false,
    popular: true,
    description:
      "An Italian mafia consigliere of Korean descent returns to Seoul to retrieve hidden gold and ends up waging a stylish, ruthless war against a corrupt conglomerate."
  },
  {
    id: 5,
    title: "Business Proposal",
    genres: ["Romance", "Comedy", "Office"],
    year: 2022,
    episodes: 12,
    rating: 8.6,
    trending: false,
    popular: true,
    description:
      "A woman agrees to a blind-date favor for a friend and shows up planning to sabotage it, only to discover her date is secretly her own company's CEO."
  },
  {
    id: 6,
    title: "Extraordinary Attorney Woo",
    genres: ["Drama", "Legal", "Slice of Life"],
    year: 2022,
    episodes: 16,
    rating: 8.9,
    trending: true,
    popular: true,
    description:
      "A brilliant autistic lawyer navigates courtroom battles and workplace prejudice with an extraordinary memory, unconventional logic, and a love of whales."
  },
  {
    id: 7,
    title: "Descendants of the Sun",
    genres: ["Romance", "Action", "Military"],
    year: 2016,
    episodes: 16,
    rating: 8.6,
    trending: false,
    popular: true,
    description:
      "A special forces captain and a trauma surgeon fall in love across a warzone deployment, torn between duty, danger, and the timing that keeps working against them."
  },
  {
    id: 8,
    title: "True Beauty",
    genres: ["Romance", "Comedy", "Youth"],
    year: 2020,
    episodes: 16,
    rating: 8.2,
    trending: false,
    popular: true,
    description:
      "A self-conscious teen who masters makeup to hide her insecurities finds herself caught between the school's coldest troublemaker and her sunny childhood friend."
  },
  {
    id: 9,
    title: "Lovely Runner",
    genres: ["Romance", "Fantasy", "Time Travel"],
    year: 2024,
    episodes: 16,
    rating: 9.0,
    trending: true,
    popular: true,
    description:
      "A devoted fan travels back in time after her idol's death, determined to change the future and save the star she has admired since childhood."
  },
  {
    id: 10,
    title: "Twenty-Five Twenty-One",
    genres: ["Romance", "Coming-of-Age", "Drama"],
    year: 2022,
    episodes: 16,
    rating: 8.8,
    trending: false,
    popular: true,
    description:
      "During the aftermath of the Asian financial crisis, a fencer chasing an Olympic dream and an ambitious young reporter form a bond that shapes both of their twenties."
  },
  {
    id: 11,
    title: "Itaewon Class",
    genres: ["Drama", "Business", "Revenge"],
    year: 2020,
    episodes: 16,
    rating: 8.5,
    trending: false,
    popular: true,
    description:
      "An ex-convict opens a small pub in Itaewon and builds it into a restaurant empire, all while plotting a long game of revenge against the food conglomerate that ruined his family."
  },
  {
    id: 12,
    title: "Hotel Del Luna",
    genres: ["Fantasy", "Romance", "Comedy"],
    year: 2019,
    episodes: 16,
    rating: 8.7,
    trending: false,
    popular: true,
    description:
      "A thousand-year-old, ill-tempered CEO runs a hotel exclusively for ghosts passing into the afterlife, until a new human manager starts turning her world upside down."
  },
  {
    id: 13,
    title: "Reply 1988",
    genres: ["Drama", "Family", "Nostalgia"],
    year: 2015,
    episodes: 20,
    rating: 9.2,
    trending: false,
    popular: true,
    description:
      "Five childhood friends and their families share one Seoul alley through the late 1980s, in a warm, slow-burn portrait of first love, friendship, and growing up."
  },
  {
    id: 14,
    title: "Start-Up",
    genres: ["Romance", "Business", "Drama"],
    year: 2020,
    episodes: 16,
    rating: 8.1,
    trending: false,
    popular: false,
    description:
      "Two young entrepreneurs chase their dreams inside a Korean tech incubator modeled on Silicon Valley, tangled up in a decade-old promise and a case of mistaken identity."
  },
  {
    id: 15,
    title: "Flower of Evil",
    genres: ["Thriller", "Romance", "Mystery"],
    year: 2020,
    episodes: 16,
    rating: 8.9,
    trending: false,
    popular: false,
    description:
      "A husband hides a dark secret about his true identity from his detective wife, whose new murder investigation edges closer and closer to unraveling his disguise."
  },
  {
    id: 16,
    title: "Moving",
    genres: ["Action", "Fantasy", "Thriller"],
    year: 2023,
    episodes: 20,
    rating: 9.1,
    trending: true,
    popular: true,
    description:
      "The superpowered children of retired secret agents are forced to reveal their hidden abilities when an old conspiracy resurfaces and threatens everyone they love."
  },
  {
    id: 17,
    title: "Alchemy of Souls",
    genres: ["Fantasy", "Romance", "Action"],
    year: 2022,
    episodes: 20,
    rating: 8.7,
    trending: false,
    popular: true,
    description:
      "In a fictional kingdom of soul-shifting magic, a powerful soul trapped in a weak body and a disgraced young lord strike a dangerous bargain to reclaim what they've lost."
  },
  {
    id: 18,
    title: "The Glory",
    genres: ["Thriller", "Revenge", "Drama"],
    year: 2022,
    episodes: 16,
    rating: 8.8,
    trending: true,
    popular: true,
    description:
      "A woman devastated by brutal high school bullying spends years engineering a meticulous, patient revenge against every person who destroyed her youth."
  },
  {
    id: 19,
    title: "Happiness",
    genres: ["Thriller", "Horror", "Drama"],
    year: 2021,
    episodes: 12,
    rating: 7.8,
    trending: false,
    popular: false,
    description:
      "Residents of a single apartment complex are trapped together as a mysterious infection spreads, turning neighborly trust into a fight for survival."
  },
  {
    id: 20,
    title: "Weak Hero Class 1",
    genres: ["Action", "Youth", "Drama"],
    year: 2022,
    episodes: 8,
    rating: 8.9,
    trending: false,
    popular: false,
    description:
      "A small, quietly brilliant top student uses strategy over strength to survive an escalating war against school bullies after his only friend is targeted."
  },
  {
    id: 21,
    title: "It's Okay to Not Be Okay",
    genres: ["Romance", "Drama", "Fantasy"],
    year: 2020,
    episodes: 16,
    rating: 8.8,
    trending: false,
    popular: false,
    description:
      "A guarded psychiatric ward caretaker and a children's book author with an antisocial personality slowly heal each other's childhood wounds."
  },
  {
    id: 22,
    title: "Signal",
    genres: ["Crime", "Thriller", "Mystery"],
    year: 2016,
    episodes: 16,
    rating: 9.0,
    trending: false,
    popular: false,
    description:
      "A walkie-talkie inexplicably connects a present-day profiler with a detective from the past, letting them work together across time to crack cold cases."
  }
];

/* Freeze the catalog so no part of the app can accidentally mutate it. */
Object.freeze(DRAMA_DB);
DRAMA_DB.forEach((d) => Object.freeze(d));
