# Migrate to SHA-1 and move large media to Releases

**Manual confirmation only.** Keep the original checkout, media and remote intact for rollback. Do not force-push. SHA-1 improves compatibility with older Git clients and IDEs. Removing large blobs from every published branch and tag reduces clone size.

The current pack is 42.10 MiB (about 45 MB). The two demo files total 24.7 MB. The three template clips add 17.5 MB. Move all five to approach **1-2 MB**. Keeping the template clips preserves the offline sample but leaves a much larger clone. Measure the result below.

## 1. Back up the published history

Start at the checkout root. Use fresh sibling paths. Commands work in PowerShell and sh unless marked otherwise. Stop on any error. Local-only commits and uncommitted edits are outside the remote mirror. Account for them before cutover.

```sh
git status --short
git rev-parse --show-object-format
git count-objects -vH
cd ..
git clone --mirror https://github.com/zuiho-kai/open-code2video.git source256.git
git -C source256.git rev-parse --show-object-format
git -C source256.git symbolic-ref HEAD
git -C source256.git for-each-ref --format='%(refname)' refs/heads refs/tags
```

Confirm `sha256` and the default branch (`master` here). Retain the full mirror. Back up GitHub settings and existing release assets separately.

## 2. Convert branches and tags in a separate bare repository

**Confirm the history rewrite.** Commit IDs change. The commands strip signatures made invalid by conversion. Re-sign release tags as needed. Use recent Git with `--signed-commits` support. Run only one export block.

```sh
git init --bare --object-format=sha1 --initial-branch=master slim.git
```

**Windows PowerShell** uses native redirection in `cmd.exe` to preserve binary data on older PowerShell versions.

```powershell
cmd.exe /d /c 'git -C source256.git fast-export --branches --tags --signed-tags=strip --signed-commits=strip > history.fi'
if ($LASTEXITCODE -ne 0) { throw 'Export failed' }
cmd.exe /d /c 'git -C slim.git fast-import < history.fi'
if ($LASTEXITCODE -ne 0) { throw 'Import failed' }
```

**POSIX sh**

```sh
git -C source256.git fast-export --branches --tags --signed-tags=strip --signed-commits=strip > history.fi &&
git -C slim.git fast-import < history.fi
```

Check the format is `sha1` and compare the branch and tag names with step 1. Keep the full binary export private.

```sh
git -C slim.git rev-parse --show-object-format
git -C slim.git fsck --full
git -C slim.git for-each-ref --format='%(refname)' refs/heads refs/tags
```

## 3. Filter the converted copy and measure a fresh clone

**Confirm that `slim.git` is the new disposable bare repository.** The local filter rewrites all its refs. Omit the last three `--path` arguments to keep the template clips. Include former paths too if assets were renamed.

```sh
python -m pip install git-filter-repo
git -C slim.git filter-repo --force --invert-paths --path docs/demo/bun-escape.mp4 --path docs/demo/bun-escape.webp --path templates/remotion-starter/public/clips/orbit.mp4 --path templates/remotion-starter/public/clips/shot_01.mp4 --path templates/remotion-starter/public/clips/shot_02.mp4
git -C slim.git fsck --full
git -C slim.git for-each-ref --format='%(refname)' refs/heads refs/tags
git clone --no-local slim.git verify-slim
git -C verify-slim count-objects -vH
```

Review any missing refs before proceeding. Inspect `size-pack` and the checked-out files. The original working tree still holds all media.

## 4. Publish to a new SHA-1 destination and attach media

**Manual confirmation required.** Create an empty SHA-1 GitHub repository. Replace `OWNER/NEW-REPO` everywhere. Verify the target, ref list and dry runs. A normal push cannot change an existing repository's object format.

```sh
git -C slim.git remote add publish https://github.com/OWNER/NEW-REPO.git
git -C slim.git remote -v
git -C slim.git push --dry-run publish --all
git -C slim.git push --dry-run publish --tags
```

**Only after approval**, publish from the bare repository so all local branches and tags are included. From the original checkout (assumed to be named `open-code2video`), use authenticated GitHub CLI to create a release with a fresh tag. Skip the last command if the clips stayed in Git.

```sh
git -C slim.git push publish --all
git -C slim.git push publish --tags
cd open-code2video
gh release create media-v1 docs/demo/bun-escape.mp4 docs/demo/bun-escape.webp --repo OWNER/NEW-REPO --target master --title "Demo media" --notes "Dough Escape preview and film"
gh release upload media-v1 templates/remotion-starter/public/clips/orbit.mp4 templates/remotion-starter/public/clips/shot_01.mp4 templates/remotion-starter/public/clips/shot_02.mp4 --repo OWNER/NEW-REPO
```

## 5. Verify before cutover

In a fresh clone of the destination, update both READMEs through a reviewed change. Replace every demo link with `https://github.com/OWNER/NEW-REPO/releases/download/media-v1/bun-escape.mp4` or the corresponding `bun-escape.webp` URL. Check that the preview displays and the MP4 plays. Update install links and remove obsolete SHA-256 warnings.

If the clips moved, ignore the three local paths and document this restore command before the sample's preview and render steps. Run it at the fresh clone's root.

```sh
gh release download media-v1 --repo OWNER/NEW-REPO --pattern orbit.mp4 --pattern shot_01.mp4 --pattern shot_02.mp4 --dir templates/remotion-starter/public/clips
```

Verify the sample render, default branch, Actions and a fresh clone's size before directing users to the new repository. Collaborators should re-clone after the switch.

