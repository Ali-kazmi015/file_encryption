/**
 * Local Storage Manager - Replaces Firebase Storage
 * Stores encrypted files in browser's IndexedDB or localStorage
 */

class LocalStorageManager {
    constructor() {
        this.dbName = 'SecureFileEncrypterDB';
        this.storeName = 'encryptedFiles';
        this.db = null;
        this.initDB();
    }

    // Initialize IndexedDB
    async initDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);
            
            request.onerror = () => reject('Failed to open database');
            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName, { keyPath: 'id' });
                }
            };
        });
    }

    // Store encrypted file
   // Store encrypted file
async uploadFile(userId, filename, encryptedBlob) {
    return new Promise(async (resolve, reject) => {
        if (!this.db) await this.initDB();
        
        const arrayBuffer = await encryptedBlob.arrayBuffer();
        
        const transaction = this.db.transaction([this.storeName], 'readwrite');
        const store = transaction.objectStore(this.storeName);
        
        // Generate unique ID with Google prefix
        const fileId = userId.startsWith('google_') ? 
            `${userId}_${filename}_${Date.now()}` :
            `${userId}_${filename}`;
        
        const fileData = {
            id: fileId,
            userId: userId,
            filename: filename,
            originalName: filename.replace('.enc', ''),
            data: arrayBuffer,
            uploadedAt: new Date().toISOString(),
            size: arrayBuffer.byteLength,
            isGoogleUser: userId.startsWith('google_')
        };
        
        const request = store.put(fileData);
        
        request.onsuccess = () => resolve(fileData);
        request.onerror = () => reject('Failed to save file');
    });
}

// Get all files for a user
async getUserFiles(userId) {
    return new Promise(async (resolve, reject) => {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction([this.storeName], 'readonly');
        const store = transaction.objectStore(this.storeName);
        const request = store.getAll();
        
        request.onsuccess = () => {
            const allFiles = request.result;
            const userFiles = allFiles.filter(file => file.userId === userId);
            resolve(userFiles);
        };
        
        request.onerror = () => reject('Failed to fetch files');
    });
}
    // Get all files for a user
    async getUserFiles(userId) {
        return new Promise(async (resolve, reject) => {
            if (!this.db) await this.initDB();
            
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.getAll();
            
            request.onsuccess = () => {
                const allFiles = request.result;
                const userFiles = allFiles.filter(file => file.userId === userId);
                resolve(userFiles);
            };
            
            request.onerror = () => reject('Failed to fetch files');
        });
    }

    // Get single file
    async getFile(fileId) {
        return new Promise(async (resolve, reject) => {
            if (!this.db) await this.initDB();
            
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(fileId);
            
            request.onsuccess = () => {
                if (request.result) {
                    // Convert ArrayBuffer back to Blob
                    const blob = new Blob([request.result.data], { type: 'application/octet-stream' });
                    resolve({
                        ...request.result,
                        blob: blob
                    });
                } else {
                    reject('File not found');
                }
            };
            
            request.onerror = () => reject('Failed to fetch file');
        });
    }

    // Delete file
    async deleteFile(fileId) {
        return new Promise(async (resolve, reject) => {
            if (!this.db) await this.initDB();
            
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(fileId);
            
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject('Failed to delete file');
        });
    }

    // Clear all data (for testing/reset)
    async clearAll() {
        return new Promise(async (resolve, reject) => {
            if (!this.db) await this.initDB();
            
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.clear();
            
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject('Failed to clear storage');
        });
    }
}

// Create singleton instance
const storageManager = new LocalStorageManager();

// Export for use in other modules
export { storageManager };