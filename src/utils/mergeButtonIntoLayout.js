/**
 * Safely merges a new button into an existing layout with deep cloning and validation.
 * 
 * ⚠️ CRITICAL: This function is essential for PATCH safety. The PATCH endpoint performs
 * FULL REPLACEMENT - sending incomplete data will DELETE all existing buttons.
 * 
 * @param {Object} layoutData - Current layout data (from GET request)
 * @param {number|string} pageNumber - Page number (0 for p0, 1-50 for regular pages)
 * @param {number} buttonPosition - Button position (1-14 for p0, 1-16 for regular pages)
 * @param {string} buttonType - Button type (e.g., "Private Wire")
 * @param {string} buttonId - Button ID
 * @param {string} buttonLabel - Button label
 * @returns {Object} - Complete layout object ready for PATCH with all existing buttons preserved
 */
export function mergeButtonIntoLayout(layoutData, pageNumber, buttonPosition, buttonType, buttonId, buttonLabel) {
  // ====== SAFETY CHECK: Validate layoutData ======
  if (!layoutData || typeof layoutData !== 'object') {
    throw new Error('SAFETY ERROR: layoutData must be a valid object');
  }

  // ====== SAFETY: Deep clone to avoid mutations ======
  const mergedLayout = JSON.parse(JSON.stringify(layoutData));

  // Normalize page number (convert string to number if needed)
  const page = typeof pageNumber === 'string' ? 
    (pageNumber === 'p0' ? 0 : parseInt(pageNumber.replace('p', ''))) : 
    pageNumber;

  // ====== BUSINESS LOGIC: Create new button object ======
  const newButton = {
    buttonPosition,
    buttonType,
    buttonId,
    buttonLabel
  };

  // ====== BUSINESS LOGIC: Handle p0 (Favorites) separately ======
  if (page === 0) {
    // Ensure favoritePage exists
    if (!mergedLayout.favoritePage) {
      mergedLayout.favoritePage = {
        pageNumber: 1,
        buttons: []
      };
    }

    // Ensure buttons array exists
    if (!mergedLayout.favoritePage.buttons) {
      mergedLayout.favoritePage.buttons = [];
    }

    // Check if button position already exists
    const existingIndex = mergedLayout.favoritePage.buttons.findIndex(
      btn => btn.buttonPosition === buttonPosition
    );

    if (existingIndex !== -1) {
      console.warn(`⚠️  WARNING: Overwriting existing button at p0 position ${buttonPosition}`);
      mergedLayout.favoritePage.buttons[existingIndex] = newButton;
    } else {
      mergedLayout.favoritePage.buttons.push(newButton);
    }

    return mergedLayout;
  }

  // ====== BUSINESS LOGIC: Handle p1-p50 (regular pages) ======
  
  // Ensure pages array exists
  if (!mergedLayout.pages) {
    mergedLayout.pages = [];
  }

  // Find the target page
  let targetPage = mergedLayout.pages.find(p => p.pageNumber === page);

  if (!targetPage) {
    // Create new page if it doesn't exist
    targetPage = {
      pageNumber: page,
      pageLabel: `Page ${page}`, // Default label
      buttons: []
    };
    mergedLayout.pages.push(targetPage);
  }

  // Ensure buttons array exists
  if (!targetPage.buttons) {
    targetPage.buttons = [];
  }

  // Check if button position already exists on this page
  const existingIndex = targetPage.buttons.findIndex(
    btn => btn.buttonPosition === buttonPosition
  );

  if (existingIndex !== -1) {
    console.warn(`⚠️  WARNING: Overwriting existing button at p${page} position ${buttonPosition}`);
    targetPage.buttons[existingIndex] = newButton;
  } else {
    targetPage.buttons.push(newButton);
  }

  // ====== SAFETY VALIDATION: Verify data integrity ======
  validateMergedLayout(layoutData, mergedLayout, page, buttonPosition);

  return mergedLayout;
}

/**
 * Validates that the merged layout preserves all original data.
 * 
 * @param {Object} original - Original layout data
 * @param {Object} merged - Merged layout data
 * @param {number} targetPage - Page where button was added
 * @param {number} targetPosition - Position where button was added
 */
function validateMergedLayout(original, merged, targetPage, targetPosition) {
  // Count buttons in original layout
  let originalButtonCount = 0;
  
  if (original.favoritePage && original.favoritePage.buttons) {
    originalButtonCount += original.favoritePage.buttons.length;
  }
  
  if (original.pages) {
    for (const page of original.pages) {
      if (page.buttons) {
        originalButtonCount += page.buttons.length;
      }
    }
  }

  // Count buttons in merged layout
  let mergedButtonCount = 0;
  
  if (merged.favoritePage && merged.favoritePage.buttons) {
    mergedButtonCount += merged.favoritePage.buttons.length;
  }
  
  if (merged.pages) {
    for (const page of merged.pages) {
      if (page.buttons) {
        mergedButtonCount += page.buttons.length;
      }
    }
  }

  // Verify button counts
  // Should be either +1 (new button) or +0 (overwrite)
  const buttonDifference = mergedButtonCount - originalButtonCount;
  if (buttonDifference < 0 || buttonDifference > 1) {
    throw new Error(
      `SAFETY ERROR: Button count mismatch! Original: ${originalButtonCount}, Merged: ${mergedButtonCount}. ` +
      `Data loss detected! Merge operation aborted.`
    );
  }

  // Verify all original pages still exist
  if (original.pages) {
    const originalPageNumbers = original.pages.map(p => p.pageNumber).sort();
    const mergedPageNumbers = merged.pages.map(p => p.pageNumber).sort();
    
    for (const pageNum of originalPageNumbers) {
      if (!mergedPageNumbers.includes(pageNum)) {
        throw new Error(
          `SAFETY ERROR: Original page ${pageNum} missing from merged layout! ` +
          `Data loss detected! Merge operation aborted.`
        );
      }
    }
  }
}
