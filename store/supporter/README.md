# Nimazi Supporter

The native membership lives in Settings. Web contributions stay separate and never create a store entitlement. All membership levels have the same benefits. Daily prayer, alerts, reading and learning stay free. The defaults below are proposed US prices for testing. Production prices and currency come from the store.

| Level | Monthly | Annual | Google Play base plan IDs |
| --- | ---: | ---: | --- |
| Friend | $1.99 | $19.99 | `friend-monthly`, `friend-yearly` |
| Supporter | $4.99 | $49.99 | `supporter-monthly`, `supporter-yearly` |
| Sustainer | $9.99 | $99.99 | `sustainer-monthly`, `sustainer-yearly` |

## Catalog

- Apple app `com.nimazi.ios` uses a single auto-renewing subscription group named Nimazi Supporter. All six products are at the same service level. Prefix each base plan ID above with `com.nimazi.ios.supporter.` to get the Apple product ID. The local StoreKit file contains all six identifiers.
- Android app `com.nimazi.app` uses a single subscription `nimazi_supporter` with six auto-renewing base plans. Use one month or one year to match each suffix. Use standard plans without introductory offers or installment commitments.
- Store accounts own purchases. Restore with the original Apple or Google account. There is no transfer between platforms or mapping from a Buy Me a Coffee contribution.
- Membership grants ongoing access to the day and night palettes on Green, matching icons, and a badge in Settings. Review the value offered against [Apple subscription requirements](https://developer.apple.com/app-store/review/guidelines/#subscriptions) and [Google Play subscription policy](https://support.google.com/googleplay/android-developer/answer/9900533) before submitting. Static cosmetics alone may be better suited to a one-time purchase.

## Testing and release

1. Run `node --test tests/*.test.mjs`. A normal `npm run sync` builds a preview with purchase initiation disabled. It still supports restoration of existing entitlements.
2. To exercise the purchase flow in a test environment, run `NIMAZI_MEMBERSHIPS=store npm run sync`. This enables real store calls. The flag does not select a sandbox.
3. For local iOS testing, add `Nimazi.storekit` to the Xcode project without target membership and select it in Edit Scheme → Run → Options → StoreKit Configuration. Test on a simulator. Remove the local configuration before testing the real catalog through Apple's sandbox.
4. For Google Play testing, configure the subscription in Play Console, use an internal test build and a license tester with a test payment method.
5. Check localized price and interval, cancellation, pending approval, renewal, refund, expiry, automatic Ramadan icon override, and restoration after reinstall. Confirm only one subscription can be active, and that the subscription management screen opens. Verify links to privacy and terms. Test Kids mode and both theme layouts.
6. Before release, review subscription disclosures, agreements, store privacy forms, and localized metadata. Confirm both catalogs and test accounts work before enabling purchases in a release build. Run `npm run sync` without the flag to return to preview mode.

The app checks current store purchases on device. No receipt or purchase token is sent to a Nimazi server. A local cache of appearance settings expires within 24 hours or earlier on a known subscription expiry. Keep server-backed benefits outside this client-only entitlement check.
