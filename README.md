# C9 Spare Buttons Finder

A Node.js tool for finding common spare button positions across multiple users in Symphony Communication's Cloud9 Financial Markets Voice SaaS communication platform.  The tool utilizes the C9 Management API.  It is assumed that a) you are an existing client of Symphony Communications, b) you have a valid API subscription,c) you have created the necessary API Key, Secret Key, and have whitelisted your API client egress public IPs.

## Overview

The C9 Spare Buttons Finder helps administrators identify available button positions that are common across multiple C9 users accounts. This is useful when needing to add a new button to the same position across groups of users.

**Primary Features:**
- Fetch and analyze button layouts for multiple users simultaneously
- Identify spare button slots common across all selected users
- Display results in an easy-to-read ASCII table format
- Optionally add buttons to common spare slots across multiple users
- Built-in safety mechanisms to prevent data loss during button addition

**Key Safety Features:**
- Validates all existing buttons are preserved before sending updates
- Fills page gaps automatically to prevent page renumbering
- Detects Group Broadcast buttons (which cannot be updated via API)
- Early credential validation
- Comprehensive error handling with clear messages

## Prerequisites

- **Node.js**: v14.0 or higher (v18+ recommended)
- **Management API Credentials**: `API_KEY` and `SECRET_KEY` from your platform administrator
- **Network Access**: Access to `managementapi.xhoot.com:443`

## Installation

1. Clone or download this repository
2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the project root:

```bash
cp .env.example .env
```

4. Edit `.env` and add your credentials:

```
API_KEY=your_api_key_here
SECRET_KEY=your_secret_key_here
```

## Configuration

The tool requires two environment variables in the `.env` file:

| Variable | Description |
|----------|-------------|
| `API_KEY` | Your Management API key (provided by administrator) |
| `SECRET_KEY` | Your Management API secret key (used for HMAC authentication) |

**Security Note**: Never commit the `.env` file to version control. It's already included in `.gitignore`.

## Usage

Run the tool:

```bash
node src/index.js
```

### Interactive Workflow

The tool will guide you through the following steps:

#### 1. Choose Input Method

You'll be prompted to choose how you want to specify users:

```
Choose input method:
  1. Enter usernames
  2. Enter group IDs

Enter choice (1 or 2):
```

**Option 1: Usernames**

```
Enter comma-separated usernames: alice, bob, charlie
```

- Usernames must be lowercase alphanumeric starting with a letter
- Invalid usernames will be flagged with an option to retry

**Option 2: Group IDs**

```
Enter comma-separated group IDs: 8039, 8040
```

- Group IDs must be positive integers
- Multiple groups can be specified (users will be deduplicated automatically)
- The tool will display group names and member counts
- Users will be shown as `userId 12345` in progress messages
- **Note**: For 20+ users, there's a 3-second delay between layout fetches to comply with API rate limits (20 requests/minute)

#### 2. Review Results

The tool will:
- Fetch user IDs for all usernames
- Retrieve button layouts for each user
- Detect users with Group Broadcast buttons (which cannot be updated via API)
- Identify spare button slots
- Find slots common across all users

#### 3. View Spare Slots Table

Example output:

```
✓ Found 752 common spare slot(s) across 2 user(s)

Common Spare Slots:

| Page # | Button #s | Absolute Position #s |
|--------|-----------|----------------------|
| p0     | 9, 10, 11, 12, 13, 14 | N/A                  |
| p2     | 10, 11, 12, 13, 14, 15, 16 | 26, 27, 28, 29, 30, 31, 32 |
| p8~p49 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 | 113~784              |
| p50    | 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 | 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800 |
```

**Note**: Consecutive pages with identical spare slots are consolidated (e.g., `p8~p49`).

#### 4. Optional: Add Button

You'll be prompted:

```
Would you like to add a button to these users? [y/n]:
```

If you choose **yes**, you'll see a risk warning and then be prompted for:
- Page number (0 for favorites, 1-50 for regular pages)
- Button position
- Button ID
- Button label

The tool will then add the button to all selected users and display a summary of successes/failures.

### Page and Position Reference

- **p0 (Favorites)**: Positions 1-14
- **p1-p50 (Regular pages)**: Positions 1-16 per page
- **Absolute positions**: Calculated as `(page - 1) × 16 + position` (N/A for p0)

## Example Session

```
=================================
C9 Spare Buttons Finder
=================================

Enter comma-separated usernames: alice, bob

Processing 2 username(s): alice, bob

Fetching user IDs...
✓ Found 2 valid user(s)

Fetching button layouts...
  alice... ✓
  bob... ✓

Analyzing spare slots across all users...

✓ Found 245 common spare slot(s) across 2 user(s)

Common Spare Slots:

| Page # | Button #s | Absolute Position #s |
|--------|-----------|----------------------|
| p0     | 5, 6, 7   | N/A                  |
| p1~p10 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 | 1~160                |

✓ Spare slot analysis complete.

Would you like to add a button to these users? [y/n]: n

No changes made. Exiting.
```

## Troubleshooting

### Configuration Errors

**Error**: `Missing API credentials`

**Solution**: Ensure your `.env` file exists and contains valid `API_KEY` and `SECRET_KEY` values.

```bash
# Check if .env exists
ls -la .env

# Verify format
cat .env
```

### Authentication Errors

**Error**: `Authentication failed (401): ...`

**Solution**: 
- Verify your API credentials are correct
- Check that credentials haven't expired
- Contact your administrator to regenerate credentials if needed

### Network Errors

**Error**: `Network error: Could not connect to the API`

**Solution**:
- Check your internet connection
- Verify you can reach `managementapi.xhoot.com:443`
- Check for firewall or proxy restrictions

**Error**: `Request timeout (30s exceeded)`

**Solution**:
- The API is taking too long to respond
- This may indicate network issues or API overload
- Wait a few minutes and try again

### User Lookup Issues

**Error**: `Invalid usernames detected: xyz123`

**Solution**: Usernames must:
- Be lowercase
- Contain only letters and numbers
- Start with a letter

**Error**: `User not found (404)`

**Solution**:
- Verify the username is correct
- Check that the user exists in the system
- Note: usernames are case-sensitive (use lowercase)

### Group Broadcast Limitation

**Warning**: `⚠️ WARNING: Group Broadcast Button Limitation`

**Explanation**: Users with Group Broadcast buttons in their layout cannot have their layouts updated via the Management API due to an API limitation.

**Solution**: These users will be automatically excluded from analysis and button additions. You'll need to manually add buttons for these users through the UI.

### No Common Spare Slots

**Message**: `No slots are common to all users`

**Behavior**: The tool will find the most common spare slot and show which users have it available. You can choose to proceed with a subset of users.

### Button Addition Errors

**Error**: `Button ID already exists (duplicate)`

**Solution**: The button ID you entered is already in use. Choose a different, unique button ID.

**Error**: `Position X is not spare on page Y`

**Solution**: The position you selected is not available. Review the spare slots table and select a valid position.

## Known Issues

See [KNOWN-ISSUES.md](KNOWN-ISSUES.md) for detailed information about:
- Group Broadcast button API limitation
- Button auto-compacting behavior
- Database replication lag considerations

## Technical Details

### API Endpoints Used

1. **Get User IDs**: `POST /v1.1/external/apis/users`
2. **Get Group Members**: `POST /v1.1/external/apis/groups`
3. **Get Button Layout**: `POST /external/apis/users/{userId}/traderLayout` (rate limit: 20 requests/minute)
4. **Update Button Layout**: `PATCH /external/apis/users/{userId}/traderLayout`

### Authentication

All API requests use HMAC SHA512 authentication with:
- Nonce (UUID v4)
- UTC timestamp
- Request signature

### Button Layout Structure

- **favoritePage** (p0): Special page with pageNumber = max(pages) + 1
- **pages** (p1-p50): Array of page objects with buttons
- **PATCH behavior**: Full replacement - must send ALL existing data plus changes

For detailed PATCH behavior documentation, see [CRITICAL-PATCH-BEHAVIOR.md](CRITICAL-PATCH-BEHAVIOR.md).

## Project Structure

```
c9-button-finder/
├── src/
│   ├── index.js                    # Master orchestration script
│   ├── modules/                    # Core API modules
│   │   ├── getUserIds.js           # Fetch user IDs from usernames
│   │   ├── getGroupUsers.js        # Fetch user IDs from group IDs
│   │   ├── getButtonLayout.js      # Fetch button layout for user
│   │   └── addButton.js            # Add button via PATCH
│   └── utils/                      # Utility functions
│       ├── auth.js                 # HMAC authentication
│       ├── identifySpareSlots.js   # Find spare slots in layout
│       ├── findCommonSpareSlots.js # Find intersection of spare slots
│       ├── findMostCommonSpareSlot.js # Fallback for no common slots
│       ├── calculateAbsolutePosition.js # Position calculations
│       ├── formatSpareSlotTable.js # ASCII table formatter
│       ├── mergeButtonIntoLayout.js # Safely merge new button
│       ├── parseUsernameInput.js   # Parse and validate usernames
│       └── parseGroupIdInput.js    # Parse and validate group IDs
├── .env                            # Environment variables (not in git)
├── .env.example                    # Environment template
├── .gitignore                      # Git ignore rules
├── package.json                    # Project dependencies
├── README.md                       # This file
├── KNOWN-ISSUES.md                 # Known API limitations
├── CRITICAL-PATCH-BEHAVIOR.md      # PATCH safety documentation
└── TODO.md                         # Development task list
```

## Development

This project uses ES6 modules (`import`/`export`). The `package.json` includes `"type": "module"`.

### Code Style
- **Naming**: camelCase for variables and functions
- **Comments**: Business logic sections clearly marked
- **Error Handling**: Comprehensive try-catch with specific error messages
- **Safety**: Multiple validation checks before API modifications

### Dependencies

- `axios` - HTTP client for API requests
- `dotenv` - Environment variable management
- `uuid` - Generate nonces for authentication
- `moment` - Timestamp generation
- `crypto-js` - HMAC SHA512 signature generation
- `readline-sync` - Interactive CLI prompts

## Safety Considerations

⚠️ **IMPORTANT**: This tool modifies user button layouts. Always:

1. **Test on pre-production/test tenants first**
2. **Verify button IDs are correct and unique**
3. **Review the spare slots table before adding buttons**
4. **Have a backup plan** - the API may experience issues
5. **Monitor for API errors** - check the summary after operations

The tool includes extensive safety checks, but production use should still be approached with caution.

## Future Enhancements

Potential improvements for future versions:

- **Batch operations**: Import button configurations from CSV/JSON files
- **Undo functionality**: Remove buttons added by the tool
- **Dry-run mode**: Preview changes without applying them
- **Configuration presets**: Save common button configurations
- **Export layouts**: Save current layouts as backup
- **GUI version**: Web-based interface for easier use
- **Multi-tenant support**: Manage multiple API credentials
- **Audit logging**: Track all button additions with timestamps

## Support

For issues or questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review [KNOWN-ISSUES.md](KNOWN-ISSUES.md)
3. Contact your platform administrator for API access issues

## License

This tool is provided as-is for internal use with the Management API.

## Version History

- **v1.1.0** (2025-01-16): Group ID support
  - Added group ID input option to fetch users from groups
  - Support for multiple group IDs with automatic deduplication
  - Rate limit handling (3-second delay for 20+ users)
  - Display format: `userId 12345` for group-based lookups

- **v1.0.0** (2025-01-16): Initial release
  - Core functionality: spare slot identification and button addition
  - Group Broadcast button detection
  - Comprehensive error handling and safety checks
  - Consolidated table formatting for consecutive identical pages
