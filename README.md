# Files

Open a folder's files, see what your agents changed, and edit: a text file edited plain, any other file
shown (an image, a PDF, a sound, a video), and which agents changed which files lately, and where in a file, shown
with their avatars. Its agents keep editing with their own tools; it shows what they did, and `files_open` shows you a
file. Any agent of the group may use it.

An app of [Lighthouse](https://github.com/ai-lighthouse-project/lighthouse) (`app.toml`: what it is, its tools, what it may do). Its
backend is the Python package `galaxia_files` (`python -m galaxia_files.backend`), its panel `panel/`.

The header's first chip names the machine Files shows. On a Lighthouse whose app protocol has `instances.machines` and
`instances.move` (1.23), it opens a menu of the others: picking one shows that machine's home folder, with nothing
copied. A file with unsaved edits keeps Files where it is until you save it. On an older Lighthouse the chip is not shown
(`panel/machine.js`).

## Install

From Lighthouse's Apps page, or:

```sh
lighthouse apps install https://github.com/ai-lighthouse-project/lighthouse-files
```

Lighthouse shows what the app may do and asks before it installs it.

## Develop

A venv with Lighthouse and this app installed (Python 3.11 or newer), and the browser tests' Node packages (Node 22,
pnpm through corepack):

```sh
python3 -m venv .venv && . .venv/bin/activate
pip install "galaxia @ git+https://github.com/ai-lighthouse-project/lighthouse"   # or: pip install -e ../Lighthouse
pip install -e .                                # lighthouse-fileedit with it, at the tag pyproject.toml pins
corepack pnpm install --frozen-lockfile
corepack pnpm exec playwright install chromium firefox webkit
```

Lighthouse installed with `-e` from a checkout builds its platform's page when the platform first starts; build it once
before the browser tests: `node build.mjs` in the Lighthouse checkout. Its file editing is
[lighthouse-fileedit](https://github.com/ai-lighthouse-project/lighthouse-fileedit)'s, a library at a tag (pyproject.toml), fetched from
its private repository with your git access to GitHub; to change the two together, install a clone of it over the tag:
`pip install -e ../galaxia-fileedit`. To try the app in a platform of your own, add the folder holding this one to
`GALAXIA_APPS_PATH` and restart the platform.

## Test

With the venv active (Lighthouse's `galaxia/testing/README.md` says how each works):

```sh
python -m unittest discover -s tests                                           # its Python tests
python -m galaxia_app.conformance --app . -- python -m galaxia_files.backend   # its backend against the protocol
python -m galaxia.testing.lint_panels --served \
  "/api/fileedit/=$(python -c 'import galaxia_fileedit; print(galaxia_fileedit.PANEL)')"   # its panel, linted
corepack pnpm e2e                                                              # its browser tests: Chromium, Firefox, WebKit
```

`corepack pnpm e2e --project=firefox` runs one engine; `GALAXIA_E2E_PORT` sets the test platform's port.

## CI

`.github/workflows/tests.yml` runs all of these on each pull request and push to `main` (and by hand, against a
Lighthouse branch if given). Lighthouse's repository is private, so CI checks it out with a deploy key:

1. `ssh-keygen -t ed25519 -N "" -C galaxia-files-ci -f galaxia_deploy_key`
2. In ai-lighthouse-project/lighthouse, Settings > Deploy keys: add `galaxia_deploy_key.pub`, read-only.
3. Here, Settings > Secrets and variables > Actions: a secret `GALAXIA_DEPLOY_KEY` holding `galaxia_deploy_key` (the
   private key). Then delete both files.

lighthouse-fileedit's repository is private too, so pip fetches it with a deploy key of its own (git's `url.insteadOf`
turns its URL into SSH for the run):

4. The same three steps for ai-lighthouse-project/lighthouse-fileedit: a key (`-C galaxia-files-ci-fileedit -f
   galaxia_fileedit_deploy_key`), its `.pub` a read-only deploy key there, its private key here as the secret
   `GALAXIA_FILEEDIT_DEPLOY_KEY`.

With either secret missing, a run says so in a notice and runs no tests.
