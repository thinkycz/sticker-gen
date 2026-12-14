# Release audit · 14 December 2026

The baseline was `57dc0aa`. Browser verification used a disposable application server and SQLite database. Production checks used a separate local MySQL 8 instance. The legacy database and live services were excluded.

## Findings and regression evidence

| Priority | Observed risk or defect                                                                                                                         | Change and verification                                                                                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | A delayed copy response could replace a newer name. Leaving the Save button could restart autosave and move the conflict action during a click. | Preserve later edits, pause automatic writes on conflict and schedule saves from document changes. Two browser tabs exercise the revision conflict, copy and reload.      |
| P0       | Git recorded two Inertia page paths with an uppercase directory even though the resolver uses lowercase.                                        | Normalize the studio and settings paths. Verify a fresh dependency install, production asset build and page resolution.                                                   |
| P1       | A failed logo upload left account conversion without a recovery action. A draft modified in another tab could be cleared after a claim.         | Retry loading and saving independently. Compare the claimed draft atomically before clearing it. The browser test interrupts both requests and reopens the private image. |
| P1       | Expired sessions produced a generic failure.                                                                                                    | Preserve the editor, sign in in a separate tab and retry. Browser tests clear cookies and verify the recovered edit after reload.                                         |
| P1       | Firefox raised clipping warnings on starter text. WebKit lost keyboard focus after closing sheet setup.                                         | Increase text boxes while retaining the original baseline. Focus the trigger before opening the dialog. Test all three engines.                                           |
| P1       | Literal braces in imported values looked like missing fields. Zero in the end-page field printed the entire remaining job.                      | Inspect template tokens before substitution and distinguish blank from zero. Exercise CSV import, limits, page ranges and copies.                                         |
| P1       | Opening a large library loaded every document. Repeated codes and concurrent image decoding increased print work.                               | Page and filter owner-scoped reads, bound per-preview barcode reuse and limit concurrent image decoding. Test filtered reads, cache keys and a 5,000-label text job.      |
| P2       | Circular library thumbnails had oval backgrounds. Preset cards used approximate grid tracks.                                                    | Preserve both dimensions together and reuse the setup SVG for actual margins and pitch. Check thumbnail geometry at phone, tablet and desktop widths.                     |
| P2       | Authentication label and button styling differed from Stockflow.                                                                                | Align shared primitives, improve touch controls and preserve visible focus. Capture mobile and desktop screenshots.                                                       |

## Visual and print evidence

Compared the local Stockflow login bundle with synthetic guest props at 390 × 844 and 1440 × 900. Compared the shared layout source separately. The authenticated Stockflow business screens were outside this comparison. Sticker Gen checks also covered the dashboard, presets, templates, settings and preview at 820 × 1180.

| Screen   | Phone                                             | Desktop                                             |
| -------- | ------------------------------------------------- | --------------------------------------------------- |
| Login    | [390 px](../tests/e2e/baselines/login-390.png)    | [1440 px](../tests/e2e/baselines/login-1440.png)    |
| Welcome  | [390 px](../tests/e2e/baselines/welcome-390.png)  | [1440 px](../tests/e2e/baselines/welcome-1440.png)  |
| Designer | [390 px](../tests/e2e/baselines/designer-390.png) | [1440 px](../tests/e2e/baselines/designer-1440.png) |

Review screenshot differences before deliberately updating baselines with `npx playwright test visual.spec.ts --project chromium --update-snapshots`. The current images were recorded on macOS. Font rasterization can vary across hosts.

Chromium PDF tests render the actual output at 10 pixels per millimetre. They check paper size and artwork boundaries within 0.25 mm on A3, A4, A5, Legal, Letter and custom landscape paper. Independent ZXing decoding covers Code 128, EAN-13, EAN-8, UPC-A and QR. A separate 100-row fixture checks five pages and skipped positions.

## Remaining verification

- Run the workflow on hosted Linux and review the first screenshot comparisons. Local runs cannot certify hosted runners.
- Complete the [staging and hardware checklist](release.md) on the intended browsers, printer and stock. Touch emulation does not cover every physical device.
- Monitor private image growth. Each upload is limited to 2 MiB and 4,096 pixels per side. Unreferenced images remain private until account deletion. There is no automatic garbage collection or per-account storage quota.
- The 5,000-label run exercises text and pagination. It does not establish a performance guarantee for thousands of unique complex barcodes or large images on low-memory devices.
