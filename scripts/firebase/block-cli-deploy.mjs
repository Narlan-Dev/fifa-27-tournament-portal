// Predeploy hook (firebase.json): "firebase deploy" would erase the rules of the other apps in this database.
console.error('Bloqueado: o banco é compartilhado. Publique as regras com "yarn rules:deploy".');
process.exit(1);
