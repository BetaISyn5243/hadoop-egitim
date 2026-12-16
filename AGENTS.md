# hadoop-egitim

## What it is / where state lives
- Public Turkish data-engineering course: `dayNN-*/` hands-on labs, site in `docs/`.

## Verify
- Pages are generated: edit `docs/src/`, then `python3 docs/build.py` and commit the output.
- One lesson in a headless browser: `python3 tools/check_lesson.py temel-2` (needs Chrome or Edge, `BROWSER` to override).

## Deploy
- GitHub Pages serves `docs/` from `main`: a merge that changes `docs/` publishes it.
- Manual step: none. Health: https://egitim.batuhanturgut.com/
- Rollback: revert the commit.

## Data and backups
- None beyond git.

## Protected / public-content rules
- **This repository is public.** No personal notes, private material, internal infrastructure details or secrets.
- Lab credentials must be obvious throwaway values.

## Overrides
- Course content and README are Turkish.
