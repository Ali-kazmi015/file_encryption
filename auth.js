// /**
//  * Local Authentication Manager - FIXED VERSION
//  * Simulates user authentication for the demo
//  */

// class AuthManager {
//     constructor() {
//         this.currentUser = null;
//         this.authCallbacks = []; // Array to store multiple callbacks
//         this.usersKey = 'secure_encrypter_users';
//         this.sessionKey = 'secure_encrypter_session';
//         this.loadUsers();
//         this.restoreSession();
//     }

//     // Load users from localStorage
//     loadUsers() {
//         const usersJson = localStorage.getItem(this.usersKey);
//         this.users = usersJson ? JSON.parse(usersJson) : [];
//     }

//     // Save users to localStorage
//     saveUsers() {
//         localStorage.setItem(this.usersKey, JSON.stringify(this.users));
//     }

//     // Save session
//     saveSession() {
//         if (this.currentUser) {
//             sessionStorage.setItem(this.sessionKey, JSON.stringify(this.currentUser));
//         }
//     }

//     // Restore session from sessionStorage
//     restoreSession() {
//         try {
//             const sessionJson = sessionStorage.getItem(this.sessionKey);
//             if (sessionJson) {
//                 this.currentUser = JSON.parse(sessionJson);
//                 this.notifyAuthChange();
//             }
//         } catch (e) {
//             console.warn('Failed to restore session:', e);
//             this.clearSession();
//         }
//     }

//     // Clear session
//     clearSession() {
//         sessionStorage.removeItem(this.sessionKey);
//         this.currentUser = null;
//         this.notifyAuthChange();
//     }

//     // Simulate Google login
//     async signInWithGoogle() {
//         try {
//             // Create a mock user
//             const mockUser = {
//                 uid: 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
//                 email: 'student.demo@university.edu',
//                 displayName: 'Student Demo',
//                 photoURL: '',
//                 isDemo: true,
//                 providerId: 'google.com'
//             };

//             // Add to users if not exists
//             const existingUser = this.users.find(u => u.email === mockUser.email);
//             if (!existingUser) {
//                 this.users.push(mockUser);
//                 this.saveUsers();
//             }

//             this.currentUser = mockUser;
//             this.saveSession();
//             this.notifyAuthChange();
            
//             console.log('User signed in:', mockUser);
//             return mockUser;
            
//         } catch (error) {
//             console.error('Sign in error:', error);
//             throw error;
//         }
//     }

//     // Get current user
//     getCurrentUser() {
//         return this.currentUser;
//     }

//     // Sign out
//     async signOut() {
//         this.clearSession();
//         console.log('User signed out');
//         return true;
//     }

//     // Auth state change - FIXED VERSION
//     onAuthStateChanged(callback) {
//         // Store the callback
//         this.authCallbacks.push(callback);
        
//         // Call immediately with current user
//         callback(this.currentUser);
        
//         // Return unsubscribe function
//         return () => {
//             this.authCallbacks = this.authCallbacks.filter(cb => cb !== callback);
//         };
//     }

//     // Notify all callbacks about auth change
//     notifyAuthChange() {
//         this.authCallbacks.forEach(callback => {
//             try {
//                 callback(this.currentUser);
//             } catch (e) {
//                 console.error('Auth callback error:', e);
//             }
//         });
//     }
// }

// // Create singleton instance
// const authManager = new AuthManager();

// // Export for use in other modules
// export { authManager };