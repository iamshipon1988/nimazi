// Guide page: a menu of topics (the hub) plus one screen per topic.
// Topics are addressed by hash, e.g. guide.html#wudu, so the browser's
// back button / swipe-back works, and each topic has a shareable link.

(function () {
    const hub = document.getElementById('guideHub');
    const layout = hub.parentElement;
    const topicLinks = hub.querySelectorAll('a.guide-link[href^="#"]');
    let shownHash;
    const topics = document.querySelectorAll('.guide-topic');
    let hubScroll = 0;        // restore the menu position when coming back
    let openedFromHub = false; // decides whether "back" can use history.back()

    function showRoute() {
        if (shownHash === location.hash) return;
        shownHash = location.hash;
        let id;
        try { id = decodeURIComponent(shownHash.slice(1)); } catch { id = ''; }
        const topic = document.getElementById('topic-' + id)?.closest('.guide-topic');

        topics.forEach(t => { t.hidden = t !== topic; });
        layout.classList.toggle('has-topic', Boolean(topic));
        topicLinks.forEach(link => {
            if (topic && link.hash === '#' + id) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
        const topicTitle = topic && (topic.dataset.i18nTitleKey ? t(topic.dataset.i18nTitleKey) : topic.dataset.title);
        document.title = topic ? `${topicTitle} - Nimazi` : t('title.guide');
        if (topic && topic.id === 'topic-log' && typeof renderPrayerLogScreen === 'function') renderPrayerLogScreen(topic);
        window.scrollTo(0, topic ? 0 : hubScroll);
        if (!topic) openedFromHub = false;
    }

    hub.addEventListener('click', (e) => {
        if (!layout.classList.contains('has-topic') && e.target.closest('a.guide-link[href^="#"]')) {
            hubScroll = window.scrollY;
            openedFromHub = true;
        }
    });

    // In-page back button. Needed because the installed iOS app has no browser back button.
    document.querySelectorAll('.guide-back').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (openedFromHub && !window.matchMedia('(min-width: 960px)').matches) {
                history.back();
            } else {
                // Arrived directly on a topic link: go to the menu without leaving the page.
                history.pushState(null, '', location.pathname);
                showRoute();
            }
        });
    });

    window.addEventListener('hashchange', showRoute);
    window.addEventListener('popstate', showRoute);
    showRoute();
})();
