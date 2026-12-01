class Chat {
  constructor(socket) {
    this.socket = socket;
    this.liste = document.getElementById("messages");
    this.champ = document.getElementById("message-texte");
    this.bouton = document.getElementById("message-envoyer");
        this.socket.on("nouveau_message", (m) => this.afficherMessage(m));

    this.bouton.addEventListener("click", () => {
      this.envoyer(this.champ.value);
      this.champ.value = "";
    });
  }
 afficherMessage(m) {
  const element = document.createElement("li");
  element.textContent = m.auteur + " : " + m.texte;
  this.liste.appendChild(element);
}
  envoyer(texte) {
    this.socket.emit("envoyer_message", texte);
}

}
const chat = new Chat(socket);