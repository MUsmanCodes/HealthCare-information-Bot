/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAP1XMKk6EqFxhSJOhM7Mz2-ZjjekoBQ7o",
  authDomain: "intelligent-envelope-2r5vm.firebaseapp.com",
  projectId: "intelligent-envelope-2r5vm",
  storageBucket: "intelligent-envelope-2r5vm.firebasestorage.app",
  messagingSenderId: "675425961818",
  appId: "1:675425961818:web:aec0b70f148dcbaf309563"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, {}, "ai-studio-e8ed0ed9-106f-48f0-8f74-7b75a5646675");

export { app, auth, db };
