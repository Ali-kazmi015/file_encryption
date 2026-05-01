/**
 * Unified Authentication Manager
 * Supports both Google OAuth and Demo accounts
 */

import { googleAuth } from './google-auth.js';

class UnifiedAuthManager {
    constructor() {
        this.currentUser = null;
        this.authCallbacks = [];
        this.isGoogleAvailable = false;
        this.checkGoogleAvailability();
    }

    // Check if Google auth is available
    checkGoogleAvailability() {
        // Check if client ID is set (not the placeholder)
        const hasRealClientId = googleAuth.clientId && 
                               !googleAuth.clientId.includes('YOUR_CLIENT_ID_HERE');
        this.isGoogleAvailable = hasRealClientId;
        
        console.log('Google auth available:', this.isGoogleAvailable);
        
        // Restore session if available
        this.restoreSession();
    }

    // Sign in with Google
    async signInWithGoogle() {
        if (!this.isGoogleAvailable) {
            throw new Error('Google authentication is not configured. Please use demo account or configure Google OAuth.');
        }
        
        try {
            // This will trigger the Google OAuth flow
            googleAuth.signInWithGoogle();
            
            // Listen for auth changes from Google auth
            googleAuth.onAuthStateChanged((user) => {
                if (user) {
                    this.currentUser = user;
                    this.saveSession();
                    this.notifyAuthChange();
                }
            });
            
        } catch (error) {
            console.error('Google sign in error:', error);
            throw error;
        }
    }

    // Sign in with demo account
    async signInWithDemo() {
        const demoUser = {
            uid: 'demo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            email: 'demo.user@example.com',
            displayName: 'Demo User',
            photoURL: '',
            isDemo: true,
            loginTime: new Date().toISOString()
        };

        this.currentUser = demoUser;
        this.saveSession();
        this.notifyAuthChange();
        
        return demoUser;
    }

    // Sign out
    async signOut() {
        if (this.currentUser?.isGoogleUser) {
            await googleAuth.signOut();
        }
        
        this.clearSession();
    }

    // Save session
    saveSession() {
        if (this.currentUser) {
            localStorage.setItem('auth_session', JSON.stringify(this.currentUser));
        }
    }

    // Restore session
    restoreSession() {
        try {
            const sessionJson = localStorage.getItem('auth_session');
            if (sessionJson) {
                this.currentUser = JSON.parse(sessionJson);
                this.notifyAuthChange();
            }
        } catch (error) {
            console.warn('Failed to restore session:', error);
            this.clearSession();
        }
    }

    // Clear session
    clearSession() {
        this.currentUser = null;
        localStorage.removeItem('auth_session');
        this.notifyAuthChange();
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!this.currentUser;
    }

    // Auth state listener
    onAuthStateChanged(callback) {
        this.authCallbacks.push(callback);
        callback(this.currentUser); // Call immediately
        
        return () => {
            this.authCallbacks = this.authCallbacks.filter(cb => cb !== callback);
        };
    }

    // Notify auth change
    notifyAuthChange() {
        this.authCallbacks.forEach(callback => {
            try {
                callback(this.currentUser);
            } catch (error) {
                console.error('Auth callback error:', error);
            }
        });
    }

    // Check if Google auth is configured
    isGoogleConfigured() {
        return this.isGoogleAvailable;
    }
}

// Create singleton instance
const authManager = new UnifiedAuthManager();

// Export for use
export { authManager };