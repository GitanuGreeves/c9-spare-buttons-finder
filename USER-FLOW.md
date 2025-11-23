# C9 Spare Buttons Finder - User Flow

**Last Updated**: October 8, 2025

---

## Overview

This script has **two distinct use cases**:

1. **Primary (Always Used)**: Find common spare button slots across multiple users - **READ-ONLY, SAFE**
2. **Optional (Opt-In)**: Add a button to users' layouts - **WRITE, RISKY, REQUIRES CONFIRMATION**

---

## User Flow Diagram

```
START
  │
  ├─> Enter comma-separated usernames
  │
  ├─> Validate usernames, get user IDs
  │   ├─> If invalid usernames found → Option to continue or re-enter
  │   └─> Continue with valid users
  │
  ├─> Fetch button layouts for all users
  │   └─> Show progress: "Fetching layouts... X/Y"
  │
  ├─> Analyze spare slots (intersection)
  │   ├─> If common slots exist → Display table
  │   └─> If no common slots → Find most common, show who's excluded
  │
  ├─> ✓ PRIMARY GOAL COMPLETE
  │   └─> Display: "Spare slot analysis complete."
  │
  ├─> [OPTIONAL] Prompt: "Would you like to add a button to these users? (yes/no)"
  │   │
  │   ├─> NO → Display: "No changes made. Exiting." → END
  │   │
  │   └─> YES → Display RISK WARNING:
  │       │
  │       │   ⚠️  WARNING: ADDING BUTTONS MODIFIES USER LAYOUTS
  │       │   
  │       │   This operation will update the button layout for all selected users.
  │       │   
  │       │   RECOMMENDATION: Only use this feature on pre-production/test tenants.
  │       │   
  │       │   For production tenants, there is a risk of data loss if the operation fails.
  │       │   You should have a backup plan and test thoroughly before proceeding.
  │       │   
  │       │   Do you accept this risk and wish to proceed? (yes/no)
  │       │
  │       ├─> NO → Display: "Operation cancelled. No changes made." → END
  │       │
  │       └─> YES → Collect button details:
  │           │
  │           ├─> Enter page number (0 for p0, 1-50 for p1-p50)
  │           ├─> Enter button position (1-14 for p0, 1-16 for p1-p50)
  │           ├─> Enter button ID (e.g., sPK-477d-bc1d...)
  │           ├─> Enter button label (e.g., "ABC Corp")
  │           │
  │           ├─> Validate inputs (page/position must be in common slots)
  │           │
  │           ├─> For each user:
  │           │   ├─> Merge new button into existing layout (preserve ALL existing buttons)
  │           │   ├─> Validate merged layout (safety check)
  │           │   ├─> Send PATCH with COMPLETE layout
  │           │   ├─> Log button count for verification
  │           │   └─> Track success/failure
  │           │
  │           ├─> Display summary:
  │           │   ├─> "Successfully added button to X users: [list]"
  │           │   └─> "Failed for Y users: [list with errors]"
  │           │
  │           └─> END
```

---

## Key Points

### 1. Primary Goal is Read-Only
- Finding spare slots is the **main purpose**
- This operation is **completely safe**
- No data is modified
- Script can exit successfully after displaying table
- Users will **always** want this functionality

### 2. Button Addition is Optional
- Users **might not** want to add buttons every time
- Many use cases only need to see what slots are available
- This is why it's an explicit opt-in feature

### 3. Two-Step Confirmation
- First confirmation: "Do you want to add a button?"
- Second confirmation: "Do you accept the risks?"
- This prevents accidental button additions
- Forces user to acknowledge the risks

### 4. Risk Warning is Explicit
- Clearly states this modifies user layouts
- Recommends pre-production/test tenants only
- Acknowledges risk of data loss
- Requires explicit acceptance

---

## Example Console Output

### Scenario 1: User Only Wants to Find Spare Slots (Most Common)

```
=================================
C9 Button Finder
=================================

Enter comma-separated usernames: user1, user2, user3

Validating usernames...
✓ Found 3 valid users

Fetching button layouts... 1/3
Fetching button layouts... 2/3
Fetching button layouts... 3/3
✓ Layouts fetched

Analyzing spare slots across all users...

✓ Spare slot analysis complete.

Common Spare Slots:
| Page # | Button #s        | Absolute Position #s |
|--------|------------------|----------------------|
| p0     | 1, 3, 8, 11      | N/A                  |
| p1     | 4, 9, 10         | 4, 9, 10            |
| p2     | 3, 8, 11, 12, 13 | 19, 24, 27, 28, 29  |

Found 22 common spare slots across 3 users.

Would you like to add a button to these users? (yes/no): no

No changes made. Exiting.
```

---

### Scenario 2: User Wants to Add Button (Less Common)

```
=================================
C9 Button Finder
=================================

Enter comma-separated usernames: testuser1, testuser2

Validating usernames...
✓ Found 2 valid users

Fetching button layouts... 1/2
Fetching button layouts... 2/2
✓ Layouts fetched

Analyzing spare slots across all users...

✓ Spare slot analysis complete.

Common Spare Slots:
| Page # | Button #s | Absolute Position #s |
|--------|-----------|----------------------|
| p2     | 5, 6      | 21, 22              |

Found 2 common spare slots across 2 users.

Would you like to add a button to these users? (yes/no): yes

⚠️  WARNING: ADDING BUTTONS MODIFIES USER LAYOUTS

This operation will update the button layout for all selected users.

RECOMMENDATION: Only use this feature on pre-production/test tenants.

For production tenants, there is a risk of data loss if the operation fails.
You should have a backup plan and test thoroughly before proceeding.

Do you accept this risk and wish to proceed? (yes/no): yes

Enter page number (e.g., 0 for p0, 1 for p1): 2
Enter button position: 5
Enter button ID: sPK-123abc-def456
Enter button label: Test Button

Adding button to users...
  Validating merge for testuser1... ✓ (existing: 12 buttons, new: 13 buttons)
  PATCH testuser1... ✓
  Validating merge for testuser2... ✓ (existing: 8 buttons, new: 9 buttons)
  PATCH testuser2... ✓

Summary:
✓ Successfully added button to 2 users:
  - testuser1
  - testuser2
```

---

### Scenario 3: User Cancels at Risk Warning

```
[... previous steps same as Scenario 2 ...]

Would you like to add a button to these users? (yes/no): yes

⚠️  WARNING: ADDING BUTTONS MODIFIES USER LAYOUTS

This operation will update the button layout for all selected users.

RECOMMENDATION: Only use this feature on pre-production/test tenants.

For production tenants, there is a risk of data loss if the operation fails.
You should have a backup plan and test thoroughly before proceeding.

Do you accept this risk and wish to proceed? (yes/no): no

Operation cancelled. No changes made.
```

---

## Design Principles

### 1. Safe by Default
- Script completes successfully without making any changes
- Modifications require explicit action
- Multiple confirmation steps

### 2. Clear Communication
- Visual indicators (✓, ⚠️) for status
- Clear separation between read and write operations
- Explicit success message after primary goal

### 3. Risk Awareness
- Honest about potential for data loss
- Recommends safe testing approach
- No hidden dangerous operations

### 4. User Control
- User can exit at multiple points
- Two chances to cancel before write operation
- Clear feedback at each step

---

## Testing Checklist

### User Experience Testing

- [ ] Can complete script with just "no" to opt-in (no button addition)
- [ ] Script shows success message after spare slot analysis
- [ ] Risk warning displays correctly with proper formatting
- [ ] Can cancel at opt-in prompt (first confirmation)
- [ ] Can cancel at risk warning (second confirmation)
- [ ] Clear messaging at each exit point
- [ ] No confusion about whether changes were made

### Safety Testing

- [ ] Cannot accidentally add button without two confirmations
- [ ] Risk warning is impossible to miss
- [ ] Clear recommendation about pre-prod/test tenants
- [ ] Button addition logs verification data
- [ ] All existing buttons preserved in PATCH

---

**Key Takeaway**: Users should feel confident using this script to find spare slots, knowing they can easily exit without making any changes. Button addition is treated as a separate, optional, and risky operation that requires explicit intent and risk acknowledgment.
