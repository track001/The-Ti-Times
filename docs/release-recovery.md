# Checking a release

Use a pull request to build a disposable copy on the runner. The health check uses a clean browser and no personal accounts. It checks the main page, keyboard focus, visible image alternatives, width, and reload under a slower connection. Review the timing in the job log. No screenshots or user data are uploaded.

## If the edition stops updating

Watch the Newspaper health workflow in GitHub Actions and enable failed workflow notifications for your GitHub account. Every six hours the scheduled check looks for a successful scheduled run and a populated edition less than 30 hours old. Check the Update Ti Times Feed logs first, then the Pages build. If collection succeeded but deployment failed, rerun deployment after fixing the build.

## Roll back

Identify the last successful Pages revision. Revert just the faulty code commit on a new branch from current main. Keep newer editions and migrations. Verify the build, signed-out feed, mobile layout, and login callback before merging. Check the next scheduled update. Never force push or import a backup over production.

## Shared database

Use one encrypted backup job for both papers. Keep the database connection and decryption keys out of public workflows. Restore only into an isolated database with outbound integrations disabled. Check row counts, access policies, and storage objects before approving recovery. Record the date and outcome privately.
