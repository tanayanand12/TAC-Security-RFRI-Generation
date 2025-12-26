import { async } from "@firebase/util";
import * as firebase from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import "firebase/auth";
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signInWithPopup,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  confirmPasswordReset,
  OAuthProvider,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { collection, getDocs, query, where } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_APP_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGE_SENDID,
  appId: import.meta.env.VITE_APP_ID,
  measurementId: import.meta.env.VITE_MEASUREMENT_ID
};

const firebaseApp = firebase.initializeApp(firebaseConfig);
const analytics = getAnalytics(firebaseApp);
// console.log("Firebase App: ", firebaseConfig)
const auth = getAuth(firebaseApp);
const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();
const microsoftProvider = new OAuthProvider('microsoft.com');

export const firebaseSignUpWithEmail = async ({ email, password }) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    await sendEmailVerification(user);
    alert('A verification email has been sent to your email. Please verify your account.');
    const checkVerification = async () => {
      await user.reload();
      if (user.emailVerified) {
        return true;
      }
      return false;
    };
    return new Promise((resolve) => {
      const interval = setInterval(async () => {
        const isVerified = await checkVerification();
        if (isVerified) {
          clearInterval(interval);
          alert('Your email is verified! You can now log in.');
          resolve(user);
        }
      }, 3000);
    });
  } catch (error) {
    console.error('Signup Error:', error);
    throw new Error('Signup failed. Please try again.');
  }
};

// export const signUpWithFaceBook = async () => {
//   const userCredential = await signInWithPopup(auth, facebookProvider);
//   return userCredential ? userCredential : false;
// };

export const signUpWithFaceBook = async () => {
  try {
    const result = await signInWithPopup(auth, facebookProvider);
    if (result) {
      return result.user;
    } else {
      return false;
    }
  } catch (error) {
    return false;
  }
};
export const microsoftSignUp = async () => {
  try {
    const result = await signInWithPopup(auth, microsoftProvider);
    if (result) {
      return result.user;
    } else {
      return false;
    }
  } catch (error) {
    console.error('Microsoft Auth Error:', error);
    return false;
  }
};

export const userExists = async (email) => {
  const db = getFirestore();

  const userCollectionRef = collection(db, 'users');
  const q = query(userCollectionRef, where('email', '==', email));
  const snapshot = await getDocs(q);

  return !snapshot.empty;
};

export const googleSignUp = async () => {
  
  try {
  
    const result = await signInWithPopup(auth, googleProvider);
    if (result) {
      return result.user;
    } else {
      return false;
    }
  } catch (error) {
    return false;
  }
};

export const loginWithEmailandPassword = async (email, pass) => {

  try {

    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    if (!userCredential) {
      throw new Error('Failed to sign in with email and password');
    }
    return userCredential;
  } catch (error) {
    console.error('Error during sign in:', error);
    return null;
  }
};
export const firebaseResetPasswordWithEmail = async (email) => {
  try {
    // Send password reset email
    await sendPasswordResetEmail(auth, email);
    alert('A password reset email has been sent to your email. Please check your inbox.');

    // Block further actions until email is verified
    const checkVerification = async () => {
      const user = await auth.getUserByEmail(email); // Fetch user by email (note: this API is for Firebase Admin SDK; you'll need to adjust if using client SDK)
      await user.reload(); // Refresh user data
      if (user.emailVerified) {
        return true;
      }
      return false;
    };

    // Continuously check email verification status
    return new Promise((resolve) => {
      const interval = setInterval(async () => {
        const isVerified = await checkVerification();
        if (isVerified) {
          clearInterval(interval);
          alert('Your email is verified! You can now reset your password.');
          resolve();
        }
      }, 3000); // Check every 3 seconds
    });
  } catch (error) {
    console.error('Reset Password Error:', error);
    throw new Error('Password reset failed. Please try again.');
  }
};

export const firebaseUpdatePassword = async (newPassword) => {
  const auth = getAuth();
  const oobCode = new URLSearchParams(window.location.search).get('oobCode'); // Get oobCode from URL
  if (!oobCode) throw new Error('Invalid or missing reset code.');

  await confirmPasswordReset(auth, oobCode, newPassword);
};