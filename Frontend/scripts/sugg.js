//@ ts-check

"use strict";

/* *** State *** */

let _items = [];
let _page = 0;
let _loaded = false;
let _loading = false;
let _cursor = 0;

/* *** Picks-Zwischenspeicher in der Session *** */

function savePicksToSession() {
  try {
    const payload = { items: _items, cursor: _cursor, loaded: _loaded };
    sessionStorage.setItem("picksCache", JSON.stringify(payload));
  } catch (_) {}
}

function restorePicksFromSession() {
  try {
    const raw = sessionStorage.getItem("picksCache");
    if (!raw) return false;

    const { items, cursor, loaded } = JSON.parse(raw);

    if (Array.isArray(items) && items.length) {
      _items = items;
      _cursor = Number.isFinite(cursor) ? cursor : 0;
      _loaded = !!loaded;

      /* *** Beim ersten Rendern Spalten neu berechnen *** */

      computeCols();
      renderPage();
      return true;
    }
  } catch (_) {}

  return false;
}

window.addEventListener("beforeunload", savePicksToSession);

/* *** Utils: Fisher–Yates Shuffle *** */

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* *** Keywords für Sleep Picks (mit Fallback) *** */

function pickSleepKeywords(count = 8) {
  const fallback = [
    "sleep",
    "relax",
    "dream",
    "asmr",
    "white noise",
    "pink noise",
    "brown noise",
    "rain",
    "ocean",
    "background noise",
    "calm"
  ];

  const base =
    typeof GENRE_KEYWORDS === "object" && GENRE_KEYWORDS["Sleep"]
      ? GENRE_KEYWORDS["Sleep"]
      : [];

  const pool = Array.from(new Set([...base, ...fallback]));
  shuffle(pool);
  return pool.slice(0, Math.min(count, pool.length));
}

/* *** Aktuelle Spaltenzahl aus CSS-Variable lesen *** */

function getCols() {
  const box = document.querySelector(".gold-card--picks");
  const val = (box ? getComputedStyle(box) : getComputedStyle(document.documentElement))
    .getPropertyValue("--sugg-cols")
    .trim();

  const n = parseInt(val, 10);
  return Number.isFinite(n) && n > 0 ? n : 3;
}

/* *** Spaltenzahl berechnen und --sugg-cols setzen *** */

function computeCols() {
  const box = document.querySelector(".gold-card--picks");
  const grid = document.getElementById("home-suggestions-grid");
  if (!box || !grid) return 3;

  const boxCS = getComputedStyle(box);
  const card = parseFloat(boxCS.getPropertyValue("--sugg-card")) || 175;
  const gap = parseFloat(boxCS.getPropertyValue("--sugg-gap")) || 14;

  let available = grid.clientWidth;

  if (!available) {
    const padL = parseFloat(boxCS.paddingLeft) || 0;
    const padR = parseFloat(boxCS.paddingRight) || 0;
    available = Math.max(0, box.clientWidth - padL - padR);
  }

  const cols = Math.max(1, Math.floor((available + gap) / (card + gap)));
  box.style.setProperty("--sugg-cols", cols);
  return cols;
}

/* *** Card-Builder für die Picks (verwendet bestehende Klassen) *** */

function buildPodcastCard(podcast) {
  if (!podcast || typeof podcast !== "object") {
    return document.createDocumentFragment();
  }

  const wrap = document.createElement("div");
  wrap.className = "podcast-item";

  const scaler = document.createElement("div");
  scaler.className = "card-scale";

  const inner = document.createElement("div");
  inner.className = "card-inner";

  /* *** Front-Seite *** */
  const front = document.createElement("div");
  front.className = "card-front";
  front.style.cursor = "pointer";
  front.title = "To podcast-page";

  front.addEventListener("click", () => {
    try {
      navigateToDetails?.(podcast.id);
    } catch (_) {}
  });

  /* *** Front tastaturfokussierbar machen *** */

  front.tabIndex = 0;
  front.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      try {
        navigateToDetails?.(podcast.id);
      } catch (_) {}
    }
  });

  if (podcast.imgURL || podcast.layoutImageURL) {
    const w = document.createElement("div");
    w.className = "image-wrapper";

    const img = document.createElement("img");
    img.className = "content-image";
    img.src = podcast.imgURL || podcast.layoutImageURL;
    img.alt = "Podcast image";

    const frame = document.createElement("img");
    frame.className = "frame-overlay";
    frame.src = getAssetSrc("asset-card-frame");
    frame.alt = "";
    frame.setAttribute("aria-hidden", "true");

    w.appendChild(img);
    w.appendChild(frame);
    front.appendChild(w);
  }

  /* *** GO-Button (Play + zur Playlist hinzufügen) *** */

  const goButton = document.createElement("button");
  goButton.className = "go-button";
  goButton.title = "Play from first episode";
  goButton.setAttribute("aria-label", "Play from first episode");

  const goImage = document.createElement("img");
  goImage.src = getAssetSrc("asset-go-button");
  goImage.alt = "";
  goButton.appendChild(goImage);

  goButton.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
        await loadPodcastIntoQueue(podcast.id);
    } catch (err) {
      console.error(err);
        showNotification("Error playing: " + (err?.message || err), "error");
    }
  });

  goButton.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goButton.click();
    }
  });

  front.appendChild(goButton);

  /* *** MORE-Button (Flip zur Rückseite) *** */

  const moreButton = document.createElement("button");
  moreButton.className = "more-button";
  moreButton.title = "Podcast description";
  moreButton.setAttribute("aria-label", "Show podcast description");

  const moreImage = document.createElement("img");
  moreImage.src = getAssetSrc("asset-more-button");
  moreImage.alt = "";
  moreButton.appendChild(moreImage);

  moreButton.addEventListener("click", (e) => {
    e.stopPropagation();
    wrap.classList.add("flipped");
  });

  moreButton.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      moreButton.click();
    }
  });

  front.appendChild(moreButton);

  /* *** Back-Seite *** */

  const back = document.createElement("div");
  back.className = "card-back";

  const backImg = document.createElement("img");
  backImg.src = getAssetSrc("asset-card-back");
  backImg.alt = "";
  back.appendChild(backImg);

  const txt = document.createElement("div");
  txt.className = "description-text";
  txt.textContent = podcast.description || "NO DESCRIPTION AVAILABLE.";
  back.appendChild(txt);

  /* *** BACK-Button (zur Front flippen) *** */

  const backButton = document.createElement("button");
  backButton.className = "back-button";
  backButton.title = "Back to Podcast-card";
  backButton.setAttribute("aria-label", "Back to podcast card");

  const backBtnImage = document.createElement("img");
  backBtnImage.src = getAssetSrc("asset-back-button");
  backBtnImage.alt = "";
  backButton.appendChild(backBtnImage);

  backButton.addEventListener("click", (e) => {
    e.stopPropagation();
    wrap.classList.remove("flipped");
  });

  backButton.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      backButton.click();
    }
  });

  back.appendChild(backButton);

  /* *** Zusammenfügen *** */

  inner.appendChild(front);
  inner.appendChild(back);
  scaler.appendChild(inner);
  wrap.appendChild(scaler);

  return wrap;
}

/* *** Sichtbarkeit der Prev/NEXT-Steuerung *** */

function updateNavVisibility(pageSize) {
  const prev = document.querySelector(".picks-nav.prev");
  const next = document.querySelector(".picks-nav.next");
  const tooFew = _items.length <= pageSize;

  if (prev) {
    prev.disabled = tooFew;
    prev.style.visibility = tooFew ? "hidden" : "visible";
  }

  if (next) {
    next.disabled = tooFew;
    next.style.visibility = tooFew ? "hidden" : "visible";
  }
}

/* *** Seite rendern *** */

function renderPage() {
  computeCols();

  const grid = document.getElementById("home-suggestions-grid");
  const status = document.getElementById("picks-status");
  if (!grid) return;

  grid.innerHTML = "";

  if (!_items.length) {
    if (status) status.textContent = "NO DREAMY PICKS RIGHT NOW. TRY AGAIN LATER.";
    updateNavVisibility(1);
    return;
  } else if (status) {
    status.textContent = "";
  }

  const pageSize = Math.min(getCols(), Math.max(1, _items.length));
  updateNavVisibility(pageSize);

  for (let i = 0; i < pageSize; i++) {
    const idx = (_cursor + i) % _items.length;
    grid.appendChild(buildPodcastCard(_items[idx]));
  }
}

/* *** Nächste/Vorherige Seite (schiebt den Cursor) *** */

function nextPage() {
  if (!_items.length) return;
  const step = Math.max(1, computeCols());
  _cursor = (_cursor + step) % _items.length;
  renderPage();
}

function prevPage() {
  if (!_items.length) return;
  const step = Math.max(1, computeCols());
  _cursor = (_cursor - step) % _items.length;
  if (_cursor < 0) _cursor += _items.length;
  renderPage();
}

/* *** Kleiner Promise-Pool (begrenzte Parallelität) *** */

async function runPool(tasks, concurrency = 3) {
  const results = new Array(tasks.length);
  let idx = 0;

  async function worker() {
    while (idx < tasks.length) {
      const i = idx++;
      try {
        results[i] = await tasks[i]();
      } catch (e) {
        results[i] = { __error: e };
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, worker);
  await Promise.all(workers);
  return results;
}

/* *** Daten laden: Sleep-Picks aus fyyd *** */

async function loadSleepPicks() {
  if (_loading || _loaded) return;

  _loading = true;

  const status = document.getElementById("picks-status");
  if (status) status.textContent = "CATCHING DREAMY PODCASTS… ｡☆ *.☽ ☆ﾟ";
  try {
    const keywords = pickSleepKeywords(8);

      /* Create podcast search tasks */
      const tasks = keywords.map((keyword) => async () => {
          const data = await fetchFyydByTitle(keyword, 12000);

          return data && Array.isArray(data.data)
              ? data.data
              : [];
      });

    const settledArrays = await runPool(tasks, 3);

    const map = new Map();
    for (const arr of settledArrays) {
      if (Array.isArray(arr)) {
        for (const it of arr) {
          if (it && it.id != null && !map.has(it.id)) {
            map.set(it.id, it);
          }
        }
      }
    }

    let items = Array.from(map.values());
    const rawItems = items.slice();

    const needles = [
      "sleep",
      "bedtime",
      "insomnia",
      "asmr",
      "lullaby",
      "white noise",
      "pink noise",
      "brown noise",
      "rain",
      "ocean",
      "background noise",
      "calm",
      "relax"
    ];

    items = items.filter((it) => {
      const s = ((it.title || "") + " " + (it.description || "")).toLowerCase();
      return needles.some((n) => s.includes(n));
    });

    if (!items.length) items = rawItems;

    _items = shuffle(items);
    _cursor = 0;
    _page = 0;
    _loaded = true;

    renderPage();

    if (status) {
      status.textContent = _items.length ? "" : "NO SLEEPY PICKS FOUND. TRY AGAIN LATER.";
    }
  } catch (err) {
    console.error("sleep picks error:", err);
    if (status) status.textContent = "COULD NOT LOAD SUGGESTION. PLEASE TRY AGAIN LATER.";
    renderPage();
  } finally {
    _loading = false;
  }
}

/* *** Init: Events, Wiederherstellung, Resize-Handling *** */

document.addEventListener("DOMContentLoaded", () => {
  computeCols();

  const prevBtn = document.querySelector(".gold-card--picks .picks-nav.prev");
  const nextBtn = document.querySelector(".gold-card--picks .picks-nav.next");

  const hadPicks = restorePicksFromSession();

  if (prevBtn) {
    prevBtn.addEventListener("click", prevPage);
    prevBtn.setAttribute("data-tooltip", "PREVIOUS");
    prevBtn.setAttribute("aria-label", "PREVIOUS");
    prevBtn.removeAttribute("title");
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", nextPage);
    nextBtn.setAttribute("data-tooltip", "NEXT");
    nextBtn.setAttribute("aria-label", "NEXT");
    nextBtn.removeAttribute("title");
  }

  const picksCard = document.querySelector(".gold-card--picks");
  const zoomBtn = document.querySelector(".gold-card--picks .picks-zoom");

  if (picksCard && zoomBtn) {
    zoomBtn.setAttribute("data-tooltip", "ZOOM");
    zoomBtn.setAttribute("aria-label", "ZOOM");
    zoomBtn.removeAttribute("title");

    zoomBtn.addEventListener("click", () => {
      if (window.innerWidth <= 500) {
          showNotification("ZOOM IS ONLY AVAILABLE ON LARGER SCREENS", "info");
        return;
      }

      const zoomed = picksCard.classList.toggle("is-zoomed");

      zoomBtn.setAttribute("aria-pressed", zoomed ? "true" : "false");
      zoomBtn.textContent = zoomed ? "↩" : "🔍︎";
      zoomBtn.setAttribute("data-tooltip", zoomed ? "EXIT ZOOM" : "ZOOM");
      zoomBtn.setAttribute("aria-label", zoomed ? "EXIT ZOOM" : "ZOOM");
      zoomBtn.removeAttribute("title");

      if (typeof renderPage === "function") {
        renderPage();
      }

      picksCard.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const home = document.getElementById("home");
  const visible =
    home &&
    (home.classList.contains("active") ||
      home.style.display === "block" ||
      !document.querySelector(".section.active"));

  if (visible && !_loaded && !hadPicks) {
    loadSleepPicks();
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const beforeCols = getCols();
      const cols = computeCols();

      if (_loaded && _items.length) {
        _cursor = ((_cursor % _items.length) + _items.length) % _items.length;
      }

      if (_loaded) {
        const pageSize = Math.max(1, cols);
        const totalPages = Math.ceil(_items.length / pageSize) || 1;
        _page = _page % totalPages;

        if (cols !== beforeCols) {
          renderPage();
        }
      }
    }, 100);
  });
});
