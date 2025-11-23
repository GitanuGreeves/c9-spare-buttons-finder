import { v4 as uuidv4 } from 'uuid';
import moment from 'moment';
import CryptoJS from 'crypto-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// API credentials from environment variables
const apiKey = process.env.API_KEY;
const secretKey = process.env.SECRET_KEY;

// Constants
const DELIM = '\n';

/**
 * Generates the HMAC SHA512 authentication digest for API requests
 * 
 * ====== BUSINESS LOGIC: Authentication Digest Generation ======
 * 
 * This function creates an HMAC SHA512 signature required by the Management API.
 * The signature is built by concatenating specific request parameters with a newline
 * delimiter, then hashing with the secret key and encoding as Base64.
 * 
 * @param {string} requestMethod - HTTP method (POST, PATCH, etc.)
 * @param {string} protocol - Protocol (https)
 * @param {string} requestURI - Full URI including port (e.g., managementapi.xhoot.com:443)
 * @param {string} pathUrl - API endpoint path (e.g., /v1.1/external/apis/users)
 * @param {string} contentType - Content type (application/json)
 * @param {Object} requestBody - Request payload object
 * @returns {Object} - Object containing digest and timestamp
 */
export function generateDigest(requestMethod, protocol, requestURI, pathUrl, contentType, requestBody) {
  // Validate environment variables
  if (!apiKey || !secretKey) {
    throw new Error('Missing API credentials: API_KEY and SECRET_KEY must be set in .env file');
  }

  try {
    // Generate unique nonce for this request
    const nonce = uuidv4();
    
    // Generate UTC timestamp (using native JavaScript method to match Postman)
    const requestTimeStamp = new Date().toUTCString();
    
    // Initialize HMAC with SHA512 algorithm and secret key
    let hmac = CryptoJS.algo.HMAC.create(CryptoJS.algo.SHA512, secretKey);
    
    // Build the signature string by concatenating values with newline delimiter
    hmac.update(requestMethod);
    hmac.update(DELIM);
    hmac.update(protocol);
    hmac.update(DELIM);
    hmac.update(requestURI);
    hmac.update(DELIM);
    hmac.update(pathUrl);
    hmac.update(DELIM);
    hmac.update(contentType);
    hmac.update(DELIM);
    hmac.update(apiKey);
    hmac.update(DELIM);
    hmac.update(nonce);
    hmac.update(DELIM);
    hmac.update(requestTimeStamp);
    hmac.update(DELIM);
    
    // Convert request body to JSON string
    const bodyJson = JSON.stringify(requestBody);
    hmac.update(bodyJson);
    hmac.update(DELIM);
    
    // Finalize the HMAC and encode as Base64
    let signatureBytes = hmac.finalize();
    hmac.reset();
    signatureBytes = CryptoJS.enc.Base64.stringify(signatureBytes);
    
    // Build final digest string in required format
    const digest = `HmacSHA512 ${apiKey}:${nonce}:${signatureBytes}`;
    
    return {
      digest,
      timestamp: requestTimeStamp
    };
  } catch (error) {
    console.error('Error generating authentication digest:', error);
    throw new Error(`Failed to generate authentication digest: ${error.message}`);
  }
}

/**
 * ====== END BUSINESS LOGIC ======
 */

/**
 * Generates complete authentication headers for API requests
 * 
 * This is a convenience function that calls generateDigest and returns
 * a headers object ready to be used with axios or other HTTP clients.
 * 
 * @param {string} requestMethod - HTTP method (POST, PATCH, etc.)
 * @param {string} protocol - Protocol (https)
 * @param {string} requestURI - Full URI including port
 * @param {string} pathUrl - API endpoint path
 * @param {string} contentType - Content type (default: application/json)
 * @param {Object} requestBody - Request payload object (default: {})
 * @returns {Object} - Headers object for HTTP request
 */
export function getAuthHeaders(requestMethod, protocol, requestURI, pathUrl, contentType = 'application/json', requestBody = {}) {
  const { digest, timestamp } = generateDigest(
    requestMethod,
    protocol,
    requestURI,
    pathUrl,
    contentType,
    requestBody
  );
  
  return {
    'Content-Type': contentType,
    'Authorization': digest,
    'Date': timestamp
  };
}

/**
 * Validates that required environment variables are set
 * 
 * @throws {Error} - If API_KEY or SECRET_KEY are missing
 */
export function validateCredentials() {
  if (!apiKey || !secretKey) {
    throw new Error(
      'Missing API credentials.\n\n' +
      'Please create a .env file in the project root with:\n' +
      'API_KEY=your_api_key_here\n' +
      'SECRET_KEY=your_secret_key_here\n\n' +
      'You can copy .env.example as a template.'
    );
  }
}
