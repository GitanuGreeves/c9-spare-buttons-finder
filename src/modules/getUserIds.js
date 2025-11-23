import axios from 'axios';
import { getAuthHeaders } from '../utils/auth.js';

// API endpoint configuration
const API_PROTOCOL = 'https';
const API_REQUEST_URI = 'managementapi.xhoot.com:443';
const API_PATH = '/v1.1/external/apis/users';
const CONTENT_TYPE = 'application/json';

/**
 * Fetches user IDs from usernames via Management API
 * 
 * ====== BUSINESS LOGIC: User ID Lookup ======
 * 
 * This function calls the Management API to convert usernames to user IDs.
 * The API returns only valid users, so we identify invalid usernames by
 * comparing the input list with the response.
 * 
 * @param {Array<string>} usernames - Array of account usernames
 * @returns {Promise<Object>} - Object with validUsers and invalidUsers arrays
 * @returns {Array<Object>} .validUsers - Array of {username, userId} objects
 * @returns {Array<string>} .invalidUsers - Array of invalid usernames
 */
export async function getUserIds(usernames) {
  // Validate input
  if (!Array.isArray(usernames) || usernames.length === 0) {
    throw new Error('getUserIds requires a non-empty array of usernames');
  }

  try {
    // Construct request body
    const requestBody = {
      userNames: usernames
    };

    // Generate authentication headers
    const headers = getAuthHeaders(
      'POST',
      API_PROTOCOL,
      API_REQUEST_URI,
      API_PATH,
      CONTENT_TYPE,
      requestBody
    );

    // Make API request
    const url = `${API_PROTOCOL}://${API_REQUEST_URI}${API_PATH}`;
    
    const response = await axios.post(url, requestBody, { 
      headers,
      timeout: 30000 // 30 second timeout
    });

    // Parse response to extract valid users
    // The API returns an array of user objects with username and userId
    const validUsers = [];
    const responseData = response.data;

    // Handle different possible response formats
    let usersArray = [];
    if (Array.isArray(responseData)) {
      usersArray = responseData;
    } else if (responseData.users && Array.isArray(responseData.users)) {
      usersArray = responseData.users;
    } else if (responseData.data && Array.isArray(responseData.data)) {
      usersArray = responseData.data;
    }

    // Extract username and userId from each user object
    for (const user of usersArray) {
      if (user.userName && user.userId) {
        validUsers.push({
          username: user.userName,
          userId: user.userId
        });
      } else if (user.username && user.userId) {
        // Handle alternate field name
        validUsers.push({
          username: user.username,
          userId: user.userId
        });
      }
    }

    // Identify invalid usernames by comparing input with valid results
    const validUsernames = validUsers.map(u => u.username);
    const invalidUsers = usernames.filter(
      username => !validUsernames.includes(username)
    );

    return {
      validUsers,
      invalidUsers
    };

  } catch (error) {
    // Handle API errors
    if (error.response) {
      // API returned an error response
      const status = error.response.status;
      const message = error.response.data?.message || error.response.statusText;
      const errorData = JSON.stringify(error.response.data, null, 2);
      
      if (status === 401 || status === 403) {
        throw new Error(
          `Authentication failed (${status}): ${message}\n` +
          'Please check your API_KEY and SECRET_KEY in the .env file\n' +
          `Response data: ${errorData}`
        );
      } else if (status === 404) {
        throw new Error(`API endpoint not found: ${API_PROTOCOL}://${API_REQUEST_URI}${API_PATH}`);
      } else {
        throw new Error(`API error (${status}): ${message}\n${errorData}`);
      }
    } else if (error.request) {
      // Request was made but no response received (network error or timeout)
      if (error.code === 'ECONNABORTED') {
        throw new Error(
          'Request timeout: The API did not respond within 30 seconds.\n' +
          'This may indicate network issues or API overload. Please try again.'
        );
      }
      throw new Error(
        'Network error: Could not connect to the API.\n' +
        `Please check your network connection and that ${API_REQUEST_URI} is accessible.`
      );
    } else {
      // Something else went wrong
      throw new Error(`Error fetching user IDs: ${error.message}`);
    }
  }
}

/**
 * ====== END BUSINESS LOGIC ======
 */

// Export as default as well for convenience
export default getUserIds;
