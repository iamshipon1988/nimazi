import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const store = vm.runInNewContext(source('js/membership.js') + '\nsupporterStore', {IS_NATIVE_APP:false});
const iosPlans = JSON.parse(source('store/supporter/Nimazi.storekit')).subscriptionGroups[0].subscriptions;
const iosId = iosPlans[0].productID;
const playId = 'nimazi_supporter';

function fakeStore(purchases) {
    return {
        async getPurchases(opts) {
            assert.equal(opts.productType, 'subs');
            assert.equal(opts.onlyCurrentEntitlements, true);
            return {purchases};
        },
        async acknowledgePurchase(opts) { this.acknowledged = opts.purchaseToken; }
    };
}

test('StoreKit catalog covers every plan and uses store prices', () => {
    assert.deepEqual(Array.from(store.ids(false)), iosPlans.map(p => p.productID));
    const products = iosPlans.map(p => ({
        identifier:p.productID, priceString:'€' + p.displayPrice,
        subscriptionPeriod:{numberOfUnits:1, unit:p.recurringSubscriptionPeriod === 'P1Y' ? 3 : 2}
    }));
    const offers = store.offers(products,false);
    assert.equal(offers.length,6);
    assert.equal(offers[0].price,'€1.99');
    assert.equal(offers[5].period,'yearly');
    assert.equal(offers[5].purchase.productIdentifier,iosPlans[5].productID);
});

test('Play filters other offers, price mismatches and missing offer tokens', () => {
    const plan = {identifier:'friend-monthly',planIdentifier:playId,offerToken:'a',priceString:'£1.99',
        subscriptionPeriod:{numberOfUnits:1,unit:2}};
    for (const changes of [{planIdentifier:'unrelated'}, {offerId:'trial'}, {offerToken:''},
        {priceString:''}, {subscriptionPeriod:{numberOfUnits:1,unit:3}}]) {
        assert.equal(store.offers([{...plan,...changes}],true).length,0);
    }
    const [offer] = store.offers([plan],true);
    assert.equal(offer.purchase.offerToken,'a');
    assert.equal(offer.purchase.productIdentifier,playId);
    assert.equal(offer.purchase.planIdentifier,'friend-monthly');
});

test('iOS rejects expired, revoked, unverified and unrelated purchases and honors paid-through cancellation',async()=>{
    const paid = {productIdentifier:iosId, isActive:true, expirationDate:'2099-01-01T00:00:00Z',willCancel:true};
    for (const changes of [{productIdentifier:'other'}, {expirationDate:'2020-01-01'}, {isActive:false},
        {revocationDate:'2026-12-01'}, {verificationError:'invalid'}]) {
        assert.equal((await store.check(fakeStore([{...paid,...changes}]),false)).active,undefined);
    }
    assert.equal((await store.check(fakeStore([paid]),false)).active,paid);
});

test('Play withholds pending benefits and acknowledges completed purchases after recovery',async()=>{
    const purchase = {productIdentifier:playId,productType:'subs',purchaseState:'2',purchaseToken:'t',isAcknowledged:false};
    const plugin = fakeStore([purchase]);
    const pending = await store.check(plugin,true);
    assert.equal(pending.pending,true);
    assert.equal(pending.active,undefined);
    assert.equal(plugin.acknowledged,undefined);
    purchase.purchaseState = '1';
    assert.equal((await store.check(plugin,true)).active,purchase);
    assert.equal(plugin.acknowledged,'t');
    assert.equal((await store.check(fakeStore([]),true)).active,undefined);
});

test('store failures do not count as an empty purchase history',async()=>{
    await assert.rejects(store.check({getPurchases:async()=>{throw Error('offline');}},false),/offline/);
});
