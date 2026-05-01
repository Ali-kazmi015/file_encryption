/**
 * File Encryption Module
 * Uses Web Crypto API to encrypt files with PBKDF2 + AES-GCM
 */

import { arrayBufferToBase64, base64ToArrayBuffer } from './utils.js';

/**
 * Derives a cryptographic key from a password using PBKDF2
 * @param {string} password - User-provided password
 * @param {ArrayBuffer} salt - Random salt
 * @returns {Promise<CryptoKey>} Derived AES-GCM key
 */
async function deriveKey(password, salt) {
    // Convert password to ArrayBuffer
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);
    
    // Import password as raw key material
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
    );
    
    // Derive key using PBKDF2 with 200,000 iterations
    return await crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt,
            iterations: 200000,
            hash: 'SHA-256'
        },
        keyMaterial,
        {
            name: 'AES-GCM',
            length: 256
        },
        false,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts a file using AES-GCM with a password-derived key
 * @param {File} file - The file to encrypt
 * @param {string} password - Encryption password
 * @returns {Promise<Blob>} Encrypted blob containing salt + iv + ciphertext
 * @throws {Error} If encryption fails
 */
export async function encryptFile(file, password) {
    try {
        // Validate inputs
        if (!password || password.length < 1) {
            throw new Error('Password is required');
        }
        
        // Read file as ArrayBuffer
        const fileBuffer = await file.arrayBuffer();
        
        // Generate random salt (16 bytes) and IV (12 bytes)
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        
        // Derive encryption key from password
        const key = await deriveKey(password, salt);
        
        // Encrypt the file data
        const ciphertext = await crypto.subtle.encrypt(
            {
                name: 'AES-GCM',
                iv: iv
            },
            key,
            fileBuffer
        );
        
        // Combine salt + iv + ciphertext into single ArrayBuffer
        const combined = new Uint8Array(
            salt.byteLength + iv.byteLength + ciphertext.byteLength
        );
        
        combined.set(new Uint8Array(salt), 0);
        combined.set(new Uint8Array(iv), salt.byteLength);
        combined.set(new Uint8Array(ciphertext), salt.byteLength + iv.byteLength);
        
        // Return as Blob for easy upload
        return new Blob([combined], { type: 'application/octet-stream' });
        
    } catch (error) {
        console.error('Encryption error:', error);
        throw new Error(`Encryption failed: ${error.message}`);
    }
}

/**
 * Validates encryption password strength
 * @param {string} password - Password to validate
 * @returns {Object} Validation result with isValid and message
 */
export function validatePassword(password) {
    if (!password || password.length < 6) {
        return {
            isValid: false,
            message: 'Password must be at least 6 characters long'
        };
    }
    
    if (password.length > 128) {
        return {
            isValid: false,
            message: 'Password too long (max 128 characters)'
        };
    }
    
    return {
        isValid: true,
        message: 'Password is strong enough'
    };
}

/**
 * Helper function to get encryption metadata (for UI display)
 * @returns {Object} Encryption algorithm details
 */
export function getEncryptionInfo() {
    return {
        algorithm: 'AES-GCM 256-bit',
        keyDerivation: 'PBKDF2 with SHA-256',
        iterations: 200000,
        saltSize: '16 bytes',
        ivSize: '12 bytes',
        securityLevel: 'Military-grade'
    };
}