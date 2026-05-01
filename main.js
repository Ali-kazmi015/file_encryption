/**
 * Main Application Module - WORKING VERSION
 * Includes all fixes for upload button and authentication
 */

import { authManager } from './auth-manager.js';
import { storageManager } from './storage.js';
import { encryptFile } from './encrypt.js';
import { decryptFile } from './decrypt.js';
import { 
    formatFileSize, 
    getFilenameWithoutExtension, 
    downloadBlob 
} from './utils.js';

// Get all DOM elements
const elements = {
    googleLoginBtn: document.getElementById('google-login-btn'),
    demoLoginBtn: document.getElementById('demo-login-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    userInfo: document.getElementById('user-info'),
    userName: document.getElementById('user-name'),
    userEmail: document.getElementById('user-email'),
    userPhoto: document.getElementById('user-photo'),
    uploadSection: document.getElementById('upload-section'),
    filesSection: document.getElementById('files-section'),
    fileInput: document.getElementById('file-input'),
    passwordInput: document.getElementById('password-input'),
    filenameInput: document.getElementById('filename-input'),
    uploadBtn: document.getElementById('upload-btn'),
    uploadProgress: document.getElementById('upload-progress'),
    progressFill: document.querySelector('.progress-fill'),
    progressText: document.querySelector('.progress-text'),
    filesList: document.getElementById('files-list'),
    refreshBtn: document.getElementById('refresh-btn'),
    passwordModal: document.getElementById('password-modal'),
    modalFilename: document.getElementById('modal-filename'),
    modalPassword: document.getElementById('modal-password'),
    modalDecrypt: document.getElementById('modal-decrypt'),
    modalCancel: document.getElementById('modal-cancel'),
    modalError: document.getElementById('modal-error')
};

// State
let currentUser = null;
let currentFile = null;
let selectedFile = null;
let files = [];

// Debug logging
console.log('=== APP STARTING ===');
console.log('Elements found:', Object.keys(elements).filter(key => elements[key]));

// Initialize
function init() {
    console.log('App initialization started');
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup auth listener
    authManager.onAuthStateChanged(updateUIForUser);
    
    // Check initial auth state
    const user = authManager.getCurrentUser();
    if (user) {
        console.log('User already logged in:', user.email);
        updateUIForUser(user);
    } else {
        console.log('No user logged in');
        updateUIForUser(null);
    }
    
    console.log('App initialization complete');
}

// Set up all event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Login buttons
    if (elements.googleLoginBtn) {
        console.log('Google login button found');
        elements.googleLoginBtn.addEventListener('click', handleGoogleLogin);
    } else {
        console.error('Google login button NOT FOUND');
    }
    
    if (elements.demoLoginBtn) {
        console.log('Demo login button found');
        elements.demoLoginBtn.addEventListener('click', handleDemoLogin);
    } else {
        console.error('Demo login button NOT FOUND');
    }
    
    // Logout button
    if (elements.logoutBtn) {
        elements.logoutBtn.addEventListener('click', handleLogout);
    }
    
    // File input
    if (elements.fileInput) {
        elements.fileInput.addEventListener('change', handleFileSelect);
    }
    
    // Password input - multiple events for reliability
    if (elements.passwordInput) {
        elements.passwordInput.addEventListener('input', () => {
            console.log('Password input changed, length:', elements.passwordInput.value.length);
            setTimeout(validateUploadForm, 10);
        });
        elements.passwordInput.addEventListener('keyup', validateUploadForm);
        elements.passwordInput.addEventListener('change', validateUploadForm);
    }
    
    // Upload button
    if (elements.uploadBtn) {
        elements.uploadBtn.addEventListener('click', handleUpload);
        console.log('Upload button event listener added');
    }
    
    // Refresh button
    if (elements.refreshBtn) {
        elements.refreshBtn.addEventListener('click', loadUserFiles);
    }
    
    // Modal buttons
    if (elements.modalDecrypt) {
        elements.modalDecrypt.addEventListener('click', handleDecrypt);
    }
    
    if (elements.modalCancel) {
        elements.modalCancel.addEventListener('click', hideModal);
    }
    
    // Modal outside click
    if (elements.passwordModal) {
        elements.passwordModal.addEventListener('click', (e) => {
            if (e.target === elements.passwordModal) {
                hideModal();
            }
        });
    }
    
    console.log('Event listeners setup complete');
}

// Handle Google login
async function handleGoogleLogin() {
    console.log('Google login clicked');
    try {
        await authManager.signInWithGoogle();
    } catch (error) {
        console.error('Google login error:', error);
        showMessage('Google login failed: ' + error.message, 'error');
    }
}

// Handle Demo login
async function handleDemoLogin() {
    console.log('Demo login clicked');
    try {
        await authManager.signInWithDemo();
    } catch (error) {
        console.error('Demo login error:', error);
        showMessage('Demo login failed: ' + error.message, 'error');
    }
}

// Handle logout
async function handleLogout() {
    console.log('Logout clicked');
    try {
        await authManager.signOut();
    } catch (error) {
        console.error('Logout error:', error);
        showMessage('Logout failed: ' + error.message, 'error');
    }
}

// Update UI based on user state
function updateUIForUser(user) {
    console.log('updateUIForUser called with:', user ? user.email : 'null');
    
    if (user) {
        currentUser = user;
        
        console.log('Showing UI for user:', user.email);
        
        // Update user info display
        if (elements.userName) elements.userName.textContent = user.displayName || 'User';
        if (elements.userEmail) elements.userEmail.textContent = user.email + (user.isDemo ? ' (Demo)' : '');
        
        if (elements.userPhoto && user.photoURL) {
            elements.userPhoto.src = user.photoURL;
            elements.userPhoto.style.display = 'block';
        } else if (elements.userPhoto) {
            elements.userPhoto.style.display = 'none';
        }
        
        // Show UI elements
        if (elements.userInfo) elements.userInfo.classList.remove('hidden');
        if (elements.googleLoginBtn) elements.googleLoginBtn.classList.add('hidden');
        if (elements.demoLoginBtn) elements.demoLoginBtn.classList.add('hidden');
        if (elements.uploadSection) elements.uploadSection.classList.remove('hidden');
        if (elements.filesSection) elements.filesSection.classList.remove('hidden');
        
        // Load user's files
        loadUserFiles();
        
    } else {
        // No user - reset UI
        console.log('No user, resetting UI');
        currentUser = null;
        
        if (elements.userInfo) elements.userInfo.classList.add('hidden');
        if (elements.googleLoginBtn) elements.googleLoginBtn.classList.remove('hidden');
        if (elements.demoLoginBtn) elements.demoLoginBtn.classList.remove('hidden');
        if (elements.uploadSection) elements.uploadSection.classList.add('hidden');
        if (elements.filesSection) elements.filesSection.classList.add('hidden');
        
        if (elements.filesList) {
            elements.filesList.innerHTML = '<p class="empty-message">Please sign in to view files.</p>';
        }
        
        // Reset upload form
        resetUploadForm();
    }
}

// Handle file selection
function handleFileSelect(e) {
    console.log('File select event:', e.target.files.length, 'files');
    
    selectedFile = e.target.files[0];
    
    if (!selectedFile) {
        console.log('No file selected');
        document.getElementById('file-info').textContent = 'No file chosen';
        validateUploadForm();
        return;
    }
    
    console.log('Selected file:', selectedFile.name, selectedFile.size, 'bytes');
    
    // Update file info display
    const fileInfo = document.getElementById('file-info');
    if (fileInfo) {
        fileInfo.textContent = `${selectedFile.name} (${formatFileSize(selectedFile.size)})`;
        fileInfo.style.color = '#2d3748';
    }
    
    // Set default filename
    if (elements.filenameInput && !elements.filenameInput.value.trim()) {
        const nameWithoutExt = getFilenameWithoutExtension(selectedFile.name);
        elements.filenameInput.value = nameWithoutExt;
        console.log('Set filename to:', nameWithoutExt);
    }
    
    // Validate form
    validateUploadForm();
}

// Validate upload form
function validateUploadForm() {
    try {
        console.log('validateUploadForm called');
        
        // Check if we have a file
        const hasFile = selectedFile && selectedFile instanceof File;
        console.log('Has file:', hasFile, selectedFile ? selectedFile.name : 'none');
        
        // Check if we have a password
        const password = elements.passwordInput?.value || '';
        const hasPassword = password.trim().length > 0;
        console.log('Has password:', hasPassword, 'length:', password.length);
        
        // Determine if button should be enabled
        const shouldEnable = hasFile && hasPassword;
        console.log('Should enable button:', shouldEnable);
        
        // Update button state
        if (elements.uploadBtn) {
            elements.uploadBtn.disabled = !shouldEnable;
            
            // Visual feedback
            if (shouldEnable) {
                elements.uploadBtn.style.opacity = '1';
                elements.uploadBtn.style.cursor = 'pointer';
                elements.uploadBtn.title = 'Click to encrypt and upload';
            } else {
                elements.uploadBtn.style.opacity = '0.6';
                elements.uploadBtn.style.cursor = 'not-allowed';
                
                if (!hasFile) {
                    elements.uploadBtn.title = 'Please select a file first';
                } else if (!hasPassword) {
                    elements.uploadBtn.title = 'Please enter an encryption password';
                }
            }
            
            console.log('Button state updated, disabled:', elements.uploadBtn.disabled);
        }
        
        return shouldEnable;
        
    } catch (error) {
        console.error('Error in validateUploadForm:', error);
        return false;
    }
}

// Handle upload
async function handleUpload() {
    console.log('=== UPLOAD STARTED ===');
    
    if (!currentUser) {
        showMessage('Please log in first', 'error');
        return;
    }
    
    if (!selectedFile) {
        showMessage('Please select a file first', 'error');
        return;
    }
    
    const password = elements.passwordInput?.value || '';
    if (!password.trim()) {
        showMessage('Please enter an encryption password', 'error');
        return;
    }
    
    try {
        // Update UI
        elements.uploadBtn.disabled = true;
        showProgress();
        
        // Determine filename
        let filename = elements.filenameInput?.value.trim() || '';
        if (!filename) {
            filename = getFilenameWithoutExtension(selectedFile.name);
        }
        const storageName = `${filename}.enc`;
        
        console.log('Starting encryption for:', selectedFile.name);
        elements.progressText.textContent = 'Encrypting...';
        updateProgress(25);
        
        // Encrypt the file
        const encryptedBlob = await encryptFile(selectedFile, password);
        console.log('Encryption complete, blob size:', encryptedBlob.size);
        
        // Save to storage
        elements.progressText.textContent = 'Saving...';
        updateProgress(50);
        
        await storageManager.uploadFile(currentUser.uid, storageName, encryptedBlob);
        
        updateProgress(100);
        elements.progressText.textContent = 'Complete!';
        
        // Success
        setTimeout(() => {
            hideProgress();
            showMessage(`"${selectedFile.name}" encrypted and saved!`, 'success');
            resetUploadForm();
            loadUserFiles();
        }, 1000);
        
    } catch (error) {
        console.error('Upload error:', error);
        hideProgress();
        showMessage('Upload failed: ' + error.message, 'error');
        if (elements.uploadBtn) {
            elements.uploadBtn.disabled = false;
        }
    }
}

// Load user files
async function loadUserFiles() {
    if (!currentUser) {
        console.log('Cannot load files: no user');
        return;
    }
    
    console.log('Loading files for user:', currentUser.uid);
    
    try {
        if (elements.filesList) {
            elements.filesList.innerHTML = '<p>Loading files...</p>';
        }
        
        const userFiles = await storageManager.getUserFiles(currentUser.uid);
        files = userFiles;
        
        console.log('Files loaded:', userFiles.length);
        
        if (userFiles.length === 0) {
            if (elements.filesList) {
                elements.filesList.innerHTML = '<p class="empty-message">No files uploaded yet.</p>';
            }
            return;
        }
        
        // Display files
        if (elements.filesList) {
            elements.filesList.innerHTML = '';
            userFiles.forEach((file, index) => {
                const div = document.createElement('div');
                div.className = 'file-item';
                const displayName = file.originalName || file.filename.replace('.enc', '');
                
                div.innerHTML = `
                    <div class="file-info-column">
                        <div class="file-name">${displayName}</div>
                        <div class="file-size">${formatFileSize(file.size)} • Encrypted</div>
                    </div>
                    <div class="file-actions">
                        <button class="btn btn-primary download-btn">
                            <span class="btn-icon">⬇️</span> Download
                        </button>
                        <button class="btn delete-btn delete-file-btn">
                            <span class="btn-icon">🗑️</span> Delete
                        </button>
                    </div>
                `;
                
                div.querySelector('.download-btn').addEventListener('click', () => 
                    showDecryptModal(file, displayName));
                div.querySelector('.delete-file-btn').addEventListener('click', () => 
                    deleteFile(file, displayName));
                
                elements.filesList.appendChild(div);
            });
        }
        
    } catch (error) {
        console.error('Load files error:', error);
        if (elements.filesList) {
            elements.filesList.innerHTML = '<p class="error-message">Error loading files</p>';
        }
    }
}

// Show decrypt modal
function showDecryptModal(file, displayName) {
    currentFile = file;
    if (elements.modalFilename) {
        elements.modalFilename.textContent = displayName;
    }
    if (elements.modalPassword) {
        elements.modalPassword.value = '';
    }
    if (elements.modalError) {
        elements.modalError.classList.add('hidden');
    }
    if (elements.passwordModal) {
        elements.passwordModal.classList.remove('hidden');
    }
    if (elements.modalPassword) {
        elements.modalPassword.focus();
    }
}

// Hide modal
function hideModal() {
    if (elements.passwordModal) {
        elements.passwordModal.classList.add('hidden');
    }
    currentFile = null;
    if (elements.modalPassword) {
        elements.modalPassword.value = '';
    }
}

// Handle decrypt
// Handle decrypt - FIXED VERSION with file type preservation
async function handleDecrypt() {
    if (!currentFile) return;
    
    try {
        const password = elements.modalPassword?.value || '';
        if (!password) {
            if (elements.modalError) {
                elements.modalError.textContent = 'Enter password';
                elements.modalError.classList.remove('hidden');
            }
            return;
        }
        
        if (elements.modalDecrypt) {
            elements.modalDecrypt.disabled = true;
            elements.modalDecrypt.textContent = 'Decrypting...';
        }
        
        console.log('Starting decryption for:', currentFile.filename);
        
        // Get file data from storage
        const fileData = await storageManager.getFile(currentFile.id);
        const decryptedBlob = await decryptFile(fileData.blob, password);
        
        // Get the original filename (displayed in modal)
        let originalName = elements.modalFilename?.textContent || 'decrypted_file';
        
        // If we have stored original name in fileData, use it
        if (fileData.originalName) {
            originalName = fileData.originalName;
        }
        
        console.log('Original filename:', originalName);
        
        // MAP FILE EXTENSIONS TO MIME TYPES
        const getMimeType = (filename) => {
            const extension = filename.split('.').pop().toLowerCase();
            
            const mimeMap = {
                // Documents
                'pdf': 'application/pdf',
                'doc': 'application/msword',
                'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'txt': 'text/plain',
                'rtf': 'application/rtf',
                
                // Images
                'jpg': 'image/jpeg',
                'jpeg': 'image/jpeg',
                'png': 'image/png',
                'gif': 'image/gif',
                'bmp': 'image/bmp',
                'webp': 'image/webp',
                
                // Spreadsheets
                'xls': 'application/vnd.ms-excel',
                'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'csv': 'text/csv',
                
                // Presentations
                'ppt': 'application/vnd.ms-powerpoint',
                'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                
                // Archives
                'zip': 'application/zip',
                'rar': 'application/x-rar-compressed',
                
                // Audio/Video
                'mp3': 'audio/mpeg',
                'mp4': 'video/mp4',
                'wav': 'audio/wav',
                'avi': 'video/x-msvideo'
            };
            
            return mimeMap[extension] || 'application/octet-stream';
        };
        
        // Create a proper File object with correct MIME type
        const mimeType = getMimeType(originalName);
        const properFile = new File([decryptedBlob], originalName, { type: mimeType });
        
        console.log('Created File object:', {
            name: properFile.name,
            type: properFile.type,
            size: properFile.size
        });
        
        // Download the file
        const url = URL.createObjectURL(properFile);
        const a = document.createElement('a');
        a.href = url;
        a.download = properFile.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        hideModal();
        showMessage(`"${originalName}" downloaded successfully!`, 'success');
        
    } catch (error) {
        console.error('Decryption error:', error);
        if (elements.modalError) {
            elements.modalError.textContent = error.message || 'Wrong password or corrupted file';
            modalError.classList.remove('hidden');
        }
    } finally {
        if (elements.modalDecrypt) {
            elements.modalDecrypt.disabled = false;
            elements.modalDecrypt.innerHTML = '<span class="btn-icon">🔓</span> Decrypt & Download';
        }
    }
}

// Delete file
async function deleteFile(file, fileName) {
    if (!confirm(`Delete "${fileName}"? This cannot be undone.`)) return;
    
    try {
        await storageManager.deleteFile(file.id);
        showMessage('File deleted', 'success');
        loadUserFiles();
    } catch (error) {
        console.error('Delete error:', error);
        showMessage('Delete failed', 'error');
    }
}

// Reset upload form
function resetUploadForm() {
    if (elements.fileInput) elements.fileInput.value = '';
    if (elements.passwordInput) elements.passwordInput.value = '';
    if (elements.filenameInput) elements.filenameInput.value = '';
    selectedFile = null;
    
    const fileInfo = document.getElementById('file-info');
    if (fileInfo) fileInfo.textContent = '';
    
    validateUploadForm();
}

// Progress functions
function showProgress() {
    if (elements.uploadProgress) {
        elements.uploadProgress.classList.remove('hidden');
    }
}

function hideProgress() {
    if (elements.uploadProgress) {
        elements.uploadProgress.classList.add('hidden');
    }
    updateProgress(0);
}

function updateProgress(pct) {
    if (elements.progressFill) {
        elements.progressFill.style.width = pct + '%';
    }
}

// Show message
function showMessage(text, type) {
    const div = document.createElement('div');
    div.textContent = text;
    div.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        background: ${type === 'success' ? '#38a169' : type === 'error' ? '#c53030' : '#4299e1'};
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(div);
    
    setTimeout(() => {
        div.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (div.parentNode) {
                div.remove();
            }
        }, 300);
    }, 3000);
}

// Add CSS animations if not already present
if (!document.querySelector('#app-animations')) {
    const style = document.createElement('style');
    style.id = 'app-animations';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}

// Start app when ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    // DOM already loaded
    setTimeout(init, 100);
}

// Make functions available globally for debugging
window.debugApp = {
    validateUploadForm,
    handleUpload,
    loadUserFiles,
    currentUser: () => currentUser,
    selectedFile: () => selectedFile,
    elements: () => elements
};