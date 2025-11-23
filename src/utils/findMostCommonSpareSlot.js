/**
 * Finds the most common spare slot when no fully common slots exist
 * 
 * ====== BUSINESS LOGIC: Most Common Spare Slot (Fallback) ======
 * 
 * When there are no spare slots that are empty across ALL users, this function
 * finds the slot that is available to the MOST users.
 * 
 * This is useful when you want to proceed with a subset of users rather than
 * requiring a slot that works for everyone.
 * 
 * @param {Array<Object>} usersData - Array of objects with username and spareSlots
 * @returns {Object|null} - Most common slot details, or null if no spare slots exist
 */
export function findMostCommonSpareSlot(usersData) {
  // Validate input
  if (!Array.isArray(usersData) || usersData.length === 0) {
    throw new Error('findMostCommonSpareSlot requires a non-empty array of user data');
  }

  // Count frequency of each slot across all users
  const slotFrequency = new Map();
  
  for (const userData of usersData) {
    const username = userData.username;
    const spareSlots = userData.spareSlots;

    // Process p0 (Favorites)
    for (const position of spareSlots.p0) {
      const key = `p0:${position}`;
      if (!slotFrequency.has(key)) {
        slotFrequency.set(key, {
          page: 'p0',
          position: position,
          absolutePosition: 'N/A',
          usernames: []
        });
      }
      slotFrequency.get(key).usernames.push(username);
    }

    // Process regular pages (p1-p50)
    for (const pageNum in spareSlots.pages) {
      const positions = spareSlots.pages[pageNum];
      for (const position of positions) {
        const key = `p${pageNum}:${position}`;
        if (!slotFrequency.has(key)) {
          // Calculate absolute position
          const absolutePosition = (parseInt(pageNum, 10) - 1) * 16 + position;
          slotFrequency.set(key, {
            page: parseInt(pageNum, 10),
            position: position,
            absolutePosition: absolutePosition,
            usernames: []
          });
        }
        slotFrequency.get(key).usernames.push(username);
      }
    }
  }

  // If no spare slots found at all, return null
  if (slotFrequency.size === 0) {
    return null;
  }

  // Find the slot with the highest frequency
  let mostCommonSlot = null;
  let maxCount = 0;

  for (const [key, slotData] of slotFrequency.entries()) {
    const count = slotData.usernames.length;
    if (count > maxCount) {
      maxCount = count;
      mostCommonSlot = slotData;
    }
  }

  // Identify users who DON'T have this slot
  const allUsernames = usersData.map(u => u.username);
  const unavailableUsers = allUsernames.filter(
    username => !mostCommonSlot.usernames.includes(username)
  );

  // Build final result
  return {
    page: mostCommonSlot.page,
    position: mostCommonSlot.position,
    absolutePosition: mostCommonSlot.absolutePosition,
    availableCount: mostCommonSlot.usernames.length,
    totalUsers: usersData.length,
    availableUsers: mostCommonSlot.usernames,
    unavailableUsers: unavailableUsers
  };
}

/**
 * ====== END BUSINESS LOGIC ======
 */

/**
 * Helper function to format the most common slot for display
 * 
 * @param {Object} mostCommonSlot - Result from findMostCommonSpareSlot()
 * @returns {string} - Formatted string for display
 */
export function formatMostCommonSlot(mostCommonSlot) {
  if (!mostCommonSlot) {
    return 'No spare slots found';
  }

  const page = mostCommonSlot.page === 'p0' ? 'p0' : `p${mostCommonSlot.page}`;
  const position = mostCommonSlot.position;
  const absPos = mostCommonSlot.absolutePosition;
  const available = mostCommonSlot.availableCount;
  const total = mostCommonSlot.totalUsers;

  let result = `Most common slot: ${page} button ${position}`;
  if (absPos !== 'N/A') {
    result += ` (absolute position ${absPos})`;
  }
  result += `\nAvailable for: ${available} out of ${total} users`;

  if (mostCommonSlot.unavailableUsers.length > 0) {
    result += `\nNot available for: ${mostCommonSlot.unavailableUsers.join(', ')}`;
  }

  return result;
}

/**
 * Helper function to check if the most common slot is available to all users
 * 
 * @param {Object} mostCommonSlot - Result from findMostCommonSpareSlot()
 * @returns {boolean} - True if available to all users
 */
export function isAvailableToAllUsers(mostCommonSlot) {
  if (!mostCommonSlot) {
    return false;
  }
  return mostCommonSlot.availableCount === mostCommonSlot.totalUsers;
}

// Export as default as well for convenience
export default findMostCommonSpareSlot;
