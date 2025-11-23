import axios from 'axios';
import { getAuthHeaders } from '../utils/auth.js';

// API endpoint configuration
const API_PROTOCOL = 'https';
const API_REQUEST_URI = 'managementapi.xhoot.com:443';
const API_PATH = '/v1.1/external/apis/groups';
const CONTENT_TYPE = 'application/json';

/**
 * Fetches group metadata and extracts userIds from groupIds via Management API
 * 
 * ====== BUSINESS LOGIC: Group User Lookup ======
 * 
 * This function calls the Management API to retrieve group information,
 * including the list of userIds belonging to each group.
 * 
 * @param {Array<number>} groupIds - Array of group IDs
 * @returns {Promise<Object>} - Object with userIds array and group metadata
 * @returns {Array<number>} .userIds - Combined array of unique userIds from all groups
 * @returns {Array<Object>} .groups - Array of group metadata objects
 */
export async function getGroupUsers(groupIds) {
  // Validate input
  if (!Array.isArray(groupIds) || groupIds.length === 0) {
    throw new Error('getGroupUsers requires a non-empty array of group IDs');
  }

  // Validate all groupIds are numbers
  for (const id of groupIds) {
    if (typeof id !== 'number' || isNaN(id)) {
      throw new Error(`Invalid group ID: ${id}. Group IDs must be numbers.`);
    }
  }

  try {
    // Construct request body
    const requestBody = {
      groupIds: groupIds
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

    // Parse response to extract userIds
    const responseData = response.data;
    
    if (!responseData.groups || !Array.isArray(responseData.groups)) {
      throw new Error('Unexpected response format: missing groups array');
    }

    // Collect all userIds from all groups
    const allUserIds = new Set(); // Use Set to automatically handle duplicates
    const groupsMetadata = [];

    for (const group of responseData.groups) {
      if (group.userIds && Array.isArray(group.userIds)) {
        // Add all userIds from this group
        group.userIds.forEach(userId => allUserIds.add(userId));
        
        // Store group metadata
        groupsMetadata.push({
          groupId: group.groupId,
          groupName: group.groupName,
          userCount: group.userIds.length
        });
      }
    }

    // Convert Set to Array
    const uniqueUserIds = Array.from(allUserIds);

    // Identify any groupIds that weren't found in the response
    const returnedGroupIds = responseData.groups.map(g => g.groupId);
    const invalidGroupIds = groupIds.filter(id => !returnedGroupIds.includes(id));

    return {
      userIds: uniqueUserIds,
      groups: groupsMetadata,
      invalidGroupIds: invalidGroupIds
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
      throw new Error(`Error fetching group users: ${error.message}`);
    }
  }
}

/**
 * ====== END BUSINESS LOGIC ======
 */

// Export as default as well for convenience
export default getGroupUsers;
