/**
 * Calculates absolute button position from page number and button position
 * 
 * ====== BUSINESS LOGIC: Absolute Position Calculation ======
 * 
 * Converts page-relative button positions to absolute positions across the entire layout.
 * 
 * Important notes:
 * - p0 (Favorites) is NOT included in absolute positioning - returns "N/A"
 * - Only p1-p50 have absolute positions
 * - Each page has 16 buttons (positions 1-16)
 * - Formula: absolutePosition = (pageNumber - 1) × 16 + buttonPosition
 * 
 * Examples:
 * - p0, button 1  → "N/A"
 * - p1, button 1  → 1
 * - p1, button 16 → 16
 * - p2, button 1  → 17
 * - p2, button 16 → 32
 * - p3, button 1  → 33
 * - p50, button 16 → 800
 * 
 * @param {number|string} pageNumber - Page number (0 for p0, 1-50 for regular pages)
 * @param {number} buttonPosition - Button position on the page (1-14 for p0, 1-16 for p1-p50)
 * @returns {number|string} - Absolute position number, or "N/A" for p0
 */
export function calculateAbsolutePosition(pageNumber, buttonPosition) {
  // Validate inputs
  if (buttonPosition === undefined || buttonPosition === null) {
    throw new Error('calculateAbsolutePosition requires a buttonPosition');
  }

  // Handle p0 special case
  if (pageNumber === 0 || pageNumber === '0' || pageNumber === 'p0') {
    return 'N/A';
  }

  // Convert string to number if needed
  let pageNum = pageNumber;
  if (typeof pageNumber === 'string') {
    // Handle "p1", "p2", etc.
    if (pageNumber.startsWith('p')) {
      pageNum = parseInt(pageNumber.substring(1), 10);
    } else {
      pageNum = parseInt(pageNumber, 10);
    }
  }

  // Validate page number range
  if (pageNum < 1 || pageNum > 50) {
    throw new Error(`Page number must be between 1 and 50, got: ${pageNum}`);
  }

  // Validate button position range
  if (buttonPosition < 1 || buttonPosition > 16) {
    throw new Error(`Button position must be between 1 and 16, got: ${buttonPosition}`);
  }

  // Calculate absolute position
  // Formula: (pageNumber - 1) * 16 + buttonPosition
  const absolutePosition = (pageNum - 1) * 16 + buttonPosition;

  return absolutePosition;
}

/**
 * ====== END BUSINESS LOGIC ======
 */

/**
 * Reverse calculation: convert absolute position back to page and button position
 * 
 * @param {number} absolutePosition - Absolute position (1-800)
 * @returns {Object} - Object with page and position properties
 */
export function absoluteToPagePosition(absolutePosition) {
  if (absolutePosition < 1 || absolutePosition > 800) {
    throw new Error(`Absolute position must be between 1 and 800, got: ${absolutePosition}`);
  }

  // Calculate page number: Math.ceil(absolutePosition / 16)
  const pageNumber = Math.ceil(absolutePosition / 16);
  
  // Calculate button position: ((absolutePosition - 1) % 16) + 1
  const buttonPosition = ((absolutePosition - 1) % 16) + 1;

  return {
    page: pageNumber,
    position: buttonPosition
  };
}

/**
 * Helper function to format page and position for display
 * 
 * @param {number|string} pageNumber - Page number
 * @param {number} buttonPosition - Button position
 * @returns {string} - Formatted string (e.g., "p2 button 5")
 */
export function formatPagePosition(pageNumber, buttonPosition) {
  let page = pageNumber;
  if (pageNumber === 0 || pageNumber === '0') {
    page = 'p0';
  } else if (typeof pageNumber === 'number') {
    page = `p${pageNumber}`;
  } else if (!pageNumber.startsWith('p')) {
    page = `p${pageNumber}`;
  }

  return `${page} button ${buttonPosition}`;
}

// Export as default as well for convenience
export default calculateAbsolutePosition;
