/**
 * Parses comma-separated group ID input string and validates format
 * 
 * @param {string} input - Raw input string with comma-separated group IDs
 * @returns {Object} - Object with valid and invalid arrays
 * @returns {Array<number>} .valid - Array of valid group IDs (numbers)
 * @returns {Array<string>} .invalid - Array of invalid entries
 */
export function parseGroupIdInput(input) {
  // Trim whitespace
  const trimmed = input.trim();
  
  // Check for empty input
  if (!trimmed) {
    return {
      valid: [],
      invalid: []
    };
  }
  
  // Split by comma
  const entries = trimmed.split(',');
  
  const valid = [];
  const invalid = [];
  
  for (const entry of entries) {
    const cleaned = entry.trim();
    
    // Skip empty entries
    if (!cleaned) {
      continue;
    }
    
    // Try to parse as number
    const num = parseInt(cleaned, 10);
    
    // Validate: must be a positive integer
    if (isNaN(num) || num <= 0 || !Number.isInteger(num) || cleaned !== num.toString()) {
      invalid.push(cleaned);
    } else {
      valid.push(num);
    }
  }
  
  return {
    valid,
    invalid
  };
}

export default parseGroupIdInput;
