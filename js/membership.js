// Loaded by the Capacitor build. StoreKit uses a subscription group, Play one product with six base plans.
const supporterStore = (() => {
    const playId = 'nimazi_supporter';
    const levels = ['Friend', 'Supporter', 'Sustainer'];
    const plans = levels.flatMap(level => ['monthly', 'yearly'].map(period => {
        const id = level.toLowerCase() + '-' + period;
        return {level, period, id, appleId: 'com.nimazi.ios.supporter.' + id};
    }));

    function offers(products, android) {
        return plans.flatMap(plan => {
            const product = products.find(p => android
                ? p.planIdentifier === playId && p.identifier === plan.id && !p.offerId && p.offerToken
                : p.identifier === plan.appleId);
            const period = product?.subscriptionPeriod;
            if (!product?.priceString || period?.numberOfUnits !== 1 ||
                period.unit !== (plan.period === 'monthly' ? 2 : 3)) return [];
            const purchase = android
                ? {productIdentifier: playId, planIdentifier: plan.id, offerToken: product.offerToken}
                : {productIdentifier: plan.appleId};
            return [{...plan, price: product.priceString, purchase: {...purchase, productType: 'subs'}}];
        });
    }

    async function check(plugin, android) {
        const {purchases} = await plugin.getPurchases({productType: 'subs', onlyCurrentEntitlements: true});
        const valid = purchases.filter(p => !p.verificationError && !p.revocationDate && (android
            ? p.productIdentifier === playId && p.productType === 'subs'
            : plans.some(plan => plan.appleId === p.productIdentifier)));
        const active = valid.find(p => android ? p.purchaseState === '1' :
            p.subscriptionState === 'inGracePeriod' || (p.isActive === true && Date.parse(p.expirationDate) > Date.now()));
        // An interrupted or previously pending Play purchase may still need acknowledgement.
        if (android && active?.isAcknowledged === false) {
            await plugin.acknowledgePurchase({purchaseToken: active.purchaseToken});
        }
        return {active, pending: android && !active && valid.some(p => p.purchaseState === '2')};
    }

    return {offers, check, ids: android => android ? [playId] : plans.map(p => p.appleId)};
})();

if (IS_NATIVE_APP) {
    initMembership(document.currentScript.dataset.sales === 'enabled');
}

function initMembership(salesEnabled) {
    const plugin = window.Capacitor.Plugins.NativePurchases;
    const android = window.Capacitor.getPlatform() === 'android';
    const key = 'nimazi_member_style';
    const panel = document.getElementById('memberPanel');
    const get = id => document.getElementById(id);
    function readStyle() {
        try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
    }
    let style = readStyle();
    let busy = false;
    let offers = [];
    let active = false;
    let pending = false;

    let clock;
    function applyStyle() {
        const enabled = style.until > Date.now();
        const palette = enabled && ['Midnight', 'Dusk'].includes(style.palette) ? style.palette : '';
        document.body.dataset.palette = palette;
        document.body.dataset.memberBadge = enabled && style.badge ? 'on' : '';
        document.body.dataset.memberHour = new Date().getHours() < 18 ? 'day' : 'night';
        clearTimeout(clock);
        if (enabled) {
            const next = new Date();
            next.setHours(next.getHours() + 1, 0, 0, 0);
            clock = setTimeout(resume, Math.max(1000, Math.min(style.until, next.getTime()) - Date.now()));
        }
    }

    function saveStyle() {
        try { localStorage.setItem(key, JSON.stringify(style)); } catch {}
        applyStyle();
    }

    function renderPlans() {
        const select = get('memberPlan');
        const lastPlan = select.value;
        select.replaceChildren(...offers.map(({level, period, price, id}) =>
            new Option(level + ' · ' + price + (period === 'monthly' ? ' / month' : ' / year'), id)));
        if (offers.some(plan => plan.id === lastPlan)) select.value = lastPlan;
        get('memberJoin').hidden = active || pending || !offers.length;
    }

    function controls() {
        if (!panel) return;
        panel.querySelectorAll('button,select,input').forEach(control => { control.disabled = busy; });
        get('memberOptions').hidden = !active;
        get('memberManage').hidden = !active;
        get('memberRestore').hidden = active;
        get('memberPalette').value = style.palette || '';
        get('memberIcon').value = style.icon || '';
        get('memberBadge').checked = Boolean(style.badge);
        renderPlans();
    }

    async function refresh(action = 'check') {
        if (!plugin || busy || document.body.classList.contains('kids-mode')) return;
        const status = get('memberStatus');
        busy = true;
        const chosen = offers.find(plan => plan.id === get('memberPlan')?.value);
        if (panel) panel.querySelectorAll('button,select,input').forEach(control => { control.disabled = true; });
        if (status) status.textContent = 'Checking your subscription…';
        try {
            if (action === 'restore') await plugin.restorePurchases();
            if (action === 'manage') await plugin.manageSubscriptions();
            if (action === 'buy') {
                if (!salesEnabled || !chosen || active || pending) return;
                // Recheck after a long-open paywall, before starting another purchase.
                const current = await supporterStore.check(plugin, android);
                if (!current.active && !current.pending) await plugin.purchaseProduct(chosen.purchase);
            }
            const result = await supporterStore.check(plugin, android);
            offers = [];
            active = !!result.active;
            pending = result.pending;
            const day = 86400000;
            style.until = active ? Math.min(Date.now() + day,
                android || result.active.subscriptionState === 'inGracePeriod' ? Infinity : Date.parse(result.active.expirationDate)) : 0;
            const resetIcon = !active && style.icon;
            if (!active) style = {};
            saveStyle();
            if (resetIcon) await syncSeasonalIcon(!!loadSettingsFromStorage().seasonalIcon);
            if (!panel) return;
            if (active) {
                status.textContent = 'Your membership is active. Thank you for supporting Nimazi.';
            } else if (pending || action === 'buy') {
                status.textContent = 'Waiting for store confirmation. Check again before making another purchase.';
            } else if (salesEnabled && panel.open) {
                const {products} = await plugin.getProducts({productIdentifiers: supporterStore.ids(android), productType:'subs'});
                offers = supporterStore.offers(products, android);
                status.textContent = !offers.length ? 'Plans are unavailable in this store right now.'
                    : action === 'restore' ? 'No active subscription found for this store account.' : '';
            } else {
                status.textContent = action === 'restore' ? 'No active subscription found for this store account.'
                    : salesEnabled ? '' : 'Preview only. New subscriptions are not available yet.';
            }
        } catch (error) {
            offers = [];
            const message = String(error?.message || error);
            if (status) {
                status.textContent = 'Could not confirm your membership. Check your store account or try again.';
                if (/cancel/i.test(message)) status.textContent = 'Cancelled. Check again to refresh your plans.';
                if (/pending/i.test(message)) status.textContent = 'Waiting for payment approval. Check again after confirmation.';
            }
        } finally {
            busy = false;
            controls();
        }
    }

    applyStyle();
    if (panel && plugin) {
        if (android) get('memberTerms').href = 'https://play.google.com/about/play-terms/';
        panel.hidden = false;
        panel.ontoggle = () => { if (panel.open) refresh(); };
        get('memberBuy').onclick = () => refresh('buy');
        get('memberManage').onclick = () => refresh('manage');
        get('memberRestore').onclick = () => refresh('restore');
        get('memberRetry').onclick = () => refresh();
        get('memberPalette').onchange = event => {
            if (!active) return;
            style.palette = event.target.value;
            saveStyle();
        };
        get('memberBadge').onchange = event => {
            if (!active) return;
            style.badge = event.target.checked;
            saveStyle();
        };
        get('memberIcon').onchange = async event => {
            if (!active) return;
            const before = style.icon;
            style.icon = event.target.value;
            saveStyle();
            try { await syncSeasonalIcon(!!loadSettingsFromStorage().seasonalIcon); }
            catch {
                style.icon = before;
                saveStyle();
                get('memberIcon').value = before || '';
                get('memberStatus').textContent = t('settings.iconError');
            }
        };
        controls();
    }
    function resume() {
        if (document.hidden || busy) return;
        style = readStyle();
        applyStyle();
        if (panel?.open || style.until || (salesEnabled && document.body.classList.contains('homePage'))) refresh();
    }
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    if (plugin?.addListener) plugin.addListener('transactionUpdated', () => refresh());
}
