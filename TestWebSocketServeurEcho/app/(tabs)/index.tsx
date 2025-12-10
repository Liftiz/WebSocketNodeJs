// ========================================
// IMPORTS - On importe les outils dont on a besoin
// ========================================

// React et ses hooks pour gérer l'état et les effets
import React, { useEffect, useState } from 'react';

// Composants React Native pour construire l'interface
import {
  SafeAreaView, // Zone sûre (évite les encoches et barres système)
  ScrollView, // Zone défilante pour les messages
  StyleSheet, // Pour créer les styles CSS
  Text, // Afficher du texte
  TextInput, // Champ de saisie
  TouchableOpacity, // Bouton cliquable
  View, // Conteneur générique (comme une <div>)
} from 'react-native';

// ========================================
// COMPOSANT PRINCIPAL
// ========================================

export default function Index() {
  
  // ========================================
  // ÉTATS (useState) - Variables qui peuvent changer
  // ========================================
  
  // État pour stocker la connexion WebSocket (null = pas de connexion)
  const [socket, setSocket] = useState<WebSocket | null>(null);
  
  // État pour savoir si on est connecté ou pas (true/false)
  const [isConnected, setIsConnected] = useState(false);
  
  // État pour stocker tous les messages du chat (tableau vide au début)
  const [messages, setMessages] = useState<any[]>([]);
  
  // État pour le texte que l'utilisateur tape (chaîne vide au début)
  const [inputText, setInputText] = useState('');
  
  // État pour la couleur du statut (orange = déconnecté, green = connecté, red = erreur)
  const [statusColor, setStatusColor] = useState('orange');

  // ========================================
  // FONCTION : Se connecter au serveur WebSocket
  // ========================================
  
  const connectWebSocket = () => {
    // Log dans la console pour voir ce qui se passe
    console.log('🔄 Connexion en cours...');
    
    // Création d'une nouvelle connexion WebSocket
    // wss:// = WebSocket Sécurisé (comme https://)
    // echo.websocket.org = serveur de test gratuit qui renvoie tout ce qu'on lui envoie
    const ws = new WebSocket('wss://echo.websocket.org/');

    // ========================================
    // ÉVÉNEMENT 1 : Connexion réussie (onopen)
    // ========================================
    ws.onopen = () => {
      // Ce code s'exécute quand la connexion est établie
      console.log('✅ Connecté !');
      
      // On met à jour l'état : maintenant on est connecté
      setIsConnected(true);
      
      // On change la couleur du statut en vert
      setStatusColor('green');
      
      // On affiche un message système dans le chat
      addSystemMessage('Connecté au serveur');
    };

    // ========================================
    // ÉVÉNEMENT 2 : Message reçu (onmessage)
    // ========================================
    ws.onmessage = (event) => {
      // Ce code s'exécute chaque fois qu'on reçoit un message du serveur
      console.log('📨 Message reçu:', event.data);
      
      // event.data contient le message envoyé par le serveur
      // On l'ajoute à notre liste de messages
      // 'Serveur' = qui a envoyé
      // event.data = le contenu du message
      addMessage('Serveur', event.data);
    };

    // ========================================
    // ÉVÉNEMENT 3 : Erreur de connexion (onerror)
    // ========================================
    ws.onerror = (error) => {
      // Ce code s'exécute s'il y a un problème (pas de réseau, serveur inaccessible, etc.)
      console.error('❌ Erreur:', error);
      
      // On change la couleur en rouge pour indiquer l'erreur
      setStatusColor('red');
      
      // On affiche un message d'erreur dans le chat
      addSystemMessage('Erreur de connexion');
    };

    // ========================================
    // ÉVÉNEMENT 4 : Connexion fermée (onclose)
    // ========================================
    ws.onclose = () => {
      // Ce code s'exécute quand la connexion se ferme (volontairement ou pas)
      console.log('🔌 Déconnecté');
      
      // On met à jour l'état : on n'est plus connecté
      setIsConnected(false);
      
      // On remet la couleur en orange
      setStatusColor('orange');
      
      // On affiche un message système
      addSystemMessage('Déconnecté');
    };

    // On sauvegarde la connexion WebSocket dans l'état
    // Comme ça on peut l'utiliser dans d'autres fonctions
    setSocket(ws);
  };

  // ========================================
  // FONCTION : Envoyer un message
  // ========================================
  
  const sendMessage = () => {
    // On vérifie 3 choses avant d'envoyer :
    // 1. socket existe (on est bien connecté)
    // 2. isConnected est true (double vérification)
    // 3. inputText n'est pas vide (après avoir enlevé les espaces avec trim())
    if (socket && isConnected && inputText.trim()) {
      
      // Log pour déboguer
      console.log('📤 Envoi:', inputText);
      
      // On envoie le message au serveur via WebSocket
      // send() est la fonction native pour envoyer des données
      socket.send(inputText);
      
      // On ajoute notre propre message dans la liste (pour l'afficher côté "Vous")
      addMessage('Vous', inputText);
      
      // On vide le champ de saisie pour le prochain message
      setInputText('');
    }
  };

  // ========================================
  // FONCTION : Ajouter un message normal dans la liste
  // ========================================
  
  const addMessage = (sender: string, content: string) => {
    // setMessages() met à jour l'état des messages
    // prev = la valeur précédente du tableau messages
    setMessages(prev => [
      ...prev,  // On garde tous les anciens messages (spread operator)
      {         // On ajoute un nouveau message à la fin
        id: Date.now() + Math.random(),  // ID unique basé sur l'heure + nombre aléatoire
        sender,                           // Qui envoie (Vous, Serveur, Utilisateur1, etc.)
        content,                          // Le contenu du message
        time: new Date().toLocaleTimeString('fr-FR'),  // L'heure au format français (15:30:45)
      },
    ]);
  };

  // ========================================
  // FONCTION : Ajouter un message système (notifications)
  // ========================================
  
  const addSystemMessage = (content: string) => {
    // Pareil que addMessage mais avec un flag "isSystem" en plus
    setMessages(prev => [
      ...prev,  // On garde les anciens messages
      {
        id: Date.now() + Math.random(),  // ID unique
        sender: 'SYSTÈME',               // Toujours "SYSTÈME" pour ces messages
        content,                          // Le message (ex: "Connecté au serveur")
        time: new Date().toLocaleTimeString('fr-FR'),  // L'heure
        isSystem: true,                   // Flag spécial pour le style différent
      },
    ]);
  };

  // ========================================
  // FONCTION : Se déconnecter
  // ========================================
  
  const disconnect = () => {
    // Si on a une connexion active
    if (socket) {
      // On ferme proprement la connexion WebSocket
      socket.close();
      
      // On remet socket à null (pas de connexion)
      setSocket(null);
    }
  };

  // ========================================
  // EFFET : Nettoyage à la fermeture du composant
  // ========================================
  
  useEffect(() => {
    // Cette fonction return s'exécute quand le composant est détruit
    // (par exemple quand on quitte la page)
    return () => {
      // Si on a encore une connexion active
      if (socket) {
        // On la ferme proprement pour ne pas laisser de connexion zombie
        socket.close();
      }
    };
  }, [socket]);  // [socket] = réexécute l'effet si socket change

  // ========================================
  // INTERFACE UTILISATEUR (JSX)
  // ========================================

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Test WebSocket</Text>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={styles.statusText}>
          {isConnected ? 'Connecté ✅' : 'Déconnecté'}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        {!isConnected ? (
          <TouchableOpacity
            style={[styles.button, styles.connectButton]}
            onPress={connectWebSocket}>
            <Text style={styles.buttonText}>🔌 SE CONNECTER</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.disconnectButton]}
            onPress={disconnect}>
            <Text style={styles.buttonText}>⚡ SE DÉCONNECTER</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.messagesContainer}>
        {messages.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>💬</Text>
            <Text style={styles.emptyText}>
              Aucun message{'\n'}
              Connecte-toi et envoie ton premier message !
            </Text>
          </View>
        ) : (
          messages.map(msg => (
            <View
              key={msg.id}
              style={[
                styles.messageBubble,
                msg.isSystem && styles.systemBubble,
                msg.sender === 'Vous' && styles.userBubble,
              ]}>
              <Text style={styles.messageSender}>
                {msg.sender} • {msg.time}
              </Text>
              <Text style={styles.messageContent}>{msg.content}</Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Tape ton message..."
          placeholderTextColor="#999"
          editable={isConnected}
          onSubmitEditing={sendMessage}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            !isConnected && styles.sendButtonDisabled,
          ]}
          onPress={sendMessage}
          disabled={!isConnected}>
          <Text style={styles.sendButtonText}>📤</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          ℹ️ Serveur echo : renvoie tous les messages
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a1a1a',
    flex: 1,
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 8,
  },
  statusText: {
    fontSize: 15,
    color: '#555',
    fontWeight: '600',
  },
  buttonContainer: {
    padding: 16,
    backgroundColor: '#fff',
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  connectButton: {
    backgroundColor: '#4CAF50',
  },
  disconnectButton: {
    backgroundColor: '#f44336',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  emptyEmoji: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 16,
    lineHeight: 24,
  },
  messageBubble: {
    backgroundColor: '#e3f2fd',
    padding: 14,
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 6,
    maxWidth: '85%',
  },
  systemBubble: {
    backgroundColor: '#fff3cd',
    alignSelf: 'center',
  },
  userBubble: {
    backgroundColor: '#dcf8c6',
    alignSelf: 'flex-end',
  },
  messageSender: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
    fontWeight: 'bold',
  },
  messageContent: {
    fontSize: 16,
    color: '#1a1a1a',
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  input: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginRight: 8,
    fontSize: 16,
    color: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  sendButton: {
    backgroundColor: '#2196F3',
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  sendButtonText: {
    fontSize: 26,
  },
  infoBox: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  infoText: {
    fontSize: 13,
    color: '#1976D2',
    textAlign: 'center',
    fontWeight: '500',
  },
});