# Contribution workflow

1. Start each topic from current `develop`: `git switch develop`, then `git switch -c feature/<topic>`.
2. Use English code names and Conventional Commits: `feat(purchases): ...`, `fix(a11y): ...`, `test(payments): ...`, `docs(frontend): ...`.
3. Keep commits small and review the diff. Run the relevant checks and `git diff --check` before integration.
4. Integrate a reviewed feature into `develop` with `git merge --no-ff feature/<topic>`. Preserve feature references while local work is under review.
5. Prepare an approved version in `release/<major.minor.patch>` from `develop`. Release stabilization returns to `develop`; an approved delivery merges to `main` and receives a `v<major.minor.patch>` tag.
6. Create urgent production corrections in `hotfix/<topic>` from `main`, then reintegrate into `main` and `develop` (or an active release).

Semantic Versioning: breaking public behavior increments major, compatible functionality increments minor, compatible fixes increment patch. `0.1.0` is a local TB1 development version, not a published release.

Local commits use the repository identity authorized by Miguel: `MIguelAngelES7 <95198651+MiguelAngel0107@users.noreply.github.com>`. Do not rewrite previous authors. Push, release publication, deployment and repository visibility changes require the owner's instruction.

## Review checklist

- Business rules operate in integer cents, and balances derive from payment history.
- Organization context is enforced by the adapter; production requires server authorization.
- English and Latin American Spanish include errors and navigation.
- Labels, associated errors, visible focus, keyboard actions and mobile layout are verified.
- No credentials, real financial data, installed dependencies or generated build folders enter Git.
