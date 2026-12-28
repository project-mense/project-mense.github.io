# MENSE.

*Making menstrual health matter.* A free, independent educational website, started as a CAS project by Anushree Joshi and Sahana Suresh.

It is plain HTML, CSS and JavaScript. Open `index.html` in a browser to see it.

## Before you publish

1. **Add your introductions and photos.** Once the editor is set up (below), open **Contributors** there. Before that, you can open `about/contributors.html` on your computer, fill in the boxes, select **Save to the site**, and move the downloaded `team.js` into `js/data/`.
2. **Add a contact address.** `about/contact.html` says one is coming. Use a shared project address, not a personal one.
3. **Ask a clinician to review the health pages.** Each page has a "Medical reviewer" box in the editor. Leave it empty until a qualified person has really read that page and agreed to be named.
4. **Read every page yourselves.** AI tools helped to research and write the first version. The Editorial Standards page says so.

## Put it online and give people editing access

This is free. One person, the owner, does it once. It takes a GitHub account. The people you invite do not need one.

**Good to know first:** on GitHub's free plan the project must be public. Anyone can see the site's files and the history of changes, including pages marked as hidden. Never write anything private in the editor.

### 1. Put the files on GitHub

1. Create an account at github.com and install GitHub Desktop from desktop.github.com.
2. In GitHub Desktop, choose File, then Add Local Repository, and pick this folder. Select "create a repository" when it offers.
3. Select Publish repository. Under Organization, choose `project-mense`. Name it exactly `project-mense.github.io`, so the site gets the short address. **Turn off "Keep this code private".**

(GitHub Desktop also sends the hidden files that the website needs. Dragging the folder into the browser would miss them.)

### 2. Turn on the website

1. On github.com, open the repository. Go to Settings, then Pages. Under Source, choose **GitHub Actions**.
2. Open the Actions tab, select "Publish the site", then "Run workflow".
3. After a minute or two the address appears in Settings, Pages.

### 3. Invite the editors by email

1. Go to app.pagescms.org and sign in with GitHub. When it asks which repositories it may use, choose **only this one**.
2. Open the project, then Collaborators, then **Invite collaborator**. Type the email addresses and send.
3. Each person gets a link by email. They must sign in with the same address you invited.
4. Send them [EDITING.md](EDITING.md).

To take access away, remove the person on the same Collaborators page.

Invited people can change every page, add pages and upload photos. They cannot delete the original pages, change the design or invite others. Their saves go live without anyone approving them first, so invite people you trust. Every version is kept on GitHub, so any change can be undone.

### 4. If the address ever changes

The site is set up for https://project-mense.github.io. If you move it, open `index.html`, find `og:image` and change the address in front of the picture. The other pages follow at the next build. The "page not found" page expects the site to sit at the top of its address, not in a subfolder.

## Change something by hand

The words live in the `content` folder, and a small tool turns them into pages. **Change words in the editor or in `content`, not in the HTML files,** or the next build will put the old words back.

To see changes on your own computer, with Node.js 20 or later:

    node tools/build.mjs

Before you work on your computer, select Fetch and then Pull in GitHub Desktop, so that you have what the editors changed.

| To change | Edit |
|---|---|
| Any words, sources, quiz questions, laws, people | `content`, or the online editor |
| Colors, fonts, spacing | the variables at the top of `css/style.css` |
| The menu and footer | `index.html` |
| The order and design of the home and section pages | that page's HTML file |
| What the editor's forms look like | `.pages.yml` |

## Where things are

| Folder | What it holds |
|---|---|
| `content` | All the words, as the editor saves them |
| `explore`, `learn`, `health`, `bigger-picture`, `stories`, `about` | The finished pages, one folder per section |
| `css`, `js` | Design, and one file for each interactive tool |
| `js/data` | Country figures and map shapes. The quiz, laws, team and search files there are made by the tool |
| `assets` | Logo, fonts, illustrations. Uploaded photos go in `assets/uploads` |
| `tools` | The page builder and the diagram library |
| `.github` | Tells GitHub to rebuild the site after every save |

## About the map

- Country figures come from the UNICEF and WHO Joint Monitoring Programme and the World Bank. They were downloaded in December 2026 and do not update themselves.
- Borders come from Natural Earth (public domain). They do not express an opinion on any disputed boundary.
- Only 61 of 218 countries and territories have a direct menstrual health figure. The rest say so, on purpose. Please do not fill gaps with estimates.
- Law and policy notes exist for 21 countries. Add one only with a source.

## House rules

- Write the name as **MENSE.**, in capitals, with the period.
- Every statistic needs a source. If you cannot find one, leave the statistic out.
- Not everyone who menstruates is a woman, and not every woman menstruates.
- Twenty-eight days is an example, never the rule.
- Explain. Do not diagnose.

## Licenses

DM Serif Display, DM Sans and Space Grotesk are used under the SIL Open Font License. The license files are in `assets/fonts/licenses`.
