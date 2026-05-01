/**
 * Google OAuth Authentication
 * Uses Google Identity Services for real Gmail login
 */

class GoogleAuthManager {
    constructor() {
        this.clientId = '838304033672-ihq8btk7e7fju0jmi3l2hclhpd6u9mmn.apps.googleusercontent.com'; // ← You'll paste your Client ID here
        this.currentUser = null;
        this.authCallbacks = [];
        this.tokenClient = null;
        this.initializeGoogleAPI();
    }

    // Initialize Google Identity Services
    initializeGoogleAPI() {
        // Load Google Identity Services library
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
        
        script.onload = () => {
            console.log('Google Identity Services loaded');
            this.initializeTokenClient();
        };
    }

    // Initialize token client
    initializeTokenClient() {
        if (typeof google === 'undefined' || !google.accounts) {
            console.error('Google API not loaded');
            return;
        }

        this.tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: this.clientId,
            scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
            callback: (response) => this.handleTokenResponse(response),
            error_callback: (error) => this.handleTokenError(error)
        });

        console.log('Google token client initialized');
    }

    // Handle token response
    async handleTokenResponse(response) {
        if (response.error) {
            console.error('Google auth error:', response);
            this.showMessage('Authentication failed: ' + response.error, 'error');
            return;
        }

        try {
            // Get user info using the access token
            const userInfo = await this.getUserInfo(response.access_token);
            
            // Create user object
            this.currentUser = {
                uid: 'google_' + userInfo.id,
                email: userInfo.email,
                displayName: userInfo.name,
                photoURL: userInfo.picture,
                accessToken: response.access_token,
                isGoogleUser: true,
                loginTime: new Date().toISOString()
            };

            // Save to session
            this.saveSession();
            
            // Notify listeners
            this.notifyAuthChange();
            
            this.showMessage(`Welcome ${userInfo.name}!`, 'success');
            console.log('User authenticated:', this.currentUser);
            
        } catch (error) {
            console.error('Failed to get user info:', error);
            this.showMessage('Failed to get user information', 'error');
        }
    }

    // Get user info from Google API
    async getUserInfo(accessToken) {
        const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch user info');
        }
        
        return await response.json();
    }

    // Handle token error
    handleTokenError(error) {
        console.error('Google token error:', error);
        this.showMessage('Authentication error occurred', 'error');
    }

    // Request Google sign in
    signInWithGoogle() {
        if (!this.tokenClient) {
            this.showMessage('Google authentication not ready. Please refresh the page.', 'error');
            return;
        }

        // Request access token
        this.tokenClient.requestAccessToken();
    }

    // Sign out
    signOut() {
        if (this.currentUser && this.currentUser.accessToken) {
            // Revoke Google token
            google.accounts.oauth2.revoke(this.currentUser.accessToken, () => {
                console.log('Google token revoked');
            });
        }
        
        this.clearSession();
        this.showMessage('Successfully signed out', 'success');
    }

    // Save session to localStorage
    saveSession() {
        if (this.currentUser) {
            // Don't store access token permanently
            const sessionData = {
                uid: this.currentUser.uid,
                email: this.currentUser.email,
                displayName: this.currentUser.displayName,
                photoURL: this.currentUser.photoURL,
                isGoogleUser: true,
                loginTime: this.currentUser.loginTime
            };
            
            localStorage.setItem('google_auth_session', JSON.stringify(sessionData));
        }
    }

    // Restore session
    restoreSession() {
        try {
            const sessionJson = localStorage.getItem('google_auth_session');
            if (sessionJson) {
                this.currentUser = JSON.parse(sessionJson);
                this.currentUser.isAuthenticated = true;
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
        localStorage.removeItem('google_auth_session');
        this.notifyAuthChange();
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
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

    // Show message
    showMessage(text, type) {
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
            background: ${type === 'success' ? '#38a169' : '#c53030'};
        `;
        document.body.appendChild(div);
        setTimeout(() => div.remove(), 3000);
    }
}

// Create singleton instance
const googleAuth = new GoogleAuthManager();

// Export for use
export { googleAuth };