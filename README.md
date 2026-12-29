# shia_family without a server

This is the version of the quiz that runs completely in the browser. It needs no database and no server, so GitHub Pages can host it for free.

## Put it online

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the branch `gh-pages` and the folder `/ (root)`, then **Save**.
4. After a minute or two the site is at `https://<account>.github.io/<repository>/`.

The files also work on any other static host, in any folder. The site must use HTTPS.

## Play

1. On the host's computer, open the site and choose **Are you a host?**
2. Create a session, add questions and open the room.
3. Players scan the QR code or type the room code. **Open the display** shows the big screen.

Keep the host's page open during the game, because it runs the game. If it is reloaded, the game pauses, and players reconnect when the host opens it again.

## Where the data is

- `assets/data/questions.csv` is the question database. It fills the library on every computer that opens the host page. The columns are the same as in the app's own CSV export.
- Everything the host adds or changes (questions, images, sessions, results) stays in that one browser. Clearing the browser's data deletes it.
- **Everyone can read `questions.csv`, including the answers.** For questions that players must not see before the game, use **Library → Import** instead. Imported questions stay in the host's browser.

To change the questions for everyone:

1. Export the library as CSV in the app, or edit the file in a spreadsheet and save it as "CSV UTF-8".
2. Replace `web/src/assets/data/questions.csv` in the source project and publish again. For a quick change, replace `assets/data/questions.csv` in this branch.

New and corrected rows then reach every host's library. Rows that you removed disappear, unless the host edited them.

## Limits

- There are no accounts or passwords. Anyone who opens the site can host their own games, but nobody can see or control the games of another browser.
- Phones find the host through the free public service of [PeerJS](https://peerjs.com), then talk to the host's browser directly. The service sees the room code and network addresses, not the questions or answers. It has no guarantee of being available.
- To connect directly, browsers ask a public STUN server of Google or Cloudflare for their own network address.
- Some company, school or mobile networks block direct connections. If phones cannot join, put them on the same Wi-Fi as the host.
- The game works in current versions of Chrome, Edge, Firefox and Safari. Two settings limit it, most often in Firefox:
  - An extension or setting that turns off WebRTC. Phones cannot join, and the app says why. Allow WebRTC for this site.
  - Blocked cookies and site data. The game works, but everything is lost when the page closes, and the app warns about it.
