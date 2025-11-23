/**
 * Identifies spare (empty) button slots from a user's layout response
 * 
 * ====== BUSINESS LOGIC: Spare Slot Identification ======
 * 
 * The API returns only programmed buttons - empty slots are omitted.
 * This function compares the response against total capacity to identify spare slots.
 * 
 * Key facts:
 * - p0 (Favorites): 14 buttons (positions 1-14), returned as favoritePage object
 * - p1-p50 (Regular pages): 16 buttons each (positions 1-16)
 * - favoritePage has pageNumber = lastRegularPage + 1
 * - If a page doesn't exist in response, all positions are spare
 * - If a page exists but has missing positions, those positions are spare
 * 
 * @param {Object} layoutResponse - Button layout response from API
 * @returns {Object} - Spare slots organized by page
 */
export function identifySpareSlots(layoutResponse) {
  // Validate input
  if (!layoutResponse || typeof layoutResponse !== 'object') {
    throw new Error('identifySpareSlots requires a valid layout response object');
  }

  // Initialize result structure
  const spareSlots = {
    p0: [],
    pages: {}
  };

  // ====== BUSINESS LOGIC: Check Favorites page (p0) ======
  // favoritePage is returned as a separate object with pageNumber = lastPage + 1
  // It has 14 positions (1-14)
  const programmedFavoritePositions = [];
  
  if (layoutResponse.favoritePage && layoutResponse.favoritePage.buttons) {
    for (const button of layoutResponse.favoritePage.buttons) {
      programmedFavoritePositions.push(button.buttonPosition);
    }
  }
  
  // Identify spare positions on favorites page (1-14)
  for (let i = 1; i <= 14; i++) {
    if (!programmedFavoritePositions.includes(i)) {
      spareSlots.p0.push(i);
    }
  }

  // Get the pages array from response (handle different possible structures)
  let pages = [];
  if (Array.isArray(layoutResponse.pages)) {
    pages = layoutResponse.pages;
  } else if (Array.isArray(layoutResponse)) {
    pages = layoutResponse;
  }

  // Create a map of which pages exist and their programmed button positions
  const programmedButtonsByPage = {};
  
  for (const page of pages) {
    const pageNumber = page.pageNumber;
    const buttons = page.buttons || [];
    
    // Extract the button positions that are programmed
    const programmedPositions = buttons.map(btn => btn.buttonPosition);
    programmedButtonsByPage[pageNumber] = programmedPositions;
  }

  // Check all possible pages (p1 through p50)
  for (let pageNum = 1; pageNum <= 50; pageNum++) {
    const programmedPositions = programmedButtonsByPage[pageNum] || [];
    const sparePositions = [];

    // Check all 16 positions on this page
    for (let position = 1; position <= 16; position++) {
      if (!programmedPositions.includes(position)) {
        sparePositions.push(position);
      }
    }

    // Only include pages that have at least one spare slot
    if (sparePositions.length > 0) {
      spareSlots.pages[pageNum] = sparePositions;
    }
  }

  return spareSlots;
}

/**
 * ====== END BUSINESS LOGIC ======
 */

/**
 * Helper function to count total spare slots
 * 
 * @param {Object} spareSlots - Result from identifySpareSlots()
 * @returns {number} - Total number of spare slots
 */
export function countSpareSlots(spareSlots) {
  let count = spareSlots.p0.length;
  
  for (const pageNum in spareSlots.pages) {
    count += spareSlots.pages[pageNum].length;
  }
  
  return count;
}

/**
 * Helper function to get spare slots for a specific page
 * 
 * @param {Object} spareSlots - Result from identifySpareSlots()
 * @param {number|string} pageNumber - Page number (0 for p0, 1-50 for regular pages)
 * @returns {Array<number>} - Array of spare button positions
 */
export function getSpareSlotsByPage(spareSlots, pageNumber) {
  // Handle p0 special case
  if (pageNumber === 0 || pageNumber === '0' || pageNumber === 'p0') {
    return spareSlots.p0;
  }
  
  // Convert to number if string
  const pageNum = typeof pageNumber === 'string' ? parseInt(pageNumber, 10) : pageNumber;
  
  return spareSlots.pages[pageNum] || [];
}

// Export as default as well for convenience
export default identifySpareSlots;
