/**
 * File Decryption Module
 * Uses Web Crypto API to decrypt files with PBKDF2 + AES-GCM
 */

import { arrayBufferToBase64, base64ToArrayBuffer } from './utils.js';

/**
 * Derives a cryptographic key from a password using PBKDF2
 * @param {string} password - User-provided password
 * @param {ArrayBuffer} salt - Salt used during encryption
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
 * Decrypts an encrypted blob using AES-GCM with a password-derived key
 * @param {Blob} encryptedBlob - Encrypted blob containing salt + iv + ciphertext
 * @param {string} password - Decryption password
 * @returns {Promise<Blob>} Decrypted file as Blob
 * @throws {Error} If decryption fails (wrong password or corrupted file)
 */
export async function decryptFile(encryptedBlob, password) {
    try {
        // Validate inputs
        if (!password || password.length < 1) {
            throw new Error('Password is required');
        }
        
        // Read encrypted blob as ArrayBuffer
        const encryptedBuffer = await encryptedBlob.arrayBuffer();
        const encryptedArray = new Uint8Array(encryptedBuffer);
        
        // Check minimum size (salt + iv)
        if (encryptedArray.length < 28) { // 16 bytes salt + 12 bytes iv
            throw new Error('File too small to be a valid encrypted file');
        }
        
        // Extract salt (first 16 bytes), iv (next 12 bytes), and ciphertext (rest)
        const salt = encryptedArray.slice(0, 16);
        const iv = encryptedArray.slice(16, 28);
        const ciphertext = encryptedArray.slice(28);
        
        // Derive encryption key from password and salt
        const key = await deriveKey(password, salt);
        
        // Decrypt the ciphertext
        const plaintext = await crypto.subtle.decrypt(
            {
                name: 'AES-GCM',
                iv: iv
            },
            key,
            ciphertext
        );
        
        // Return decrypted data as Blob
        return new Blob([plaintext]);
        
    } catch (error) {
        console.error('Decryption error:', error);
        
        // Provide user-friendly error messages
        if (error.name === 'OperationError') {
            throw new Error('Wrong password or corrupted file. Please check your password and try again.');
        }
        
        if (error.message.includes('too small')) {
            throw new Error('Invalid encrypted file format. The file may be corrupted.');
        }
        
        throw new Error(`Decryption failed: ${error.message}`);
    }
}

/**
 * Extracts metadata from encrypted file without decrypting
 * @param {Blob} encryptedBlob - Encrypted blob
 * @returns {Promise<Object>} File metadata
 */
export async function getEncryptedFileInfo(encryptedBlob) {
    try {
        const buffer = await encryptedBlob.arrayBuffer();
        const array = new Uint8Array(buffer);
        
        if (array.length < 28) {
            return { isValid: false, size: array.length };
        }
        
        const salt = array.slice(0, 16);
        const iv = array.slice(16, 28);
        const ciphertextSize = array.length - 28;
        
        return {
            isValid: true,
            totalSize: array.length,
            saltSize: salt.length,
            ivSize: iv.length,
            ciphertextSize: ciphertextSize,
            overhead: 28, // salt + iv
            originalSizeEstimate: ciphertextSize - 16 // AES-GCM auth tag is 16 bytes
        };
    } catch (error) {
        return { isValid: false, error: error.message };
    }
}