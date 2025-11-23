import readlineSync from 'readline-sync';
import { parseUsernameInput } from './utils/parseUsernameInput.js';
import { parseGroupIdInput } from './utils/parseGroupIdInput.js';
import { getUserIds } from './modules/getUserIds.js';
import { getGroupUsers } from './modules/getGroupUsers.js';
import { getButtonLayout } from './modules/getButtonLayout.js';
import { identifySpareSlots } from './utils/identifySpareSlots.js';
import { findCommonSpareSlots } from './utils/findCommonSpareSlots.js';
import { findMostCommonSpareSlot } from './utils/findMostCommonSpareSlot.js';
import { formatSpareSlotTable } from './utils/formatSpareSlotTable.js';
import { addButton } from './modules/addButton.js';
import { validateCredentials } from './utils/auth.js';

console.log('=================================');
console.log('C9 Button Finder');
console.log('=================================\n');
console.log('This tool finds common spare button slots across multiple users');
console.log('and optionally adds a button to those slots.\n');

// Validate credentials before proceeding
try {
  validateCredentials();
} catch (error) {
  console.error('❌ Configuration Error:\n');
  console.error(error.message);
  console.error('\nExiting.\n');
  process.exit(1);
}

async function main() {
  try {
    // ====== Step 1: Choose input method ======
    console.log('Choose input method:');
    console.log('  1. Enter usernames');
    console.log('  2. Enter group IDs\n');
    
    const choice = readlineSync.question('Enter choice (1 or 2): ').trim();
    
    if (choice !== '1' && choice !== '2') {
      console.log('\n✗ Invalid choice. Please run the script again and enter 1 or 2.\n');
      return;
    }
    
    console.log('');
    
    let validUserData = [];
    
    if (choice === '1') {
      // ====== Option 1: Username input ======
      while (validUserData.length === 0) {
        const input = readlineSync.question('Enter comma-separated usernames: ');
        
        const parsed = parseUsernameInput(input);
        
        if (parsed.invalid.length > 0) {
          console.log(`\n⚠️  Invalid usernames detected: ${parsed.invalid.join(', ')}`);
          console.log('Usernames must be lowercase alphanumeric and start with a letter.\n');
        }
        
        if (parsed.valid.length === 0) {
          console.log('No valid usernames entered. Please try again.\n');
          continue;
        }
        
        const usernames = parsed.valid;
        console.log(`\nProcessing ${usernames.length} username(s): ${usernames.join(', ')}\n`);
        
        // Get user IDs from usernames
        console.log('Fetching user IDs...');
        const userIdsResult = await getUserIds(usernames);
        
        console.log(`✓ Found ${userIdsResult.validUsers.length} valid user(s)`);
        
        if (userIdsResult.invalidUsers.length > 0) {
          console.log(`✗ Invalid usernames: ${userIdsResult.invalidUsers.join(', ')}\n`);
          
          if (userIdsResult.validUsers.length === 0) {
            console.log('No valid users found. Please try again.\n');
            continue;
          }
          
          const continueWithValid = readlineSync.keyInYN('Continue with valid users only?');
          if (!continueWithValid) {
            console.log('');
            continue;
          }
        }
        
        validUserData = userIdsResult.validUsers;
      }
    } else {
      // ====== Option 2: Group ID input ======
      while (validUserData.length === 0) {
        const input = readlineSync.question('Enter comma-separated group IDs: ');
        
        const parsed = parseGroupIdInput(input);
        
        if (parsed.invalid.length > 0) {
          console.log(`\n⚠️  Invalid group IDs detected: ${parsed.invalid.join(', ')}`);
          console.log('Group IDs must be positive integers.\n');
        }
        
        if (parsed.valid.length === 0) {
          console.log('No valid group IDs entered. Please try again.\n');
          continue;
        }
        
        const groupIds = parsed.valid;
        console.log(`\nProcessing ${groupIds.length} group ID(s): ${groupIds.join(', ')}\n`);
        
        // Get user IDs from groups
        console.log('Fetching group members...');
        const groupResult = await getGroupUsers(groupIds);
        
        // Display group information
        console.log(`✓ Found ${groupResult.groups.length} group(s):\n`);
        for (const group of groupResult.groups) {
          console.log(`  - ${group.groupName} (ID: ${group.groupId}): ${group.userCount} user(s)`);
        }
        
        if (groupResult.invalidGroupIds.length > 0) {
          console.log(`\n✗ Invalid group IDs: ${groupResult.invalidGroupIds.join(', ')}`);
        }
        
        console.log(`\n✓ Total unique users: ${groupResult.userIds.length}`);
        
        if (groupResult.userIds.length === 0) {
          console.log('\nNo users found in specified group(s). Please try again.\n');
          continue;
        }
        
        // Convert userIds to validUserData format (without usernames)
        validUserData = groupResult.userIds.map(userId => ({
          userId,
          username: null // No username available from group lookup
        }));
      }
    }
    
    console.log('');
    
    // ====== Step 3: Fetch layouts and identify spare slots ======
    console.log('Fetching button layouts...');
    const usersSpareSlots = [];
    const usersLayoutData = {}; // Store for later use in addButton
    const usersWithGroupBroadcast = [];
    
    for (let i = 0; i < validUserData.length; i++) {
      const { username, userId } = validUserData[i];
      const displayName = username || `userId ${userId}`;
      process.stdout.write(`  ${displayName}... `);
      
      const layout = await getButtonLayout(userId);
      if (!layout) {
        console.log('✗ Failed to fetch layout');
        continue;
      }
      
      // Store layout for later
      usersLayoutData[userId] = layout;
      
      // Check for Group Broadcast buttons
      let hasGroupBroadcast = false;
      if (layout.pages) {
        for (const page of layout.pages) {
          if (page.buttons) {
            for (const button of page.buttons) {
              if (button.buttonType === 'Group Broadcast') {
                hasGroupBroadcast = true;
                break;
              }
            }
          }
          if (hasGroupBroadcast) break;
        }
      }
      
      if (hasGroupBroadcast) {
        usersWithGroupBroadcast.push(displayName);
        console.log('⚠️  (has Group Broadcast buttons)');
      } else {
        console.log('✓');
      }
      
      const spareSlots = identifySpareSlots(layout);
      usersSpareSlots.push({
        username: displayName,
        userId,
        spareSlots
      });
      
      // Delay to avoid rate limiting (API limit: 20 requests/minute for layouts)
      // Only add delay if processing 20+ users
      if (validUserData.length >= 20 && i < validUserData.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 3000)); // 3 second delay
      }
    }
    
    console.log('');
    
    // ====== Step 3b: Warn about Group Broadcast limitation ======
    if (usersWithGroupBroadcast.length > 0) {
      console.log('⚠️  WARNING: Group Broadcast Button Limitation\n');
      console.log('The following user(s) have Group Broadcast buttons in their layout:');
      console.log(`  ${usersWithGroupBroadcast.join(', ')}\n`);
      console.log('Due to an API limitation, these users cannot have their layouts updated');
      console.log('via this tool. They will be excluded from the analysis and any button');
      console.log('additions. You will need to manually add buttons for these users through');
      console.log('the UI.\n');
      
      if (usersWithGroupBroadcast.length === validUserData.length) {
        console.log('All users have Group Broadcast buttons. Cannot proceed.');
        console.log('\nExiting.');
        return;
      }
      
      // Filter out users with Group Broadcast buttons
      validUserData = validUserData.filter(u => {
        const displayName = u.username || `userId ${u.userId}`;
        return !usersWithGroupBroadcast.includes(displayName);
      });
      const eligibleNames = validUserData.map(u => u.username || `userId ${u.userId}`);
      console.log(`Continuing analysis with ${validUserData.length} eligible user(s): ${eligibleNames.join(', ')}\n`);
    }
    
    // ====== Step 4: Find common spare slots ======
    console.log('Analyzing spare slots across all users...\n');
    
    // Filter spare slots to only include eligible users (without Group Broadcast)
    const eligibleUsernames = validUserData.map(u => u.username || `userId ${u.userId}`);
    const eligibleUsersSpareSlots = usersSpareSlots.filter(u => eligibleUsernames.includes(u.username));
    
    const spareSlotArrays = eligibleUsersSpareSlots.map(u => u.spareSlots);
    const commonSpareSlots = findCommonSpareSlots(spareSlotArrays);
    
    // Count common spare slots
    let commonSlotCount = commonSpareSlots.p0.length;
    for (const pageNum in commonSpareSlots.pages) {
      commonSlotCount += commonSpareSlots.pages[pageNum].length;
    }
    
    let targetSlot = null;
    let targetUsers = validUserData;
    
    if (commonSlotCount > 0) {
      // ====== Case A: Common slots exist ======
      console.log(`✓ Found ${commonSlotCount} common spare slot(s) across ${validUserData.length} user(s)\n`);
      console.log('Common Spare Slots:\n');
      console.log(formatSpareSlotTable(commonSpareSlots));
      console.log('');
      
      targetSlot = { commonSpareSlots };
      
    } else {
      // ====== Case B: No common slots - find most common ======
      console.log(`No slots are common to all ${validUserData.length} users.\n`);
      
      const mostCommon = findMostCommonSpareSlot(usersSpareSlots);
      
      if (mostCommon) {
        console.log('Most common spare slot:');
        console.log(`  Page: p${mostCommon.page === 0 ? '0' : mostCommon.page}`);
        console.log(`  Position: ${mostCommon.position}`);
        console.log(`  Absolute Position: ${mostCommon.absolutePosition}`);
        console.log(`  Available for: ${mostCommon.availableCount} out of ${mostCommon.totalUsers} users`);
        
        if (mostCommon.unavailableUsers.length > 0) {
          console.log(`  Not available for: ${mostCommon.unavailableUsers.join(', ')}`);
        }
        console.log('');
        
        const continueWithSubset = readlineSync.keyInYN('Proceed with available users only?');
        if (!continueWithSubset) {
          console.log('\nOperation cancelled. Exiting.');
          return;
        }
        
        // Filter to users who have this slot
        targetUsers = validUserData.filter(u => {
          const displayName = u.username || `userId ${u.userId}`;
          return !mostCommon.unavailableUsers.includes(displayName);
        });
        
        targetSlot = {
          page: mostCommon.page,
          position: mostCommon.position
        };
        
        const targetUserNames = targetUsers.map(u => u.username || `userId ${u.userId}`);
        console.log(`\nProceeding with ${targetUsers.length} user(s): ${targetUserNames.join(', ')}\n`);
      } else {
        console.log('Could not find any spare slots. All users have completely full layouts.');
        console.log('No buttons can be added.\n');
        console.log('Exiting.');
        return;
      }
    }
    
    // ====== PRIMARY GOAL COMPLETE ======
    console.log('✓ Spare slot analysis complete.\n');
    
    // ====== Step 5: Optional button addition ======
    const addButtonPrompt = readlineSync.keyInYN('Would you like to add a button to these users?');
    
    if (!addButtonPrompt) {
      console.log('\nNo changes made. Exiting.');
      return;
    }
    
    // Display risk warning
    console.log('\n⚠️  WARNING: ADDING BUTTONS MODIFIES USER LAYOUTS\n');
    console.log('This operation will update the button layout for all selected users.\n');
    console.log('RECOMMENDATION: Only use this feature on pre-production/test tenants.\n');
    console.log('For production tenants, there is a risk of data loss if the operation fails.');
    console.log('You should have a backup plan and test thoroughly before proceeding.\n');
    
    const acceptRisk = readlineSync.keyInYN('Do you accept this risk and wish to proceed?');
    
    if (!acceptRisk) {
      console.log('\nOperation cancelled. No changes made. Exiting.');
      return;
    }
    
    console.log('');
    
    // ====== Step 6: Collect button details ======
    let pageNumber, buttonPosition;
    
    if (targetSlot.commonSpareSlots) {
      // User chooses from common slots
      pageNumber = readlineSync.questionInt('Enter page number (0 for favorites, 1-50 for regular pages): ');
      buttonPosition = readlineSync.questionInt('Enter button position: ');
      
      // Validate page number range
      if (pageNumber < 0 || pageNumber > 50) {
        console.log(`\n✗ Invalid page number. Must be between 0 and 50. Operation cancelled.`);
        return;
      }
      
      // Validate button position range
      const maxPosition = pageNumber === 0 ? 14 : 16;
      if (buttonPosition < 1 || buttonPosition > maxPosition) {
        console.log(`\n✗ Invalid button position. Must be between 1 and ${maxPosition} for p${pageNumber}. Operation cancelled.`);
        return;
      }
      
      // Validate selection is in common spare slots
      if (pageNumber === 0) {
        if (!targetSlot.commonSpareSlots.p0.includes(buttonPosition)) {
          console.log(`\n✗ Position ${buttonPosition} is not spare on favorites page. Operation cancelled.`);
          return;
        }
      } else {
        if (!targetSlot.commonSpareSlots.pages[pageNumber] || 
            !targetSlot.commonSpareSlots.pages[pageNumber].includes(buttonPosition)) {
          console.log(`\n✗ Position ${buttonPosition} on page ${pageNumber} is not spare. Operation cancelled.`);
          return;
        }
      }
    } else {
      // Use the most common slot
      pageNumber = targetSlot.page;
      buttonPosition = targetSlot.position;
      console.log(`Using slot: p${pageNumber === 0 ? '0' : pageNumber} position ${buttonPosition}`);
    }
    
    const buttonId = readlineSync.question('Enter button ID: ').trim();
    const buttonLabel = readlineSync.question('Enter button label: ').trim();
    const buttonType = 'Private Wire'; // Hardcoded as per spec
    
    // Validate button inputs
    if (!buttonId) {
      console.log('\n✗ Button ID cannot be empty. Operation cancelled.');
      return;
    }
    if (!buttonLabel) {
      console.log('\n✗ Button label cannot be empty. Operation cancelled.');
      return;
    }
    
    console.log('');
    
    // ====== Step 7: Add button to all target users ======
    console.log(`Adding button to ${targetUsers.length} user(s)...\n`);
    
    const results = {
      success: [],
      failed: []
    };
    
    for (const { username, userId } of targetUsers) {
      const displayName = username || `userId ${userId}`;
      process.stdout.write(`  ${displayName}... `);
      
      const currentLayout = usersLayoutData[userId];
      
      if (!currentLayout) {
        console.log('✗ No layout data available');
        results.failed.push({ username: displayName, error: 'No layout data' });
        continue;
      }
      
      const result = await addButton(
        userId,
        pageNumber,
        buttonPosition,
        buttonType,
        buttonId,
        buttonLabel,
        currentLayout
      );
      
      if (result.success) {
        console.log('✓');
        results.success.push(displayName);
      } else {
        console.log(`✗ ${result.error}`);
        results.failed.push({ username: displayName, error: result.error });
      }
    }
    
    // ====== Step 8: Display summary ======
    console.log('\n=================================');
    console.log('Summary');
    console.log('=================================\n');
    
    if (results.success.length > 0) {
      console.log(`✓ Successfully added button to ${results.success.length} user(s):`);
      console.log(`  ${results.success.join(', ')}`);
    }
    
    if (results.failed.length > 0) {
      console.log(`\n✗ Failed for ${results.failed.length} user(s):`);
      results.failed.forEach(({ username, error }) => {
        console.log(`  ${username}: ${error}`);
      });
    }
    
    console.log('');
    
  } catch (error) {
    console.error('\n❌ An error occurred:');
    console.error(error.message);
    if (error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

main();
