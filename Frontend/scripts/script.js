//@ ts-check

"use strict";

/* Display the search loading indicator */
function showLoader() {
    const loader = document.getElementById("loading-spinner");
    const resultsDiv = document.getElementById("podcast-list");
    const statusEl = document.getElementById("status-message");
    const resultCount = document.getElementById("search-result-count");

    if (loader) {
        loader.style.display = "flex";
    }

    if (resultsDiv) {
        resultsDiv.innerHTML = "";
    }

    if (statusEl) {
        statusEl.classList.remove("search-empty");
        statusEl.textContent = "";
        statusEl.style.display = "none";
    }

    if (resultCount) {
        resultCount.textContent = "";
    }
}

/* Hide the search loading indicator */
function hideLoader() {
    const loader = document.getElementById("loading-spinner");

    if (loader) {
        loader.style.display = "none";
    }
}

/* *** Initialisierung (nach DOM-Inhalt geladen); Stellt vorherige Session wieder her & verdrahtet Header/Dropdowns *** */

document.addEventListener("DOMContentLoaded", () => {
    setupSessionManagement();
    restoreSession();
    updateAuthUI();

  // Header-Buttons (HOME, LOGIN, FAVORITES)
  const header = document.querySelector(".hero-header");
  if (header) {
    header.querySelectorAll("[data-action]:not([data-init])").forEach((el) => {
      el.dataset.init = "1";
      el.addEventListener("click", () => {
        const act = el.getAttribute("data-action");
        const token = getAuthToken();

        if (act === "home") {
            resetSearch();
            window.history.pushState({}, '', '/');
        }
        else if (act === "login") {
            showSection("login");
            window.history.pushState({}, '', '/login');
        }
        else if (act === "favorites") {
            if (!token) {
                showNotification("Please log in first.", "info");
                showSection("login");
                return;
            }
            showFavorites();
            window.history.pushState({}, '', '/favorites');
        }
      });
    });

      document.querySelectorAll('a[href^="/"]').forEach((link) => {
          link.addEventListener('click', (e) => {
              e.preventDefault();
              const href = link.getAttribute("href");
              window.history.pushState({}, '', href);
              handleNavigation();
          });
      });

      window.addEventListener('popstate', handleNavigation);

      handleNavigation();
  }

    /* Password reset dialog events */

    const passwordResetModal = document.getElementById("forgotPasswordModal");

    if (passwordResetModal instanceof HTMLDialogElement) {
        passwordResetModal.addEventListener("click", (event) => {
            if (event.target === passwordResetModal) {
                closeForgotPasswordModal();
            }
        });

    }

  // GENRE-Dropdown: Toggle & Auswahl
  const genreBtn = document.getElementById("genreButton");
  const genreMenu = document.getElementById("genreMenu");
  if (genreBtn && genreMenu) {
    genreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = genreMenu.style.display === "flex";
      closeAllMenus("genre");
      genreMenu.style.display = isOpen ? "none" : "flex";
      genreBtn.setAttribute("aria-expanded", String(!isOpen));
      if (!isOpen) clampDropdownToViewport(genreMenu);
    });

    genreMenu.addEventListener("click", async (e) => {
      const option = e.target.closest(".genre-option");
      if (!option) return;
      e.stopPropagation();

      const selected = option.dataset.genre;
      closeAllMenus();

      if (selected === "Favorites") {
        updateFavoritesUI();
        return;
      }

      showSection("results");
      await searchByGenre(selected);
    });
  }

  // SETTINGS-Dropdown: Toggle & Scroll zu Unterseite
  const settingsBtn = document.getElementById("settingsButton");
  const settingsMenu = document.getElementById("settingsMenu");

  if (settingsBtn && settingsMenu) {
      settingsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = settingsMenu.style.display === "flex";
      closeAllMenus("settings");
      settingsMenu.style.display = isOpen ? "none" : "flex";
      settingsBtn.setAttribute("aria-expanded", String(!isOpen));
      if (!isOpen) clampDropdownToViewport(settingsMenu);
    });

    settingsMenu.querySelectorAll(".setting-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        const key = opt.dataset.setting;
        showSection("settings");
        closeAllMenus();
        const anchor = document.getElementById(`settings-${key}`);
        if (anchor) {
          anchor.scrollIntoView({ behavior: "smooth", block: "start" });
          setTimeout(() => anchor.querySelector(".dream-box")?.focus({ preventScroll: true }), 350);
        }
      });
    });

    // PROFILE-Dropdown
    const userMenuBtn = document.getElementById('user-menu-button');
    const userDropdown = document.getElementById('user-dropdown');

    if (userMenuBtn && userDropdown) {
        userMenuBtn.addEventListener('click', (e) => {
          e.stopPropagation();

          closeAllMenus();

          const isOpen = userDropdown.style.display === 'flex';
          userDropdown.style.display = isOpen ? 'none' : 'flex';
          userMenuBtn.setAttribute('aria-expanded', String(!isOpen));

          if (!isOpen) {
              clampDropdownToViewport(userDropdown);
          }
        });
    }

    const profileBtn = document.getElementById('profile-button');
      if (profileBtn) {
          profileBtn.addEventListener('click', (e) => {
              e.preventDefault();

              if (userDropdown) userDropdown.style.display = 'none';
              if (userMenuBtn) userMenuBtn.setAttribute('aria-expanded', 'false');

              showProfilePage();
          });
      }

      // Alle Account-Settings Buttons auf einmal behandeln
      document.querySelectorAll('#account-settings-btn, [data-action="account-settings"]').forEach(btn => {
          btn.addEventListener('click', (e) => {
              e.preventDefault();

              // User-Dropdown schließen
              const userDropdown = document.getElementById('user-dropdown');
              const userMenuBtn = document.getElementById('user-menu-button');

              if (userDropdown) userDropdown.style.display = 'none';
              if (userMenuBtn) userMenuBtn.setAttribute('aria-expanded', 'false');

              showSettingsPage();
          });
      });

      /* Handle password change submission */
      const changePasswordForm = document.getElementById("change-password-form");

      if (changePasswordForm) {
          changePasswordForm.addEventListener("submit", handlePasswordChange);
      }
  }

  // Alle Menüs bei Außenklick / ESC schließen
  document.addEventListener("click", () => closeAllMenus());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAllMenus(); });

  //Registrierung- & Login-/Logout-Behandlung
    const registerForm = document.getElementById("register-form");
    if(registerForm) {
        registerForm.addEventListener("submit", handleRegister);
    }

    const loginForm = document.getElementById("login-form");
    if(loginForm) {
        loginForm.addEventListener("submit", handleLogin);
    }

    const logoutBtn = document.getElementById("logout-button");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            handleLogout();
        });
    }
});

/* *** Dropdown-Begrenzung: klemmt Menü horizontal in Viewport *** */

function clampDropdownToViewport(menu) {
  if (!menu) return;
  menu.style.left = "auto";
  menu.style.right = "0";
  menu.style.transform = "none";

  requestAnimationFrame(() => {
    const pad = 8;
    const r = menu.getBoundingClientRect();

    if (r.right > window.innerWidth - pad) {
      menu.style.right = `${window.innerWidth - pad - r.right}px`;
    }
    if (r.left < pad) {
      menu.style.right = "auto";
      menu.style.left = "0";
      const r2 = menu.getBoundingClientRect();
      if (r2.left < pad) menu.style.left = `${pad - r2.left}px`;
    }
  });
}

/* *** Menüs schließen (optional eines offen lassen); except: genre, settings (null) *** */

function closeAllMenus(except = null) {
  const genreBtn = document.getElementById("genreButton");
  const genreMenu = document.getElementById("genreMenu");
  const settingsBtn = document.getElementById("settingsButton");
  const settingsMenu = document.getElementById("settingsMenu");

  if (genreMenu && except !== "genre") {
    genreMenu.style.display = "none";
    genreBtn?.setAttribute("aria-expanded", "false");
  }
  if (settingsMenu && except !== "settings") {
    settingsMenu.style.display = "none";
    settingsBtn?.setAttribute("aria-expanded", "false");
  }
}

/* Restore the previous application view */
function restoreSession() {
    const token = getAuthToken();

    /* Restore account data */
    if (token && typeof window.loadFavoritesFromServer === "function") {
        setTimeout(() => {
            window.loadFavoritesFromServer();
        }, 100);
    }

    if (token && typeof window.loadPlaylistFromServer === "function") {
        setTimeout(() => {
            window.loadPlaylistFromServer();
        }, 150);
    }

    /* Check view initialization */
    const isNewSession = !sessionStorage.getItem("sessionInitialized");

    if (!isNewSession) {
        return;
    }

    sessionStorage.setItem("sessionInitialized", "true");

    /* Restore the previous detail view */
    const wantsReturn = sessionStorage.getItem("returnOnLoad") === "1";

    if (wantsReturn) {
        sessionStorage.removeItem("returnOnLoad");

        const origin = sessionStorage.getItem("returnSection") || "home";
        const scrollY = parseInt(
            sessionStorage.getItem("returnScrollY") || "0",
            10
        );

        const lastResults = sessionStorage.getItem("lastSearchResults");

        if (lastResults && origin === "results") {
            insertSearchResults(JSON.parse(lastResults));
        }

        showSection(origin);

        requestAnimationFrame(() => {
            setTimeout(() => {
                window.scrollTo({
                    top: isNaN(scrollY) ? 0 : scrollY,
                    behavior: "auto"
                });
            }, 0);
        });

        return;
    }

    /* Restore the previous search query */
    const lastQuery = sessionStorage.getItem("lastSearchQuery");

    if (lastQuery && !lastQuery.startsWith("genre:")) {
        const input = document.getElementById("titleSearch");

        if (input) {
            input.value = lastQuery;
        }
    }

    /* Restore search results or show the home page */
    const lastResults = sessionStorage.getItem("lastSearchResults");

    if (lastResults) {
        insertSearchResults(JSON.parse(lastResults));
        showSection("results");
    } else {
        showSection("home");
    }
}

/* *** Details öffnen: an podcast_seite.js delegieren *** */

function navigateToDetails(podcastId) {
  try { showPodcastDetails?.(podcastId); } catch (_) {}
}

/* URL-Änderungen abarbeiten */

function handleNavigation() {
    const path = window.location.pathname;

    if(path === '/login') {
        showSection("login");
    } else if (path === '/register') {
        showSection("register");
    } else if (path === '/profile') {
        showProfilePage();
    } else if (path === '/account') {
        showSettingsPage();
    } else if (path === '/') {
        showSection("home");
    } else if (path === '/favorites') {
        showSection("favorites-section");
    } else {
        showSection("home");
    }
}

/* *** Startseiten-Chips: Genre-Suche starten *** */

document.addEventListener("click", (e) => {
  const chip = e.target.closest(".genre-chip");
  if (!chip) return;
  const genre = chip.dataset.genre;
  if (!genre) return;
  searchByGenre(genre);
});

/* *** „Zurück zur Liste“: vorige Section + Scrollposition wiederherstellen; (von Buttons & Browser-Zurücktaste genutzt) *** */

window.backToList = function () {
  const origin = sessionStorage.getItem("returnSection") ||
    (sessionStorage.getItem("lastSearchResults") ? "results" : "home");
  const y = parseInt(sessionStorage.getItem("returnScrollY") || "0", 10);

  showSection(origin);
  requestAnimationFrame(() => {
    window.scrollTo({ top: isNaN(y) ? 0 : y, behavior: "auto" });
  });
};

/* *** History-Handling für Details-Ansicht (Browser-Zurück) *** */

(function initBackNav() {
  window.addEventListener("popstate", (ev) => {
    const st = ev.state;
    if (st && st.view === "details") {
      const origin = st.origin || sessionStorage.getItem("returnSection") || "home";
      const y = typeof st.scrollY === "number"
        ? st.scrollY
        : parseInt(sessionStorage.getItem("returnScrollY") || "0", 10);

      showSection(origin);
      requestAnimationFrame(() => {
        window.scrollTo({ top: isNaN(y) ? 0 : y, behavior: "auto" });
      });
    }
  });

  // Statische Back-Buttons im Markup an unsere Logik anschließen
  document.addEventListener("click", (e) => {
    const el = e.target.closest('.back-btn,[data-action="back-to-list"],#back-to-list');
    if (!el) return;
    e.preventDefault();
    window.backToList();
  });
})();
/* *** Dynamischer Header-Abstand: schreibt die aktuelle Headerhöhe in die CSS-Variable --header-h *** */

(function dynamicHeaderGap() {
  const header = document.querySelector(".hero-header");
  if (!header) return;

  const root = document.documentElement;
  const update = () => root.style.setProperty("--header-h", header.offsetHeight + "px");

  window.updateHeaderOffset = update;
  update();
  document.fonts?.ready?.then(update);
  window.addEventListener("load", update);
  window.addEventListener("resize", update);

  const ro = new ResizeObserver(update);
  ro.observe(header);
})();

/* *** Back-Button im Details-Bereich auf „smarte“ Rückkehr schalten *** */
(function fixStaticBackBtn() {
  const btn = document.querySelector("#podcast-details-section .back-btn");
  if (!btn) return;
  btn.onclick = null;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    if (typeof window.backToList === "function") {
      window.backToList();
    } else {
      const hasResults = !!sessionStorage.getItem("lastSearchResults");
      showSection(hasResults ? "results" : "home");
    }
  });
})();

function updateAuthUI() {
    const token = getAuthToken();
    const loginButton = document.getElementById("login-button");
    const userMenu = document.getElementById("user-menu");
    const settingsButton = document.getElementById("settingsButton");
    const settingsMenu = document.getElementById("settingsMenu");
    const favoritesButton = document.querySelector('[data-action="favorites"]');
    const accountSettingsBtn = document.querySelector('[data-action="account-settings"]');
    const profileButton = document.getElementById('profile-button');

    if (token) {

        if (loginButton) loginButton.style.display = "none";
        if (userMenu) userMenu.style.display = "block";

        if (settingsButton) settingsButton.style.display = "none";
        if (settingsMenu) settingsMenu.style.display = "none";

        if (favoritesButton) favoritesButton.style.display = "inline-block";
        if (accountSettingsBtn) accountSettingsBtn.style.display = "block";
        if (profileButton) profileButton.style.display = "block";

        const user = getAuthUser();

        if (user?.name) {
            const usernameSpan = document.getElementById("header-username");
            if (usernameSpan) {
                usernameSpan.textContent = user.name;
            }
        }
    } else {

        if (loginButton) loginButton.style.display = "inline-block";
        if (userMenu) userMenu.style.display = "none";

        if (settingsButton) settingsButton.style.display = "inline-block";
        if (favoritesButton) favoritesButton.style.display = "none";
        if (accountSettingsBtn) accountSettingsBtn.style.display = "none";
        if (profileButton) profileButton.style.display = "none";

        const usernameSpan = document.getElementById("header-username");
        if (usernameSpan) usernameSpan.textContent = "";
    }
}

/* *** FORGOT PASSWORD FUNCTIONS *** */
/* Open the password reset dialog */

/**
 * @param {Event} event
 */
function openForgotPasswordModal(event) {
    event.preventDefault();

    const modal = document.getElementById("forgotPasswordModal");

    if (modal instanceof HTMLDialogElement && !modal.open) {
        modal.showModal();
    }
}

/* Close the password reset dialog */

function closeForgotPasswordModal() {
    const modal = document.getElementById("forgotPasswordModal");

    if (modal instanceof HTMLDialogElement && modal.open) {
        modal.close();
    }
}
