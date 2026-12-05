# RA-04 · Delayed response can restore a previous persona’s article

**Severity in the demo:** High  
**Affected requirement:** R-06  
**Scenario:** Controlled fault scenario with synthetic data.

## Reproduce

1. Open a subscriber article as the active demo subscriber and hold the successful response.
2. Switch to the expired persona while the request is pending.
3. Release the original response and inspect the preview and status.

**Expected:** The preview remains empty.  
**Failure mode:** The callback renders the older premium response in the expired reader’s view.

## Diagnosis and fix

The API can correctly serve a request for an active subscriber while the browser changes persona before the response arrives. The relevant question is whether the response still belongs to the current view. The UI increments a view version on persona changes and read starts, clears the preview immediately, and discards callbacks from older versions.

## Verification

Use R-06 to control request order and verify the late response. Use R-05 to verify ordinary access transitions and reopening. Attach the browser trace and response request ID when investigating a failed run. Review the server authorization tests separately before closing an entitlement defect.
