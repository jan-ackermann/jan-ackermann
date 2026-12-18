const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let savedPreference;

try {
    savedPreference = localStorage.getItem("darkMode");
} catch {
    // Theme switching still works when browser storage is unavailable.
}

function syncThemeToggle() {
    const toggle = document.getElementById("darkModeToggle");
    if (!toggle) return;

    const isDark = document.documentElement.classList.contains("dark-mode");
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";
    const icon = toggle.querySelector("i");
    icon.classList.toggle("fa-sun", isDark);
    icon.classList.toggle("fa-moon", !isDark);
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);
}

function applyTheme(isDark) {
    document.documentElement.classList.toggle("dark-mode", isDark);
    syncThemeToggle();
}

function toggleDarkMode() {
    const isDark = !document.documentElement.classList.contains("dark-mode");
    applyTheme(isDark);
    savedPreference = isDark ? "enabled" : "disabled";
    try {
        localStorage.setItem("darkMode", savedPreference);
    } catch {
        // Keep the chosen theme for this visit even without persistent storage.
    }
}

// Run in the head so the theme is applied before the page is first painted.
applyTheme(savedPreference === "enabled" ||
    (savedPreference !== "disabled" && systemTheme.matches));

systemTheme.addEventListener('change', e => {
    if (savedPreference !== "enabled" && savedPreference !== "disabled") {
        applyTheme(e.matches);
    }
});

window.addEventListener('DOMContentLoaded', () => {
    syncThemeToggle();
    document.getElementById("darkModeToggle").addEventListener("click", toggleDarkMode);
    document.getElementById("current-year").textContent = new Date().getFullYear();
    collapseOlderNews();
    setupPaperFilters();

    const interests = document.querySelector('.interests-section');
    if (interests) {
        function revealInterests() {
            if (location.hash === '#interests') interests.open = true;
        }
        revealInterests();
        window.addEventListener('hashchange', revealInterests);
    }
});

function setupPaperFilters() {
    const filters = document.querySelector('.paper-filters');
    if (!filters) return;

    const buttons = filters.querySelectorAll('button');
    const papers = [...document.querySelectorAll('.publication-card')];
    const matches = (paper, topic) => topic === 'all' || paper.dataset.topic === topic;

    function select(topic) {
        for (const button of buttons) {
            button.setAttribute('aria-pressed', button.dataset.filter === topic);
        }
        for (const paper of papers) {
            paper.hidden = !matches(paper, topic);
        }
    }

    for (const button of buttons) {
        const topic = button.dataset.filter;
        button.addEventListener('click', () => select(topic));
    }
    select('all');
    filters.hidden = false;

    // Reveal a hidden target before the browser follows a News link, even for a repeated hash.
    function revealPaper(hash) {
        const paper = document.getElementById(hash.slice(1));
        if (!paper?.hidden || !papers.includes(paper)) return;
        select('all');
        paper.scrollIntoView();
    }
    for (const link of document.querySelectorAll('#news a[href^="#"]')) {
        link.addEventListener('click', event => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey) revealPaper(link.hash);
        });
    }
    window.addEventListener('hashchange', () => revealPaper(location.hash));
}

function collapseOlderNews(visibleCount = 5) {
    const newsList = document.querySelector(".news-list");
    if (!newsList) return;

    const items = [...newsList.querySelectorAll(".news-item")];
    if (items.length <= visibleCount) return;

    const details = document.createElement("details");
    details.className = "news-archive";

    const hiddenCount = items.length - visibleCount;
    const summary = document.createElement("summary");
    summary.textContent = `Show ${hiddenCount} older update${hiddenCount === 1 ? "" : "s"}`;
    details.appendChild(summary);

    items.slice(visibleCount).forEach((item) => details.appendChild(item));
    newsList.appendChild(details);
}

window.addEventListener('DOMContentLoaded', () => {
    if (navigator.clipboard?.writeText) {
        for (const template of document.querySelectorAll('.citation')) {
            const link = template.previousElementSibling;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'copy-citation';
            button.textContent = 'BibTeX';
            button.title = 'Copy arXiv citation';
            link.replaceWith(button);
            enableCopy(button, template.content.textContent, link);
        }
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    for (const link of document.querySelectorAll('[data-preview]')) {
        let video;
        function play() {
            if (reducedMotion.matches) return;
            if (!video) {
                video = document.createElement('video');
                video.muted = true;
                video.playsInline = true;
                video.setAttribute('aria-hidden', 'true');
                video.src = link.dataset.preview;
                video.onplaying = () => video.hidden = false;
                video.onended = stop;
                video.hidden = true;
                link.append(video);
            }
            video.play().catch(() => { video.hidden = true; });
        }
        function stop() {
            if (!video) return;
            video.pause();
            video.hidden = true;
            video.currentTime = 0;
        }
        link.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse') play();
        });
        link.addEventListener('pointerleave', stop);
        link.addEventListener('focus', () => {
            if (link.matches(':focus-visible')) play();
        });
        link.addEventListener('blur', stop);
        reducedMotion.addEventListener('change', stop);
    }
});

function enableCopy(button, value, fallback) {
    const label = button.textContent;
    button.setAttribute('aria-live', 'polite');
    let timer;
    button.addEventListener('click', async () => {
        clearTimeout(timer);
        try {
            await navigator.clipboard.writeText(value);
            button.textContent = 'Copied';
        } catch {
            button.replaceWith(fallback);
            fallback.focus();
            return;
        }
        timer = setTimeout(() => { button.textContent = label; }, 1800);
    });
}
