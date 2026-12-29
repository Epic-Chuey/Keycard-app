# The Last Footman

Everything for the game is in this folder, including its own Firebase setup. It shares no database, server or sign-in with the CubeWork dashboard.

| File | What it is |
|---|---|
| `The Last Footman.html` | The game. Edit this one |
| `admin.html` | Account management page, served at `/admin.html` |
| `server/` | Account and cloud-save server (`footman.js`) |
| `firebase.json`, `firestore.rules` | The game's Firebase settings |
| `copy-to-public.js` | Copies the game into `public/` before each deploy |

## First-time setup

1. In the [Firebase console](https://console.firebase.google.com), create a new project just for the game.
2. Upgrade it to the Blaze (pay as you go) plan. The server needs it.
3. Under Build > Firestore Database, create the database (production mode).
4. In PowerShell, from this folder:

```powershell
npm install --prefix server
```
```powershell
firebase use --add
```
```powershell
firebase deploy
```

`firebase use --add` asks which project: pick the new one. The deploy prints the game's web address.

## Later updates

```powershell
firebase deploy
```

Run it from this folder, so it only touches the game's project.

## How accounts work

- Optional. Without an account the game saves in the browser, as before.
- Name (3 to 20 letters or numbers) and PIN (6 to 12 digits). Five wrong PINs locks the name for 15 minutes.
- Saves upload every 30 seconds when something changed, and when you leave the page. They load when you open or return to the game.
- If two devices both have new progress, the game asks which to keep. The other copy stays in that browser (`lastfootman.replaced`).
- **Forgotten PIN:** in the Firebase console open `footmanPlayers/<name in lower case>`, add a field `tempPin` with a new 6-digit number, and sign in with it. It becomes the new PIN.
- Sync works only from the game's web address, not from the HTML file opened on your PC.
- The old address on `keycard-helpdesk.web.app` hides the account card, because no account server exists there.

## Managing accounts (admin)

An admin account sees **Manage accounts** in its account card in the game. It opens `/admin.html`, which lists every account with its heroes, and can give a new PIN, unlock, block or delete. Anyone else who types that address gets only a sign-in box, and the server refuses every admin action from a non-admin.

To make an account an admin, in the Firebase console open `footmanPlayers/<name in lower case>` and add a field `admin` of type boolean set to `true`. Give an admin account a long PIN (10 to 12 digits), because it controls every other account.

## Moving your current heroes

The new address starts empty. On the old one, open Menu > Save and backup and copy each hero's code. On the new one, choose Add hero from code, then create your account.
