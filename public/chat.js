class Chat {

    constructor(socket) {

        this.socket = socket;

        // Récupération des éléments de notre interface
this.liste = document.getElementById("messagesChat")
    || document.getElementById("messages");

this.champ = document.getElementById("texteMessage")
    || document.getElementById("message-texte");

this.bouton = document.getElementById("envoyerMessage")
    || document.getElementById("message-envoyer");

        // Réception des messages du serveur
// Réception des messages du serveur
this.socket.on("nouveau_message", (m) => {
    this.afficherMessage(m);
});

// Récupération de l'historique du chat
this.socket.on("salon", (donnees) => {
    this.liste.innerHTML = "";

    const messages = donnees.messages || [];

    messages.forEach((m) => {
        this.afficherMessage(m);
    });
});

        // Envoi avec le bouton
        this.bouton.addEventListener("click", () => {
            this.envoyer(this.champ.value);
        });

        // Envoi avec la touche Entrée
        this.champ.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                this.envoyer(this.champ.value);
            }
        });

    }

    // Afficher un message
    afficherMessage(m) {

        const element = document.createElement("div");
        element.classList.add("message-chat");

        const auteur = document.createElement("strong");
        auteur.classList.add("auteur-message");
        auteur.textContent = m.auteur;

        const texte = document.createElement("p");
        texte.classList.add("contenu-message");
        texte.textContent = m.texte;

        // En-tête contenant le pseudo et l'heure
        const entete = document.createElement("div");
        entete.classList.add("entete-message");

        entete.appendChild(auteur);

        // Récupérer l'heure d'envoi
        const heure = document.createElement("span");
        heure.classList.add("heure-message");

        if (m.heure) {
            const date = new Date(m.heure);

            heure.textContent = date.toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit"
            });
        }

        entete.appendChild(heure);

        element.appendChild(entete);
        element.appendChild(texte);

        this.liste.appendChild(element);

        // Défiler automatiquement vers le dernier message
        this.liste.scrollTop = this.liste.scrollHeight;

    }

    // Envoyer un message au serveur
    envoyer(texte) {

        texte = texte.trim();

        // Empêcher l'envoi de messages vides
        if (texte === "" || !this.socket.connected) {
            return;
        }

        this.socket.emit("envoyer_message", texte);

        this.champ.value = "";
        this.champ.focus();

    }

}

const chat = new Chat(socket);
