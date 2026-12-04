class Message {
  constructor(auteur, texte, type = 'CHAT') {
    this.auteur = auteur;
    this.texte = texte;
    this.heure = new Date().toISOString();
    this.type = type;
   
 
  }
     // Un message est valide s'il n'est pas vide et fait 500 caractères au maximum
   estValide() {
    return this.texte.trim().length > 0 && this.texte.length <= 500;
  }
}

module.exports = Message;
