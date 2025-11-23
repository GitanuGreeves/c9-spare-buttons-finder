/**
 * Finds spare button slots that are common across ALL users (intersection)
 * 
 * ====== BUSINESS LOGIC: Common Spare Slots (Intersection) ======
 * 
 * This function takes spare slot data from multiple users and identifies
 * which slots are empty across ALL users. This is an intersection operation.
 * 
 * For example, if:
 * - User A has spare slots [1, 2, 3, 4, 5] on page 1
 * - User B has spare slots [3, 4, 5, 6, 7] on page 1
 * - User C has spare slots [4, 5, 8, 9] on page 1
 * 
 * Then common slots on page 1 are: [4, 5] (present in ALL users)
 * 
 * @param {Array<Object>} usersSpareSlots - Array of spare slot objects from identifySpareSlots()
 * @returns {Object} - Common spare slots organized by page
 */
export function findCommonSpareSlots(usersSpareSlots) {
  // Validate input
  if (!Array.isArray(usersSpareSlots) || usersSpareSlots.length === 0) {
    throw new Error('findCommonSpareSlots requires a non-empty array of spare slot objects');
  }

  // Handle single user case - all their spare slots are "common"
  if (usersSpareSlots.length === 1) {
    return usersSpareSlots[0];
  }

  // Initialize result structure
  const commonSpareSlots = {
    p0: [],
    pages: {}
  };

  // Find intersection for p0 (Favorites)
  commonSpareSlots.p0 = findIntersection(
    usersSpareSlots.map(user => user.p0)
  );

  // Collect all page numbers that appear in any user's spare slots
  const allPageNumbers = new Set();
  for (const userSlots of usersSpareSlots) {
    for (const pageNum in userSlots.pages) {
      allPageNumbers.add(parseInt(pageNum, 10));
    }
  }

  // For each page, find the intersection of spare slots
  for (const pageNum of allPageNumbers) {
    const spareSlotsPerUser = usersSpareSlots.map(userSlots => 
      userSlots.pages[pageNum] || []
    );

    const commonSlots = findIntersection(spareSlotsPerUser);

    // Only include pages that have at least one common spare slot
    if (commonSlots.length > 0) {
      commonSpareSlots.pages[pageNum] = commonSlots;
    }
  }

  return commonSpareSlots;
}

/**
 * Helper function to find intersection of arrays
 * Returns elements that appear in ALL arrays
 * 
 * @param {Array<Array>} arrays - Array of arrays to intersect
 * @returns {Array} - Intersection of all arrays, sorted
 */
function findIntersection(arrays) {
  if (arrays.length === 0) {
    return [];
  }

  if (arrays.length === 1) {
    return [...arrays[0]].sort((a, b) => a - b);
  }

  // Start with the first array
  let intersection = arrays[0];

  // Intersect with each subsequent array
  for (let i = 1; i < arrays.length; i++) {
    intersection = intersection.filter(item => arrays[i].includes(item));
  }

  // Return sorted array
  return intersection.sort((a, b) => a - b);
}

/**
 * ====== END BUSINESS LOGIC ======
 */

/**
 * Helper function to count total common spare slots
 * 
 * @param {Object} commonSpareSlots - Result from findCommonSpareSlots()
 * @returns {number} - Total number of common spare slots
 */
export function countCommonSpareSlots(commonSpareSlots) {
  let count = commonSpareSlots.p0.length;
  
  for (const pageNum in commonSpareSlots.pages) {
    count += commonSpareSlots.pages[pageNum].length;
  }
  
  return count;
}

/**
 * Helper function to check if any common spare slots exist
 * 
 * @param {Object} commonSpareSlots - Result from findCommonSpareSlots()
 * @returns {boolean} - True if at least one common spare slot exists
 */
export function hasCommonSpareSlots(commonSpareSlots) {
  if (commonSpareSlots.p0.length > 0) {
    return true;
  }
  
  return Object.keys(commonSpareSlots.pages).length > 0;
}

// Export as default as well for convenience
export default findCommonSpareSlots;
