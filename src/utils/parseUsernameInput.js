/**
 * Parses comma-separated username input and returns clean array of usernames.
 * Also validates username format according to platform rules.
 * 
 * Username rules:
 * - Only lowercase alphanumeric characters (a-z, 0-9)
 * - Must start with a letter (not a number)
 * - No special characters allowed
 * 
 * @param {string} input - Raw input string with comma-separated usernames
 * @returns {Object} - { valid: Array<string>, invalid: Array<string> }
 */
export function parseUsernameInput(input) {
  // Validate input
  if (!input || typeof input !== 'string') {
    return { valid: [], invalid: [] };
  }

  // Split by comma, trim whitespace, and filter out empty strings
  const usernames = input
    .split(',')
    .map(username => username.trim())
    .filter(username => username.length > 0);

  const valid = [];
  const invalid = [];

  // Validate each username
  for (const username of usernames) {
    if (isValidUsername(username)) {
      valid.push(username);
    } else {
      invalid.push(username);
    }
  }

  return { valid, invalid };
}

/**
 * Validates a username against platform rules.
 * 
 * @param {string} username - Username to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function isValidUsername(username) {
  if (!username || username.length === 0) {
    return false;
  }

  // Must start with a letter (a-z)
  if (!/^[a-z]/.test(username)) {
    return false;
  }

  // Must contain only lowercase alphanumeric characters
  if (!/^[a-z0-9]+$/.test(username)) {
    return false;
  }

  return true;
}

export default parseUsernameInput;
