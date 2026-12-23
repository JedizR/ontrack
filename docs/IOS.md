# The iPhone app

The same pages as the website, inside a real iPhone app, plus what only an app can do: a widget, one lunch nudge a day, real haptics. A free Apple ID is enough to put it on your own iPhone.

## Put it on your iPhone, the first time

On the Mac, in this folder:

1. `nvm install 24`, once. Capacitor needs it; the build script switches to it by itself.
2. `nvm use`, then `supabase login`, once. The build asks Supabase for the app's public settings.
3. `pnpm ios:build`. It makes the pages and the icon and copies them into the app.
4. `pnpm ios:open`. Xcode opens.

In Xcode:

5. Xcode menu, Settings, Accounts, the plus button, Apple ID. Sign in with your own.
6. In the left column click the blue **App** at the top, then the tab **Signing & Capabilities**.
7. Under Targets pick **App**, tick "Automatically manage signing" and choose your name (Personal Team) as the Team. Then pick **Widget** and choose the same team. Both need it.
8. If Xcode says the name `app.ontrack.ios` is taken: click the project **App** (above Targets), Build Settings, search for `APP_ID`, and change it to something of your own, such as `app.ontrack.yourname`. The widget follows by itself.

With the iPhone:

9. Connect it with a cable, unlock it and tap **Trust**.
10. On the iPhone: Settings, Privacy & Security, **Developer Mode**, on. It restarts. (The row appears once the iPhone has been connected to Xcode.)
11. In Xcode choose your iPhone at the top of the window and press **Run** (the triangle). The first time takes a few minutes.
12. If the iPhone says "Untrusted Developer": Settings, General, VPN & Device Management, your Apple ID, **Trust**. Then open Ontrack.

Sign in with the code sent to your email. The app shares its data with the website through your account.

**The widget:** hold the Home Screen, Edit, Add Widget, Ontrack. **The lunch nudge:** Profile, Reminders, Lunch nudge.

## Every 7 days, and to update it

A free account's build stops opening after 7 days. Connect the iPhone and press Run again: your data stays. For new pages, run `pnpm ios:build` first, then Run. The website updates by itself, the app does not.

## What the app adds

| | |
| --- | --- |
| Widget | Small, medium and lock screen: the meter, kcal of the target, the week. A tap opens the camera. It starts empty at midnight |
| Lunch nudge | "Lunch soon", 20 minutes before your usual first meal of midday, after 3 days of meals. Off until you turn it on |
| Haptics | A light tap for a choice, a success when the day reaches its target |

## Without an iPhone, or without an account

- In the simulator: choose "iPhone 17" instead of your iPhone and press Run. No team is needed.
- `IOS_MOCK=1 pnpm ios:build` makes pages with no account behind them. Run `pnpm ios:build` again before you put it on your iPhone.

## How it is made

- `scripts/ios-build.sh` builds the pages (`dist-ios`, no service worker) and copies them to `ios/App/App/public`, which git ignores.
- `src/data/native.ts` is the one place the pages meet the app; `ios/App/App/Ontrack.swift` answers it.
- `ios/App/Widget/Widget.swift` is the widget. The app hands it the day through an App Group.
- Calls to `/api/` go to the live site, so what the AI answers comes from what is deployed.

## Known limits

- No Google sign in in the app, only the email code. Google refuses its sign in page inside an app.
- Pro is bought on the website. The app shows it after its next look at the plan.
- No push from a server: that needs the paid program. The lunch nudge is made on the phone, so it needs none.

## TestFlight and the App Store

- The Apple Developer Program, 99 US dollars a year. Builds then last, and friends can test through TestFlight.
- A page in App Store Connect: screenshots, the privacy answers, a support address, an account the reviewer can sign in with.
- Apple's rules for selling Pro inside the app (in-app purchase) checked before the first review, or Pro left out of it.
- Then in Xcode: Product, Archive, Distribute App.
