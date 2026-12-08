# Profile-only access — deployment and acceptance checks

Status: draft; do not enable profile-only accounts on production until all checks pass.

## Behavior
- Owner chooses Standard staff access or Student Profile only — view only on invite/edit.
- Existing staff defaults remain standard; only caseload-only staff are editable in the existing admin panel.
- Profile viewer is a dedicated screen and reads only explicit student profile fields via an authenticated, caseload-scoped endpoint. It does not return program assignment IDs, view tokens, program configurations, session notes, or document contents.
- Assigned program names, status, and goal percentages are plain text. Offline Programs, Session & Notes, Reports, and Admin have blank bodies.
- The new database guards block direct authenticated reads (except own profile) and writes for profile-only accounts; viewer reads are performed by the narrowly scoped endpoint.

## Deployment blockers
1. Audit the existing service-role edge functions and public RPCs, especially compass-student-program-runtime, compass-program-runner, program-viewer, and program-runtime. Existing token-only runtime links may still be usable outside the UI, including old links from a formerly standard staff account. Require verified caller authorization, deny profile-only accounts before processing reads/writes, and test all supported runtime clients before changing production. RLS alone does not constrain service-role calls.
2. Audit service-worker/cache behavior. An offline device cannot learn a new server-side restriction until it reconnects. Previously downloaded materials cannot be remotely recalled. Ensure existing caches are invalidated on reconnect and old sessions cannot sync restricted writes; do not silently delete unsynced data.
3. Verify the migration in a staging copy; verify all exposed tables, storage, security-invoker views and privileged RPC grants. Test restricted and standard accounts with separate browser sessions.
4. Deploy the SQL migration and both edge functions before publishing the frontend; ensure the profile-only column exists before updating the Admin API. Configure the viewer edge function to validate bearer tokens (the code also calls auth.getUser). Never embed the service-role key in browser code.

## Acceptance tests
- Owner can invite and edit a caseload-only staff account and toggle its mode, without changing the owner's access.
- Viewer with two assigned students can switch between them and see the correct profile. An unassigned student ID returns 403. Disabled staff returns 403.
- Viewer cannot create, update, or delete any student record or change own access mode.
- Viewer cannot open Program Hub or run a program from direct URLs, including previously issued links. Test both GET and POST runtime actions.
- Offline, Session & Notes, Reports, Admin: page headings only; no data or actions.
- Direct Data API calls for notes, reports, programs, documents and storage return no protected rows; writes fail or affect no rows. Test RPC and edge endpoints independently.
- Sign out, sign in, reload, use browser back/forward, switch students, test tablet and desktop.
- Change access while the user is logged in; verify the next server request rejects prohibited operations and that cached offline content is cleared on reconnect.
- Standard staff retains its existing program, caseload, report and offline workflows. Owner retains full administration.

This draft has not been executed against the production database or deployed.
