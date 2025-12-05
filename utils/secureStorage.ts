
/**
 * Simple obfuscation layer for client-side secrets.
 * 
 * NOTE: In a purely client-side application, it is impossible to securely manage secrets 
 * completely hidden from the user, as the encryption key would also need to be stored client-side.
 * 
 * This utility provides "Obfuscation at Rest" to prevent:
 * 1. Casual reading of keys in the Application tab.
 * 2. Basic XSS scripts scraping localStorage for patterns like "sk-".
 * 3. Shoulder surfing.
 */

const SECRET_PREFIX = "sec_";

export const secureStorage = {
  setItem: (key: string, value: string) => {
    if (!value) {
      localStorage.removeItem(key);
      return;
    }
    try {
      // 1. Reverse String (Simple obfuscation)
      const reversed = value.split('').reverse().join('');
      // 2. Base64 Encode
      const encoded = btoa(reversed);
      // 3. Store with prefix
      localStorage.setItem(key, `${SECRET_PREFIX}${encoded}`);
    } catch (e) {
      console.warn("Secure storage failed", e);
      // Fallback to plain text if encoding fails (rare)
      localStorage.setItem(key, value);
    }
  },

  getItem: (key: string): string | null => {
    const stored = localStorage.getItem(key);
    if (!stored) return null;

    // Handle legacy plain-text keys (migration path)
    if (!stored.startsWith(SECRET_PREFIX)) {
      return stored; 
    }

    try {
      // 1. Remove prefix
      const encoded = stored.slice(SECRET_PREFIX.length);
      // 2. Base64 Decode
      const reversed = atob(encoded);
      // 3. Reverse back
      return reversed.split('').reverse().join('');
    } catch (e) {
      console.error("Failed to decode secure key", e);
      return null;
    }
  },

  removeItem: (key: string) => {
    localStorage.removeItem(key);
  }
};
