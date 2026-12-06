const path = require('path');
const http = require('http');
const express = require('express');
const socketio = require('socket.io');
const GestionnaireSalons = require('./GestionnaireSalons');
const DELAI_RETOUR = 10000;

const configurerChat = require('./chat');
const { configurerPlaylist } = require('./playlist');               
const gererSynchronisationVideo = require('./synchronisationVideo');

const PORT = 3000;
const DOSSIER_PUBLIC = path.join(__dirname, '..', 'public');
 
class Serveur {
  constructor(port) {
    this.port = port;
    this.gestionnaire = new GestionnaireSalons();
    this.http = null;
    this.io = null;
  }

  demarrer() {
    const app = express();
    app.use(express.static(DOSSIER_PUBLIC));
    

    this.http = http.createServer(app);
    this.io = new socketio.Server(this.http);
    this.io.on('connection', (socket) => this.gererConnexion(socket));

    this.http.listen(this.port, () => {
      this.ecrireJournal(`serveur lancé sur http://localhost:${this.port}`);
    });
  }

  arreter() {
    if (this.io) {
      this.io.close();
    }
    this.gestionnaire = new GestionnaireSalons();
  }

  

   gererConnexion(socket) {
    this.ecrireJournal(`connexion ${socket.id}`);

    socket.on('creer_salon', (donnees) => this.traiterCreerSalon(socket, donnees));
    socket.on('rejoindre_salon', (donnees) => this.traiterRejoindreSalon(socket, donnees));
    socket.on('quitter_salon',() => this.traiterQuitterSalon(socket));
    configurerChat(this.io, socket, this.gestionnaire);
    configurerPlaylist(this.io, socket, this.gestionnaire);           
    gererSynchronisationVideo(this.io, socket, this.gestionnaire);    
    socket.on('disconnect', () => this.traiterDeconnexion(socket));
  }
  traiterDeconnexion(socket) {
    this.ecrireJournal(`déconnexion ${socket.id}`);
    const salon = this.gestionnaire.trouverSalon(socket.data.code);
    if (!salon) {
      return;
    }
    const membre = salon.mettreEnAttente(socket.id);
    if (!membre) {
      return;
    }
    const ancienId = socket.id;
    this.ecrireJournal(`${membre.pseudo} déconnecté, place gardée ${DELAI_RETOUR / 1000} s`);
    setTimeout(() => {
      if (membre.enAttente && membre.id === ancienId) {
        this.traiterQuitterSalon(socket);
      }
    }, DELAI_RETOUR);
  }
  traiterCreerSalon(socket, donnees) {
    try {
      const salon = this.gestionnaire.creerSalon(socket.id, donnees?.pseudo);
      socket.join(salon.code);
      socket.data.code = salon.code;
      socket.data.pseudo = salon.createur.pseudo;
      socket.emit('salon', { code: salon.code, lien: salon.lien });
      this.ecrireJournal(`salon ${salon.code} créé par ${salon.createur.pseudo}`);
      this.envoyerParticipants(salon);
    } catch (erreur) {
      socket.emit('erreur', erreur.message);
    }
  }
  traiterRejoindreSalon(socket, donnees) {
    try {
      const salon = this.gestionnaire.rejoindreSalon(donnees?.code, socket.id, donnees?.pseudo);
      const arrivant = salon.membres.find(m => m.id === socket.id);

      socket.join(salon.code);
      socket.data.code = salon.code;
      socket.data.pseudo = arrivant.pseudo;

      socket.emit('salon', {
        code: salon.code,
        lien: salon.lien,
        messages: salon.messages,
        playlist: salon.playlist.videos,
lecture: {
  enLecture: salon.etatLecture.enLecture,
  positionSecondes: salon.etatLecture.positionActuelle(),
  idYouTube: salon.playlist.videos[salon.playlist.indexCourant]?.idYouTube,
},
      });
      this.ecrireJournal(`${arrivant.pseudo} a rejoint le salon ${salon.code}`);
      this.envoyerParticipants(salon);
    } catch (erreur) {
      socket.emit('erreur', erreur.message);
    }
  }
  traiterQuitterSalon(socket){
     try{
       const salon =this.gestionnaire.trouverSalon(socket.data.code);
       if (!salon) {
         return;                                  
       }
    
       const parti  = this.gestionnaire.quitterSalon(salon.code, socket.id);
       socket.leave(salon.code);
       socket.data.code=null;
       socket.data.pseudo=null;
       if(parti){
         this.ecrireJournal(`${parti.pseudo} a quitter le salon ${salon.code}`);
       }
       
       if(salon.estVide()){
           this.ecrireJournal(`salon ${salon.code} supprimé (vide)`);
       }else{
         this.envoyerParticipants(salon);
       }
      
       
      }catch (erreur) {
      socket.emit('erreur', erreur.message);
      }
  }


  envoyerParticipants(salon) {
    this.io.to(salon.code).emit('participants', {
      pseudos: salon.membres.map(m => m.pseudo),
      createur: salon.createur.pseudo,
       createurId: salon.createur.id,
    });
  }
  
  ecrireJournal(evenement) {
    console.log(`[${new Date().toISOString()}] ${evenement}`);
  }
}

module.exports = Serveur;


if (require.main === module) {
  const serveur = new Serveur(PORT);
  serveur.demarrer();
}