// Guide page: a menu of topics (the hub) plus one screen per topic.
// Topics are addressed by hash, e.g. guide.html#wudu, so the browser's
// back button / swipe-back works, and each topic has a shareable link.

(function () {
    const hub = document.getElementById('guideHub');
    const topics = document.querySelectorAll('.guide-topic');
    let hubScroll = 0;        // restore the menu position when coming back
    let openedFromHub = false; // decides whether "back" can use history.back()

    function showRoute() {
        const id = decodeURIComponent(location.hash.slice(1));
        const topic = id ? document.getElementById('topic-' + id) : null;

        topics.forEach(t => { t.hidden = t !== topic; });
        hub.hidden = Boolean(topic);
        const topicTitle = topic && (topic.dataset.i18nTitleKey ? t(topic.dataset.i18nTitleKey) : topic.dataset.title);
        document.title = topic ? `${topicTitle} - Nimazi` : t('title.guide');
        if (topic && topic.id === 'topic-log' && typeof renderPrayerLogScreen === 'function') renderPrayerLogScreen(topic);
        window.scrollTo(0, topic ? 0 : hubScroll);
        if (!topic) openedFromHub = false;
    }

    hub.addEventListener('click', (e) => {
        if (e.target.closest('a.guide-link[href^="#"]')) {
            hubScroll = window.scrollY;
            openedFromHub = true;
        }
    });

    // In-page back button. Needed because the installed iOS app has no browser back button.
    document.querySelectorAll('.guide-back').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (openedFromHub) {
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
