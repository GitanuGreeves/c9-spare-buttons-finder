import axios from 'axios';
import { getAuthHeaders } from '../utils/auth.js';

// API endpoint configuration
const API_PROTOCOL = 'https';
const API_REQUEST_URI = 'managementapi.xhoot.com:443';
const CONTENT_TYPE = 'application/json';

/**
 * Fetches button layout for a single user via Management API
 * 
 * ====== BUSINESS LOGIC: Fetch Button Layout ======
 * 
 * This function retrieves the complete button layout for a specific user.
 * The API returns only programmed buttons - empty slots are omitted from the response.
 * Note: p0 (Favorites page) is never included in the response.
 * 
 * @param {string} userId - The user's unique identifier
 * @returns {Promise<Object>} - Button layout response object with version, userName, lastUpdated, pages
 * @throws {Error} - If API call fails or userId is invalid
 */
export async function getButtonLayout(userId) {
  // Validate input
  if (!userId) {
    throw new Error('getButtonLayout requires a userId');
  }

  try {
    // Construct endpoint path with userId
    const pathUrl = `/external/apis/users/${userId}/traderLayout`;
    
    // Empty request body (required for digest, but not sent in actual request)
    const requestBody = {};

    // Generate authentication headers
    const headers = getAuthHeaders(
      'POST',
      API_PROTOCOL,
      API_REQUEST_URI,
      pathUrl,
      CONTENT_TYPE,
      requestBody
    );

    // Construct full URL
    const url = `${API_PROTOCOL}://${API_REQUEST_URI}${pathUrl}`;
    
    // Make API request
    // Note: We pass an empty object as the body, but the digest was calculated with {}
    const response = await axios.post(url, {}, { 
      headers,
      timeout: 30000 // 30 second timeout
    });

    // Return the full response data
    // Expected structure: { version, userName, lastUpdated, pages: [...] }
    return response.data;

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
          'Please check your API_KEY and SECRET_KEY in the .env file'
        );
      } else if (status === 404) {
        throw new Error(
          `User not found or endpoint not available (${status}).\n` +
          `UserId: ${userId}\n` +
          `This could mean the userId is invalid or the user doesn't exist.`
        );
      } else {
        throw new Error(
          `API error (${status}): ${message}\n` +
          `UserId: ${userId}\n` +
          `Response: ${errorData}`
        );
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
      throw new Error(`Error fetching button layout for user ${userId}: ${error.message}`);
    }
  }
}

/**
 * ====== END BUSINESS LOGIC ======
 */

// Export as default as well for convenience
export default getButtonLayout;
