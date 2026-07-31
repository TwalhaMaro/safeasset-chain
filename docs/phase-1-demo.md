# SafeAsset Chain Phase 1 Demo

## Objective
Demonstrate a believable centralized asset-safety application, then show the weakness of relying on a privileged central database alone.

## Presentation Sequence
1. Start the backend:
   - `npm run dev:backend`
2. Start the frontend:
   - `npm run dev:frontend`
3. Log in as administrator with:
   - `admin@safeasset.local`
   - `AdminPass123!`
4. Show equipment registration by creating a new asset record.
5. Open the created asset and record an inspection.
6. Show the asset passport and the updated status.
7. Open the public passport view for the same asset.
8. Leave the application running.
9. Execute the local tamper demonstration script:
   - `npm run demo:tamper -- <inspection-code> <replacement-condition>`
10. Refresh the public passport.
11. Show that the modified information now appears legitimate to an ordinary viewer.
12. Explain the centralized weakness.

## Recommended Explanation
“The centralised application manages equipment effectively, but anyone with privileged database access can modify historical inspection records without providing independent proof of the original record.”

## Demonstration Reset
Before repeating the demo, safely reset and reseed the local database:
- `npm run demo:reset`

## Notes For The Presenter
- Use the public passport page to emphasize that viewers see institution-approved information only.
- Make it clear that the tamper script bypasses the normal HTTP API and edits the local SQLite-backed data directly.
- Do not present this script as a production feature; it exists only to support the centralized-tampering demonstration.

Phase 2 will keep this application flow but introduce an independent integrity layer for inspection verification.
