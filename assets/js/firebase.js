// Replace with your Firebase config
window.RRH_FIREBASE_CONFIG = {
    apiKey: "AIzaSyAuD70DFFMhalb1nyxWD4yndQoV85_Nz3c",
    authDomain: "rrh-dev.firebaseapp.com",
    projectId: "rrh-dev",
    storageBucket: "rrh-dev.firebasestorage.app",
    messagingSenderId: "112457712051",
    appId: "1:112457712051:web:778e0c281282d0e4a0cbc6"
  };
(function(){
  try{
    if(!window.firebase) return;
    const app = firebase.initializeApp(window.RRH_FIREBASE_CONFIG);
    window.rrhStorage = firebase.storage();
  }catch(err){
    console.warn('Firebase init failed or not configured. Falling back to local only.', err);
  }
})();


