import { calculateAbsolutePosition } from './calculateAbsolutePosition.js';

/**
 * Formats common spare slots data as an ASCII table.
 * 
 * @param {Object} commonSpareSlots - Object with p0 array and pages object containing spare slot positions
 * @returns {string} - Formatted ASCII table string
 */
export function formatSpareSlotTable(commonSpareSlots) {
  // ====== BUSINESS LOGIC: Validate input ======
  if (!commonSpareSlots || ((!commonSpareSlots.p0 || commonSpareSlots.p0.length === 0) && 
      (!commonSpareSlots.pages || Object.keys(commonSpareSlots.pages).length === 0))) {
    return 'No common spare slots found.';
  }

  // ====== BUSINESS LOGIC: Build table rows ======
  const rows = [];
  const header = '| Page # | Button #s | Absolute Position #s |';
  const separator = '|--------|-----------|----------------------|';

  rows.push(header);
  rows.push(separator);

  // Add p0 row if it has spare slots
  if (commonSpareSlots.p0 && commonSpareSlots.p0.length > 0) {
    const buttonNumbers = commonSpareSlots.p0.join(', ');
    const absolutePositions = 'N/A';
    rows.push(formatRow('p0', buttonNumbers, absolutePositions));
  }

  // Add rows for p1-p50 with consolidation of consecutive pages with identical slots
  if (commonSpareSlots.pages) {
    const pageNumbers = Object.keys(commonSpareSlots.pages)
      .map(Number)
      .sort((a, b) => a - b);

    let i = 0;
    while (i < pageNumbers.length) {
      const currentPageNum = pageNumbers[i];
      const currentPositions = commonSpareSlots.pages[currentPageNum];
      
      if (!currentPositions || currentPositions.length === 0) {
        i++;
        continue;
      }
      
      // Find consecutive pages with identical spare slots
      let endPageNum = currentPageNum;
      for (let j = i + 1; j < pageNumbers.length; j++) {
        const nextPageNum = pageNumbers[j];
        const nextPositions = commonSpareSlots.pages[nextPageNum];
        
        // Check if next page is consecutive and has identical positions
        if (nextPageNum === endPageNum + 1 && 
            arraysEqual(currentPositions, nextPositions)) {
          endPageNum = nextPageNum;
        } else {
          break;
        }
      }
      
      // Format the page range
      let pageRange;
      if (currentPageNum === endPageNum) {
        pageRange = `p${currentPageNum}`;
      } else {
        pageRange = `p${currentPageNum}~p${endPageNum}`;
      }
      
      const buttonNumbers = currentPositions.join(', ');
      
      // Calculate absolute positions for the range
      let absolutePositions;
      if (currentPageNum === endPageNum) {
        // Single page - list all absolute positions
        absolutePositions = currentPositions
          .map(pos => calculateAbsolutePosition(currentPageNum, pos))
          .join(', ');
      } else {
        // Multiple pages - show range for first and last absolute position
        const firstAbsPos = calculateAbsolutePosition(currentPageNum, currentPositions[0]);
        const lastAbsPos = calculateAbsolutePosition(endPageNum, currentPositions[currentPositions.length - 1]);
        absolutePositions = `${firstAbsPos}~${lastAbsPos}`;
      }
      
      rows.push(formatRow(pageRange, buttonNumbers, absolutePositions));
      
      // Skip to next unprocessed page
      i += (endPageNum - currentPageNum + 1);
    }
  }

  return rows.join('\n');
}

/**
 * Helper function to compare two arrays for equality.
 * 
 * @param {Array} arr1 - First array
 * @param {Array} arr2 - Second array
 * @returns {boolean} - True if arrays have identical elements in same order
 */
function arraysEqual(arr1, arr2) {
  if (arr1.length !== arr2.length) return false;
  for (let i = 0; i < arr1.length; i++) {
    if (arr1[i] !== arr2[i]) return false;
  }
  return true;
}

/**
 * Helper function to format a single table row with proper padding.
 * 
 * @param {string} page - Page identifier (e.g., "p0", "p1", "p5~p10")
 * @param {string} buttons - Comma-separated button positions
 * @param {string} absolutePos - Comma-separated absolute positions or range
 * @returns {string} - Formatted row string
 */
function formatRow(page, buttons, absolutePos) {
  // Simple formatting - pad each column appropriately
  const pageCol = page.padEnd(6);
  const buttonCol = buttons.padEnd(9);
  const absCol = absolutePos.padEnd(20);
  
  return `| ${pageCol} | ${buttonCol} | ${absCol} |`;
}
