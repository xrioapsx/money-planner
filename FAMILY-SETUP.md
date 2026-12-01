# KinStash — family setup guide

The app is hosted free on **GitHub Pages** and the family's data is stored free in **Firebase** (Google's cloud).

- App link (after publishing): **https://xrioapsx.github.io/money-planner/**
- Cost: Rp 0. Firebase's free "Spark" plan needs no credit card; a family uses a tiny fraction of its limits.

---

## Part 1 — Create the Firebase project (once, ~10 minutes, done by you)

Use your Google account at **https://console.firebase.google.com**.

1. **Create the project**
   - Click **Create a project** (or **Add project**). Name it `money-planner`.
   - Google Analytics: you can turn it **off**. Click **Create project**.

2. **Turn on email sign-in**
   - Left menu → **Build → Authentication** → **Get started**.
   - **Sign-in method** tab → **Email/Password** → switch **Enable** on (leave "Email link" off) → **Save**.

3. **Create the database**
   - Left menu → **Build → Firestore Database** → **Create database**.
   - Location: **asia-southeast2 (Jakarta)** — this cannot be changed later.
   - Choose **Start in production mode** → **Create**.

4. **Protect the database (security rules)**
   - In Firestore Database, open the **Rules** tab.
   - Delete everything there, paste the full contents of [`firestore.rules`](firestore.rules) from this project, click **Publish**.
   - These rules mean only signed-in members of your family book can read or change its data.

5. **Register the web app and copy its config**
   - Click the ⚙️ gear (top left) → **Project settings** → **General** tab.
   - Under **Your apps**, click the **`</>`** (Web) icon. Nickname: `Money Planner`. Leave "Firebase Hosting" **unticked**. Click **Register app**.
   - You'll see a block like:
     ```js
     const firebaseConfig = {
       apiKey: "AIza...",
       authDomain: "money-planner-xxxx.firebaseapp.com",
       projectId: "money-planner-xxxx",
       storageBucket: "...",
       messagingSenderId: "...",
       appId: "1:...:web:..."
     };
     ```
   - **Copy that block and send it to Claude** (these values are not secret — they are visible to anyone using the app; the rules from step 4 are what protect your data).

6. **Allow the app's address to sign in**
   - **Authentication → Settings → Authorized domains → Add domain** → `xrioapsx.github.io` → **Add**.

---

## Part 2 — Publish (done by Claude)

Claude puts the config into `src/lib/firebaseConfig.ts`, creates the GitHub repository `money-planner`, and turns on GitHub Pages. Every later change is published automatically.

---

## Part 3 — Install on each iPhone

1. Open **https://xrioapsx.github.io/money-planner/** in **Safari** (not Chrome).
2. Tap **Share** (square with arrow) → **Add to Home Screen** → **Add**.
3. From now on, **always open it from the Home Screen icon**.
4. Tap **Create account** and sign up with your email and a password.
5. The first person taps **Create family book** (data already on that phone can be uploaded).
   Everyone else taps **Join** and types the **family code** — find it in the app under **⚙️ Settings → Family**, where **Invite family member** sends it by WhatsApp.

Forgot a password? Tap **Forgot password?** on the sign-in screen to get a reset email.

## How safe is the data?

- Every change is saved to Firebase (Google's cloud) and shows up on all family phones.
- A lost or new phone loses nothing: install the app again and sign in.
- The app also works without internet and syncs when the connection is back.
- Extra safety: **Settings → Export backup** now and then, and keep the file in iCloud Drive or Google Drive.
