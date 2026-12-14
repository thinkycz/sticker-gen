# Staging and release checklist

## Prepare an isolated release

- [ ] Select the exact reviewed revision and verify the GitHub Actions run. Read the reports for every failed browser project. Use synthetic data when recording traces.
- [ ] Use a separate HTTPS staging host, a unique application key, a dedicated MySQL 8 database and private storage. Use the README configuration with `APP_ENV=staging`. Leave test throttle overrides disabled. Only expose `public/` and trust the actual proxy addresses.
- [ ] Check that PHP, web server and database packet limits accommodate a 2 MiB upload plus encoding overhead. Restrict write access to runtime storage and bootstrap caches.
- [ ] Back up the current database, key and release identifier. Restore the backup to a separate database to verify it. Never migrate the legacy SQLite file.
- [ ] Run `make staging` in the prepared release directory. Verify the manifest, cached configuration, migrations and `/up` before switching traffic. Keep production credentials and all external delivery services out of staging.

## Smoke test

- [ ] Create a guest design with a logo, reload it and claim it after registration. Verify the private library, version recovery, search, favourites and deletion.
- [ ] Confirm an unrelated test account cannot access that design, previous versions or logo. Check password change, sign-in and account deletion.
- [ ] Verify desktop and phone layouts in English, Czech and Vietnamese. Check the keyboard focus when opening and closing menus and dialogs.
- [ ] Print a synthetic batch with leading zeros, quantities, skipped positions and multiple pages. Check browser requests for the synthetic marker. Close the editor and confirm that reopening the design requires importing the records again.
- [ ] Verify native print preview and Save as PDF in the intended desktop browsers. Compare the first and last labels with the sheet specification.

## Printer calibration record

Print this checklist and keep one record per printer, driver and stock combination.

| Field                               | Observation |
| ----------------------------------- | ----------- |
| Date, tester, browser               |             |
| Printer and driver                  |             |
| Stock, paper size, feed direction   |             |
| Expected top and left margins       |             |
| First and last measured positions   |             |
| X and Y corrections in mm           |             |
| Second pass, scan results, sign-off |             |

1. Select the stock in Sticker Gen and in the print dialog. Enable **Calibration sheet** and print on plain paper at actual size with no browser margins, headers or footers.
2. Overlay the page on the pre-cut stock. Measure the first and last positions against the cuts. Enter positive X to move right or positive Y to move down. Reverse the sign to move left or up.
3. If the error increases across the page, verify scaling, label size and gap settings before correcting the offset. Reprint and check all four corners.
4. Print representative labels on the target stock and scan the barcodes. Record alignment and scan results above. Repeat after any driver or media change.

## Rollout and rollback

Use the same tested revision and `make production` with the production environment in a fresh directory. Switch the web root only after preflight. Monitor health, HTTP 5xx, save conflicts, authentication failures, database growth and slow library reads. Keep request bodies and spreadsheet content out of logs. Private uploads may outlive individual designs because copies and versions can reference them.

On a failed smoke test, stop rollout. Return traffic to the previous compatible release and its configuration. This change adds no migrations. If a database restore is necessary, stop writes first and reconcile post-backup changes before reopening traffic. Verify health, login and an existing design again.
