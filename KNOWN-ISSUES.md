# Known Issues

This document tracks known limitations and issues with the C9 Button Finder tool and the underlying Management API.

---

## 1. Group Broadcast Buttons - API PATCH Limitation

**Issue**: Users with "Group Broadcast" buttons in their layout cannot have their layouts updated via the PATCH endpoint.

**Severity**: High - Prevents button addition for affected users

**Symptoms**:
- When attempting to PATCH a layout that contains Group Broadcast buttons, the API returns validation errors
- Error message: "Only Shoutdown connections are accepted. Please enter valid entry"
- This occurs even when preserving the existing Group Broadcast buttons without modification

**Affected Users**: Any user with one or more buttons of type "Group Broadcast" in their layout

**Workaround**:
The tool automatically detects users with Group Broadcast buttons and:
1. Displays a warning listing affected users
2. Skips those users during button addition
3. Provides instructions to add buttons manually through the UI
4. Continues with remaining eligible users (if any)

**Root Cause**: 
API validation logic appears to reject layouts containing Group Broadcast buttons during PATCH operations, despite these buttons being returned in GET responses with `buttonType: "Group Broadcast"`.

**Status**: 
- Reported to Product Manager for investigation
- Tool implements detection and graceful handling
- Manual UI workaround available

**Example Error**:
```
Validation errors:errors: [
  Invalid data. Page: 3, ButtonPosition: 6, ButtonId: G1,
  message: Only Shoutdown connections are accepted. Please enter valid entry
]
```

---

## 2. API Button Auto-Compacting

**Issue**: The API automatically repositions buttons to fill gaps when updating layouts.

**Severity**: Low - Expected behavior, but may surprise users

**Symptoms**:
- When adding a button to position 4 on a page with positions 1, 2, 3 empty, the button may appear at position 2
- The API compacts buttons to eliminate gaps in button positions

**Status**: Working as designed - API behavior

**Workaround**: None needed - this is expected API behavior

---

## 3. Database Replication Lag

**Issue**: Layouts may not be immediately consistent across all API endpoints after updates.

**Severity**: Low - Temporary inconsistency

**Symptoms**:
- A button added manually may not immediately appear when fetching layout via GET
- Rapid sequential operations may see stale data

**Status**: Infrastructure limitation

**Workaround**: 
- Wait a few seconds between operations if inconsistencies are observed
- The tool fetches fresh layouts before each PATCH operation

---

## Reporting Issues

If you encounter issues not listed here, please report them with:
- Error messages (full text)
- Steps to reproduce
- Affected usernames (if not sensitive)
- Expected vs. actual behavior

Contact: [Your contact information]

---

**Last Updated**: November 16, 2025
