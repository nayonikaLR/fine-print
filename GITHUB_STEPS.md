# Put Fine Print on GitHub (free, about 10 minutes)

Fine Print is plain HTML, CSS and JavaScript, so GitHub Pages can host it with no build step.

## A. Create the repository and upload the files
1. Sign in at github.com (or create a free account).
2. Click the **+** at the top right, then **New repository**.
3. Name it `fine-print`. Choose **Public** (free GitHub Pages needs public unless you pay). Tick **Add a README file**. Click **Create repository**.
4. On the repo page click **Add file > Upload files**.
5. Unzip fine-print-site.zip on your computer, select everything inside the folder (index.html, styles.css, app.js, README.md, GITHUB_STEPS.md, LOVABLE_PROMPT.md) and drag it into the browser. Index.html must sit at the top level, not inside a subfolder.
6. Scroll down, click **Commit changes**.

## B. Turn the site on
1. In the repo click **Settings > Pages** (left sidebar).
2. Under **Build and deployment**, set Source to **Deploy from a branch**.
3. Branch: **main**, folder: **/ (root)**. Click **Save**.
4. Wait 1 to 2 minutes and refresh. Your link appears at the top: `https://YOUR-USERNAME.github.io/fine-print/`.
5. Whenever you change a file on GitHub, the site updates itself in about a minute.

Alternatives: Netlify (app.netlify.com/drop, drag the folder in) or Vercel both host this for free too.

## C. Connect GitHub to Claude so Claude can edit the site for you
**Option 1: Claude Code on the web (best for changing the site)**
1. Go to claude.ai/code and sign in.
2. Follow the prompt to **install the Claude GitHub App** and connect your GitHub account.
3. On the GitHub screen choose **Only select repositories**, pick `fine-print`, and approve. (Private repos only work if you grant them here.)
4. Back in Claude Code, select the `fine-print` repo and type a request, e.g. "Make the lease decoder also catch pet rent" or "Change the accent color to green."
5. Claude works in a cloud copy, then pushes a branch or opens a pull request. On GitHub, open the pull request and click **Merge pull request**. GitHub Pages then updates the live site.

**Option 2: Claude chat connector (for reading your files in a conversation)**
1. In Claude go to **Customize > Connectors > GitHub Integration > Connect**.
2. Authorize GitHub and select the `fine-print` repo.
3. In a chat click **+ > Add from GitHub** and choose the repo or files. Claude can then read and suggest edits, which you paste into GitHub.

**Option 3: Claude Code in a terminal (if you ever want it)**
1. Install GitHub's CLI and run `gh auth login`.
2. Open Claude Code in your project folder and run `/login`, then `/web-setup` to link GitHub.

If your school or club GitHub organization blocks it, go to github.com/settings/applications and authorize Claude for that organization, or ask the org owner.

## D. Good habits
- Ask Claude for one change at a time, then open the live link and test it.
- Keep a copy of the last working version (GitHub keeps every commit, so you can always go back).
- Before showing anyone: test with your own real files (see README).
