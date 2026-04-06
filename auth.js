import admin from 'firebase-admin';

// Inicializar Firebase Admin SDK
const serviceAccount = {
  type: "service_account",
  project_id: "bob-60a43",
  private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
  private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  client_id: process.env.FIREBASE_CLIENT_ID,
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: "bob-60a43"
  });
}

const auth = admin.auth();
const db = admin.firestore();

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { action, email, password, displayName } = req.body;

    if (action === 'signup') {
      // Crear usuario
      const userRecord = await auth.createUser({
        email: email,
        password: password,
        displayName: displayName
      });

      // Guardar datos del usuario en Firestore
      await db.collection('users').doc(userRecord.uid).set({
        uid: userRecord.uid,
        email: email,
        displayName: displayName,
        createdAt: new Date()
      });

      // Crear token personalizado
      const customToken = await auth.createCustomToken(userRecord.uid);

      return res.status(200).json({
        success: true,
        uid: userRecord.uid,
        customToken: customToken,
        displayName: displayName
      });

    } else if (action === 'signin') {
      // Verificar usuario con email y contraseña
      try {
        const userRecord = await auth.getUserByEmail(email);
        
        // Crear token personalizado
        const customToken = await auth.createCustomToken(userRecord.uid);

        return res.status(200).json({
          success: true,
          uid: userRecord.uid,
          customToken: customToken,
          displayName: userRecord.displayName || 'Usuario'
        });
      } catch (error) {
        return res.status(401).json({ error: 'Email o contraseña incorrectos' });
      }

    } else {
      return res.status(400).json({ error: 'Acción no válida' });
    }

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
