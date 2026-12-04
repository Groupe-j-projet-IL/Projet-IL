const Utilisateur = require('./Utilisateur');
const { Playlist } = require('./playlist');
const EtatLecture = require('./video');

const MAX_MEMBRES = 10;

class Salon {
  constructor(code, lien, createur) {
    this.code = code;
    this.lien = lien;
    this.membres = [];
    this.createur = null;

  
    this.playlist = new Playlist();
    this.etatLecture = new EtatLecture(); 
    this.messages = [];      

   
    this.ajouterUtilisateur(createur);
  }

  estPlein() {
    return this.membres.length >= MAX_MEMBRES;
  }

  ajouterUtilisateur(u) {
    if (!(u instanceof Utilisateur) || !u.estPseudoValide()) {
      throw new Error('PSEUDO_INVALIDE');
    }
    if (this.estPlein()) {
      throw new Error('SALON_PLEIN');
    }
     if (this.membres.some(m => m.id === u.id)) {
      throw new Error('DEJA_MEMBRE');
    }
    if (this.membres.some(m => m.pseudo.toLowerCase() === u.pseudo.toLowerCase())) {
      throw new Error('PSEUDO_DEJA_PRIS');
    }
   
    this.membres.push(u);
    if (this.createur === null) {
      this.createur = u;
    }
  }

  retirerUtilisateur(id) {
    const index = this.membres.findIndex(m => m.id === id);
    if (index === -1) {
      return null;
    }
    const [parti] = this.membres.splice(index, 1);
    if (this.createur === parti) {
      this.createur = this.membreLePlusAncien(); 
    }
    return parti;
  }

  membreLePlusAncien() {
    if (this.membres.length === 0) {
      return null;
    }
    return this.membres.reduce((a, b) => (b.dateArrivee < a.dateArrivee ? b : a));
  }
    mettreEnAttente(id) {
    const membre = this.membres.find(m => m.id === id);
    if (!membre) {
      return null;
    }
    membre.enAttente = true;
    return membre;
  }

  reprendrePlace(pseudo, nouvelId) {
    const pseudoNettoye = String(pseudo ?? '').trim().toLowerCase();
    const membre = this.membres.find(m => m.enAttente && m.pseudo.toLowerCase() === pseudoNettoye);
    if (!membre) {
      return null;
    }
    membre.id = nouvelId;
    membre.enAttente = false;
    return membre;
  }
  estVide() {
    return this.membres.length === 0;
  }
  estCreateur(id) {
    return this.createur !== null && this.createur.id === id;
  }
}

module.exports = Salon;
