import axios from 'axios';
import { generateDigest } from '../utils/auth.js';
import { mergeButtonIntoLayout } from '../utils/mergeButtonIntoLayout.js';

/**
 * Adds a button to a user's layout via PATCH request.
 * 
 * ⚠️ CRITICAL SAFETY REQUIREMENT: PATCH performs FULL REPLACEMENT.
 * This function MUST receive the complete current layout data and will merge the new button
 * into it. Sending incomplete data will DELETE all existing buttons!
 * 
 * @param {number} userId - User ID
 * @param {number|string} pageNumber - Page number (0 for p0, 1-50 for regular pages)
 * @param {number} buttonPosition - Button position (1-14 for p0, 1-16 for regular pages)
 * @param {string} buttonType - Button type (e.g., "Private Wire")
 * @param {string} buttonId - Button ID (must be valid and unique)
 * @param {string} buttonLabel - Button label
 * @param {Object} currentLayoutData - COMPLETE current layout from GET request (REQUIRED)
 * @returns {Object} - { success: boolean, error: string|null, userId: number, buttonCount: number }
 */
export async function addButton(userId, pageNumber, buttonPosition, buttonType, buttonId, buttonLabel, currentLayoutData) {
  try {
    // ====== SAFETY CHECK: Validate currentLayoutData is provided ======
    if (!currentLayoutData || typeof currentLayoutData !== 'object') {
      throw new Error(
        'SAFETY ERROR: currentLayoutData is required and must be a valid object. ' +
        'This prevents accidental deletion of existing buttons. ' +
        'You must GET the current layout before calling addButton.'
      );
    }

    // ====== SAFETY CHECK: Validate currentLayoutData has expected structure ======
    const hasPages = Array.isArray(currentLayoutData.pages);
    const hasFavoritePage = currentLayoutData.favoritePage && typeof currentLayoutData.favoritePage === 'object';
    
    if (!hasPages && !hasFavoritePage) {
      throw new Error(
        'SAFETY ERROR: currentLayoutData appears malformed. ' +
        'Expected "pages" array or "favoritePage" object. ' +
        'Cannot safely proceed with PATCH.'
      );
    }

    // ====== SAFETY: Count existing buttons before merge ======
    const originalButtonCount = countButtons(currentLayoutData);
    console.log(`[SAFETY] Original button count: ${originalButtonCount}`);

    // ====== BUSINESS LOGIC: Merge new button into layout ======
    const mergedLayout = mergeButtonIntoLayout(
      currentLayoutData,
      pageNumber,
      buttonPosition,
      buttonType,
      buttonId,
      buttonLabel
    );

    // ====== SAFETY: Count buttons after merge ======
    const mergedButtonCount = countButtons(mergedLayout);
    console.log(`[SAFETY] Merged button count: ${mergedButtonCount}`);

    // ====== SAFETY VALIDATION: Verify button count ======
    const buttonDifference = mergedButtonCount - originalButtonCount;
    if (buttonDifference < 0) {
      throw new Error(
        `SAFETY ERROR: Button count decreased after merge! ` +
        `Original: ${originalButtonCount}, Merged: ${mergedButtonCount}. ` +
        `Data loss detected! Aborting PATCH.`
      );
    }
    if (buttonDifference > 1) {
      throw new Error(
        `SAFETY ERROR: Button count increased by more than 1! ` +
        `Original: ${originalButtonCount}, Merged: ${mergedButtonCount}. ` +
        `Expected increase of 0 (overwrite) or 1 (new button). Aborting PATCH.`
      );
    }

    // ====== BUSINESS LOGIC: Construct request body ======
    // ⚠️ CRITICAL: PATCH requires COMPLETE layout - both pages AND favoritePage
    // Sending only one will DELETE the other!
    
    const requestBody = {};
    
    // ====== SAFETY: Verify all original pages still present ======
    if (currentLayoutData.pages) {
      if (!mergedLayout.pages || !Array.isArray(mergedLayout.pages)) {
        throw new Error('SAFETY ERROR: pages array missing after merge');
      }
      
      const originalPageNumbers = currentLayoutData.pages.map(p => p.pageNumber);
      const mergedPageNumbers = mergedLayout.pages.map(p => p.pageNumber);
      
      for (const pageNum of originalPageNumbers) {
        if (!mergedPageNumbers.includes(pageNum)) {
          throw new Error(
            `SAFETY ERROR: Original page ${pageNum} missing from merged layout! Aborting PATCH.`
          );
        }
      }
    }
    
    // Always include pages array if it exists in merged layout
    if (mergedLayout.pages && Array.isArray(mergedLayout.pages)) {
      // ====== CRITICAL: Fill gaps with empty pages to preserve page numbering ======
      // The API will renumber/collapse gaps if we don't send ALL pages sequentially
      const existingPageNumbers = mergedLayout.pages.map(p => p.pageNumber);
      const highestPageNumber = Math.max(...existingPageNumbers);
      
      // Create a complete pages array with empty pages filling gaps
      const completePagesArray = [];
      
      for (let i = 1; i <= highestPageNumber; i++) {
        const existingPage = mergedLayout.pages.find(p => p.pageNumber === i);
        
        if (existingPage) {
          // Use existing page
          completePagesArray.push(existingPage);
        } else {
          // Create empty page to fill gap
          completePagesArray.push({
            pageNumber: i,
            pageLabel: `Page ${i}`,
            buttons: []
          });
        }
      }
      
      requestBody.pages = completePagesArray;
      console.log(`[SAFETY] Sending ${completePagesArray.length} pages (filled gaps from 1 to ${highestPageNumber})`);
    }
    
    // Always include favoritePage if it exists in merged layout
    if (mergedLayout.favoritePage) {
      // ====== CRITICAL: Recalculate favoritePage.pageNumber ======
      // favoritePage.pageNumber must be highest regular page + 1
      const highestPageNumber = requestBody.pages && requestBody.pages.length > 0
        ? Math.max(...requestBody.pages.map(p => p.pageNumber))
        : 0;
      
      requestBody.favoritePage = {
        ...mergedLayout.favoritePage,
        pageNumber: highestPageNumber + 1
      };
      
      console.log(`[SAFETY] favoritePage number set to ${requestBody.favoritePage.pageNumber}`);
    }
    
    // Validate we have at least something to send
    if (!requestBody.pages && !requestBody.favoritePage) {
      throw new Error('SAFETY ERROR: No pages or favoritePage to send in PATCH request');
    }

    // ====== BUSINESS LOGIC: Generate authentication ======
    const requestMethod = 'PATCH';
    const protocol = 'https';
    const requestURI = 'managementapi.xhoot.com:443';
    const pathUrl = `/external/apis/users/${userId}/traderLayout`;
    const contentType = 'application/json';

    const digest = generateDigest(
      requestMethod,
      protocol,
      requestURI,
      pathUrl,
      contentType,
      requestBody
    );

    // ====== BUSINESS LOGIC: Make PATCH request ======
    const url = `${protocol}://${requestURI}${pathUrl}`;
    
    console.log(`[SAFETY] Sending PATCH with ${mergedButtonCount} buttons for user ${userId}`);
    
    const response = await axios.patch(url, requestBody, {
      headers: {
        'Content-Type': contentType,
        'Authorization': digest.digest,
        'Date': digest.timestamp
      },
      timeout: 30000 // 30 second timeout
    });

    console.log(`[SUCCESS] Button added for user ${userId}`);

    return {
      success: true,
      error: null,
      userId,
      buttonCount: mergedButtonCount
    };

  } catch (error) {
    // ====== ERROR HANDLING ======
    let errorMessage;
    
    if (error.response) {
      // API returned an error
      const apiMessage = error.response.data?.message || error.response.statusText;
      if (error.response.status === 409 || apiMessage?.includes('already exists') || apiMessage?.includes('duplicate')) {
        errorMessage = 'Button ID already exists (duplicate)';
      } else if (error.response.status === 401 || error.response.status === 403) {
        errorMessage = 'Authentication failed';
      } else {
        errorMessage = apiMessage || 'Unknown API error';
      }
    } else if (error.request) {
      // Network error or timeout
      if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout (30s exceeded)';
      } else {
        errorMessage = 'Network error';
      }
    } else {
      // Other error (validation, etc)
      errorMessage = error.message || 'Unknown error';
    }
    
    console.error(`[ERROR] Failed to add button for user ${userId}: ${errorMessage}`);

    return {
      success: false,
      error: errorMessage,
      userId,
      buttonCount: 0
    };
  }
}

/**
 * Helper function to count total buttons in a layout.
 * 
 * @param {Object} layout - Layout object
 * @returns {number} - Total button count
 */
function countButtons(layout) {
  let count = 0;

  // Count favoritePage buttons (p0)
  if (layout.favoritePage && layout.favoritePage.buttons) {
    count += layout.favoritePage.buttons.length;
  }

  // Count regular page buttons (p1-p50)
  if (layout.pages && Array.isArray(layout.pages)) {
    for (const page of layout.pages) {
      if (page.buttons && Array.isArray(page.buttons)) {
        count += page.buttons.length;
      }
    }
  }

  return count;
}
