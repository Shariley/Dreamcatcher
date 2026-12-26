/* *** Titelsuche: Form-Submit oder ENTER *** */

async function getPodcast() {
    const input = document.getElementById("titleSearch");
    const searchTitle = (input?.value || "").trim();

    if (!searchTitle) {
        const s = document.getElementById("status-message");
        showNotification("Please enter a search term", "info");
        return;
    }

    sessionStorage.setItem("lastSearchQuery", searchTitle);
    showSection("results");
    showLoader();

    try {
        await fetchPodcasts(searchTitle);
    } finally {
        hideLoader();
    }
}

/* *** Genre-Suche: mehrere Keywords anfragen, Ergebnisse zusammenführen & deduplizieren *** */

async function searchByGenre(genreName) {
    const resultsDiv = document.getElementById("podcast-list");
    const statusEl = document.getElementById("status-message");
    const keywords = GENRE_KEYWORDS[genreName] || [];

    showSection("results");
    showLoader();

    // Kein Keyword → Hinweis anzeigen
    if (keywords.length === 0) {
        if (resultsDiv) {
            resultsDiv.innerHTML = '<p class="search-status">No search keywords yet for this genre.</p>';
        }
        hideLoader();
        return;
    }

    try {
        const settled = await Promise.allSettled(keywords.map((k) => fetchFyydByTitle(k)));

        // Alle Items einsammeln (nur erfolgreiche Requests)
        const allItems = [];
        for (const s of settled) {
            if (s.status === "fulfilled" && s.value && Array.isArray(s.value.data)) {
                allItems.push(...s.value.data);
            }
        }

        // De-Dup nach Podcast-ID
        const mapById = new Map();
        for (const item of allItems) {
            if (item && item.id != null && !mapById.has(item.id)) mapById.set(item.id, item);
        }
        const deduped = Array.from(mapById.values());

        /* Display the empty genre search state */
        if (deduped.length === 0) {
            insertSearchResults({ data: [] });
            return;
        }

        const mergedData = { data: deduped };
        sessionStorage.setItem("lastSearchQuery", `genre:${genreName}`);
        sessionStorage.setItem("lastSearchResults", JSON.stringify(mergedData));

        insertSearchResults(mergedData);
        showSection("results");

    } catch (err) {
        console.error("Genre search error:", err);
        if (statusEl) statusEl.textContent = `Error while searching ${genreName}: ${err.message}`;
        if (resultsDiv) resultsDiv.innerHTML = '<p class="search-status">ERROR. PLEASE RELOAD THIS SITE OR TRY AGAIN LATER.</p>';
    } finally {
        hideLoader();
    }
}

/**
 * Fetches and displays podcast search results.
 * @param {string} title
 */
async function fetchPodcasts(title) {
    try {
        const data = await fetchFyydByTitle(title);

        sessionStorage.setItem(
            "lastSearchResults",
            JSON.stringify(data)
        );

        insertSearchResults(data);
    } catch (error) {
        showNotification(
            "Error retrieving podcasts: " + error.message,
            "error"
        );

        const list = document.getElementById("podcast-list");

        if (list) {
            list.innerHTML = "<p>An error occurred. Please try again later.</p>";
        }
    }
}

/* *** Suchergebnisse als Flip-Cards rendern (Front: Bild/Buttons, Back: Beschreibung), Erwartet fyyd-Payload { data: [...] } *** */
function insertSearchResults(data) {
    const resultsDiv = document.getElementById("podcast-list");
    const statusEl = document.getElementById("status-message");
    if (!resultsDiv || !statusEl) return;

    resultsDiv.innerHTML = "";
    const items = data?.data ?? [];

    /* Update the search result count */
    const resultCount = document.getElementById("search-result-count");

    if (resultCount) {
        resultCount.textContent = items.length > 0
            ? `${items.length} ${items.length === 1 ? "podcast" : "podcasts"} found`
            : "";
    }

    /* Display the empty search state */
    statusEl.classList.toggle("search-empty", items.length === 0);

    if (!items.length) {
        statusEl.innerHTML = `
        <span class="search-empty-title">
            NO PODCASTS FOUND
        </span>
        <span class="search-empty-description">
            Try a different search term or explore another genre.
        </span>
    `;

        statusEl.style.display = "block";
        return;
    }

    statusEl.textContent = "";
    statusEl.style.display = "none";

    for (const podcast of items) {
        const podcastDiv = document.createElement("div");
        podcastDiv.classList.add("podcast-item");

        const cardInner = document.createElement("div");
        cardInner.classList.add("card-inner");

        // VORDERSEITE (öffnet Details bei Klick)
        const cardFront = document.createElement("div");
        cardFront.classList.add("card-front");
        cardFront.style.cursor = "pointer";
        cardFront.title = "To podcast-page";
        cardFront.addEventListener("click", () => navigateToDetails(podcast.id));

        if (podcast.imgURL || podcast.layoutImageURL) {
            const imageWrapper = document.createElement("div");
            imageWrapper.classList.add("image-wrapper");

            const contentImage = document.createElement("img");
            contentImage.classList.add("content-image");
            contentImage.src = podcast.imgURL || podcast.layoutImageURL;
            contentImage.alt = "Podcast image";

            const frameOverlay = document.createElement("img");
            frameOverlay.classList.add("frame-overlay");
            frameOverlay.src = getAssetSrc("asset-card-frame");
            frameOverlay.alt = "";
            frameOverlay.setAttribute("aria-hidden", "true");

            imageWrapper.appendChild(contentImage);
            imageWrapper.appendChild(frameOverlay);
            cardFront.appendChild(imageWrapper);
        }

        // GO-Button (abspielen + in Queue laden)
        const goButton = document.createElement("button");
        goButton.type = "button";
        goButton.classList.add("go-button");
        goButton.title = "Play from first episode";
        goButton.setAttribute("aria-label", "Play from first episode");

        const goButtonImage = document.createElement("img");
        goButtonImage.src = getAssetSrc("asset-go-button");
        goButtonImage.alt = "";
        goButton.appendChild(goButtonImage);

        goButton.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            try {
                await loadPodcastIntoQueue(podcast.id);
            } catch (error) {
                console.error("GO handler error:", error);
                showNotification("Error playing podcast: " + error.message, "error");
            }
        });

        cardFront.appendChild(goButton);

        // MORE-Button (zur Rückseite flippen)
        const moreButton = document.createElement("button");
        moreButton.type = "button";
        moreButton.classList.add("more-button");
        moreButton.title = "Podcast description";
        moreButton.setAttribute("aria-label", "Podcast description");

        const moreButtonImage = document.createElement("img");
        moreButtonImage.src = getAssetSrc("asset-more-button");
        moreButtonImage.alt = "";
        moreButton.appendChild(moreButtonImage);

        moreButton.addEventListener("click", (e) => {
            e.stopPropagation();
            podcastDiv.classList.add("flipped");
        });

        cardFront.appendChild(moreButton);

        // RÜCKSEITE
        const cardBack = document.createElement("div");
        cardBack.classList.add("card-back");

        const backImg = document.createElement("img");
        backImg.src = getAssetSrc("asset-card-back");
        backImg.alt = "";
        backImg.setAttribute("aria-hidden", "true");
        cardBack.appendChild(backImg);

        const backText = document.createElement("div");
        backText.classList.add("description-text");
        backText.textContent = podcast.description || "Keine Beschreibung verfügbar.";
        cardBack.appendChild(backText);

        // BACK-Button (zur Vorderseite zurück)
        const backButton = document.createElement("button");
        backButton.type = "button";
        backButton.classList.add("back-button");
        backButton.title = "Back to Podcast-card";
        backButton.setAttribute("aria-label", "Back to Podcast-card");

        const backButtonImage = document.createElement("img");
        backButtonImage.src = getAssetSrc("asset-back-button");
        backButtonImage.alt = "";
        backButton.appendChild(backButtonImage);

        backButton.addEventListener("click", (e) => {
            e.stopPropagation();
            podcastDiv.classList.remove("flipped");
        });

        cardBack.appendChild(backButton);

        // Zusammenbauen (mit Scale-Wrapper)
        cardInner.appendChild(cardFront);
        cardInner.appendChild(cardBack);

        const scaleWrap = document.createElement("div");
        scaleWrap.classList.add("card-scale");
        scaleWrap.appendChild(cardInner);

        podcastDiv.appendChild(scaleWrap);
        resultsDiv.appendChild(podcastDiv);
    }
}

/* Handle search form submission */

document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("podcast-search-form");

    if (!searchForm) {
        return;
    }

    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        getPodcast();
    });
});

/* *** Suche zurücksetzen und zur Startseite wechseln *** */
function resetSearch() {
    const input = document.getElementById("titleSearch");
    if (input) input.value = "";
    const list = document.getElementById("podcast-list");
    if (list) list.innerHTML = "";
    const statusEl = document.getElementById("status-message");
    if (statusEl) { statusEl.textContent = ""; statusEl.style.display = "none"; }

    sessionStorage.removeItem("lastSearchQuery");
    sessionStorage.removeItem("lastSearchResults");

    showSection("home");
    window.history.pushState({}, '', '/');
}
