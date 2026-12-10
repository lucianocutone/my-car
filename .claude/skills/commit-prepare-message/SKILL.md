---
name: commit-prepare-message
description: Prepares a Conventional Commits message from the staged git changes, without committing. Use when the user asks to prepare, write, suggest or generate a commit message ("prepara il messaggio di commit", "che messaggio metto?", "write a commit message").
argument-hint: "[optional context, e.g. the reason for the change or an issue number]"
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*)
---

# Prepare a commit message

Write the message only. Never run `git add`, `git commit` or `git push` as part of this skill: the user decides when to commit.

Extra context from the user, if any: $ARGUMENTS

## 1. Read the changes

1. Run `git status --short`, `git diff --cached --stat` and `git log -10 --format='%s'`.
2. Read `git diff --cached`. If it is very large, use the stat to choose which files to read in full, and skip lockfiles and generated files.
3. If nothing is staged, base the message on the unstaged changes (`git diff`) and untracked files, and tell the user that they still need to stage them. If there are no changes at all, say so and stop.

When something is staged, describe only what is staged, even if the same files have further unstaged edits.

## 2. Write the message

```
<type>(<scope>): <subject>

<body, optional>

<footer, optional>
```

- **Language**: English, whatever language the conversation is in.
- **Type**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` or `revert`. Choose by the effect of the change, not by file extension.
- **Scope**: the area touched, normally the top-level folder (`frontend`, `wordpress-plugin`). Reuse scopes already in the log. Omit it when the change spans several areas or when it would repeat the type (`docs(docs)`).
- **Subject**: imperative mood, lowercase first word except proper names, no final period, whole line within 72 characters. Name the specific change: "configure Cypress E2E testing", not "update files".
- **Body**: only when the subject cannot convey why the change was made or a consequence that matters. Wrap at 72 characters. Do not list the files changed. Do not invent a reason: use only the diff and what the user said.
- **Footer**: `BREAKING CHANGE: ...` (with `!` before the colon in the header) for incompatible changes. Reference an issue only if the user or the branch name gives its number.

## 3. Reply

Give one message in a code block, ready to copy, with no alternatives unless asked. Reply around it in the user's language.

Add a short note outside the block only if:

- the diff seems to contain a secret (token, password, private key, `.env` file). Put this warning first, naming the file and line but not repeating the value;
- the staged changes are unrelated to each other. Suggest how to split them and give a message for each commit.
