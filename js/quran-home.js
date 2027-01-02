// ============================================================
//  quran-home.js — "Continue reading" on the Prayer screen: the next two
//  ayahs after your place, with Mark as read. The × hides it; the
//  Quran tab can show it again. Not on computers. Shared code: quran-core.js.
// ============================================================

(function () {
    const card = document.getElementById('homeQuran');
    if (!card || IS_COMPUTER) return;   // computers give the space to the prayer times

    function renderHomeQuran() {
        card.hidden = !qState.home;
        if (qState.home) renderContinueCard(card, { linkBase: 'quran.html', onHome: true });
    }

    quranOnChange = renderHomeQuran;
    renderHomeQuran();
})();
