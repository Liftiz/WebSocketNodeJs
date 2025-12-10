const WebSocket = require('ws');

// Crée le serveur WebSocket sur le port 8080
const serveur = new WebSocket.Server({ port: 8080 });

// Liste de tous les clients connectés
let clients = [];
let compteurUtilisateurs = 0;

console.log('🚀 Serveur de chat démarré sur ws://localhost:8080');
console.log('👥 En attente de connexions...\n');

// Quand un nouveau client se connecte
serveur.on('connection', (socket, request) => {
  compteurUtilisateurs++;
  const userId = compteurUtilisateurs;
  const userName = `Utilisateur${userId}`;
  
  console.log(`✅ ${userName} vient de se connecter`);
  console.log(`👥 Nombre de personnes connectées : ${clients.length + 1}\n`);
  
  // Ajoute le client à la liste
  clients.push({
    socket: socket,
    name: userName,
    id: userId
  });
  
  // Envoie un message de bienvenue au nouveau client
  socket.send(JSON.stringify({
    type: 'system',
    message: `Bienvenue ${userName} ! Tu es connecté au chat.`,
    time: new Date().toLocaleTimeString('fr-FR')
  }));
  
  // Prévient tous les autres clients qu'une nouvelle personne est arrivée
  diffuserMessageSysteme(`${userName} a rejoint le chat`, socket);
  
  // Envoie la liste des utilisateurs connectés
  envoyerListeUtilisateurs();
  
  // Quand on reçoit un message de ce client
  socket.on('message', (data) => {
    try {
      const message = data.toString();
      console.log(`💬 ${userName}: ${message}`);
      
      // Envoie le message à TOUS les clients (incluant l'expéditeur)
      clients.forEach(client => {
        if (client.socket.readyState === WebSocket.OPEN) {
          client.socket.send(JSON.stringify({
            type: 'message',
            sender: userName,
            message: message,
            time: new Date().toLocaleTimeString('fr-FR'),
            isMe: client.id === userId
          }));
        }
      });
      
    } catch (error) {
      console.error('❌ Erreur lors du traitement du message:', error);
    }
  });
  
  // Quand le client se déconnecte
  socket.on('close', () => {
    console.log(`❌ ${userName} s'est déconnecté`);
    
    // Retire le client de la liste
    clients = clients.filter(client => client.id !== userId);
    
    console.log(`👥 Nombre de personnes connectées : ${clients.length}\n`);
    
    // Prévient les autres que quelqu'un est parti
    diffuserMessageSysteme(`${userName} a quitté le chat`);
    
    // Met à jour la liste des utilisateurs
    envoyerListeUtilisateurs();
  });
  
  // Gestion des erreurs
  socket.on('error', (error) => {
    console.error(`⚠️ Erreur avec ${userName}:`, error.message);
  });
});

// Fonction pour envoyer un message système à tous (sauf l'expéditeur si spécifié)
function diffuserMessageSysteme(message, expediteurSocket = null) {
  clients.forEach(client => {
    if (client.socket !== expediteurSocket && client.socket.readyState === WebSocket.OPEN) {
      client.socket.send(JSON.stringify({
        type: 'system',
        message: message,
        time: new Date().toLocaleTimeString('fr-FR')
      }));
    }
  });
}

// Fonction pour envoyer la liste des utilisateurs connectés à tous
function envoyerListeUtilisateurs() {
  const listeNoms = clients.map(c => c.name);
  
  clients.forEach(client => {
    if (client.socket.readyState === WebSocket.OPEN) {
      client.socket.send(JSON.stringify({
        type: 'users',
        users: listeNoms,
        count: clients.length
      }));
    }
  });
}

// Gestion de l'arrêt propre du serveur
process.on('SIGINT', () => {
  console.log('\n🛑 Arrêt du serveur...');
  
  // Prévient tous les clients
  clients.forEach(client => {
    if (client.socket.readyState === WebSocket.OPEN) {
      client.socket.send(JSON.stringify({
        type: 'system',
        message: 'Le serveur s\'arrête. Déconnexion...'
      }));
      client.socket.close();
    }
  });
  
  serveur.close(() => {
    console.log('✅ Serveur arrêté proprement');
    process.exit(0);
  });
});