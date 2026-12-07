// Connexion au serveur Socket.IO
const socket = io();

// Récupération des champs de saisie
const pseudoCreation = document.getElementById("pseudoCreation");
const pseudoConnexion = document.getElementById("pseudoConnexion");
const codeSalon = document.getElementById("codeSalon");

// Récupération des boutons de l'accueil
const boutonCreer = document.getElementById("creerSalon");
const boutonRejoindre = document.getElementById("rejoindreSalon");

// Récupération des deux interfaces
const pageAccueil = document.getElementById("pageAccueil");
const pageSalon = document.getElementById("pageSalon");

// Informations du salon
const codeSalonActuel = document.getElementById("codeSalonActuel");

// Boutons du salon
const boutonCopier = document.getElementById("copierCode");
const boutonQuitter = document.getElementById("quitterSalon");

// Messages d'erreur
const messageErreur = document.getElementById("messageErreur");
const messageErreurSalon = document.getElementById("messageErreurSalon");
// Mémoriser le pseudo de l'utilisateur
let pseudoActuel = "";

// Création d'un salon
boutonCreer.addEventListener("click", function () {

    const pseudo = pseudoCreation.value.trim();

    messageErreur.textContent = "";

    // Vérification du pseudo
    if (pseudo === "") {
        messageErreur.textContent = "Veuillez saisir votre pseudo.";
        return;
    }

    // Mémoriser le pseudo
    pseudoActuel = pseudo;

    // Envoi de la demande au serveur
    socket.emit("creer_salon", {
        pseudo: pseudo
    });

});

// Rejoindre un salon
boutonRejoindre.addEventListener("click", function () {

    const pseudo = pseudoConnexion.value.trim();
    const code = codeSalon.value.trim().toUpperCase();

    messageErreur.textContent = "";

    // Vérification des champs
    if (pseudo === "" || code === "") {
        messageErreur.textContent =
            "Veuillez saisir votre pseudo et le code du salon.";
        return;
    }

    // Mémoriser le pseudo
    pseudoActuel = pseudo;

    // Envoi de la demande au serveur
    socket.emit("rejoindre_salon", {
        pseudo: pseudo,
        code: code
    });

});

// Affichage du salon de visionnage
function afficherSalon(donnees) {

    // Afficher le code du salon
    codeSalonActuel.textContent = donnees.code;

    // Masquer la page d'accueil
    pageAccueil.hidden = true;

    // Afficher le salon de visionnage
    pageSalon.hidden = false;

    // Effacer les anciens messages d'erreur
    messageErreur.textContent = "";
    messageErreurSalon.textContent = "";

    // Remonter en haut de la page
    window.scrollTo(0, 0);

}

// Réception des informations du salon
socket.on("salon", function (donnees) {

    console.log("Salon :", donnees);

    // Sauvegarder les informations du salon
    sessionStorage.setItem("pseudo", pseudoActuel);
    sessionStorage.setItem("codeSalon", donnees.code);

    afficherSalon(donnees);

});

// Copier le code du salon
boutonCopier.addEventListener("click", async function () {

    const code = codeSalonActuel.textContent.trim();

    if (code === "") {
        return;
    }

    messageErreurSalon.textContent = "";

    try {

        // Copier le code dans le presse-papiers
        await navigator.clipboard.writeText(code);

        // Afficher une confirmation
        boutonCopier.textContent = "Code copié !";
        boutonCopier.style.backgroundColor = "#16a34a";
        boutonCopier.disabled = true;

        // Restaurer le bouton après deux secondes
        setTimeout(function () {

            boutonCopier.textContent = "Copier le code";
            boutonCopier.style.backgroundColor = "";
            boutonCopier.disabled = false;

        }, 2000);

    } catch (erreur) {

        console.error("Erreur de copie :", erreur);

        messageErreurSalon.textContent =
            "Impossible de copier le code. Veuillez le copier manuellement.";

    }

});

// Retour à la page d'accueil
function afficherAccueil() {

    // Masquer le salon
    pageSalon.hidden = true;

    // Afficher la page d'accueil
    pageAccueil.hidden = false;

    // Réinitialiser les informations du salon
    codeSalonActuel.textContent = "";

    // Vider les champs de saisie
    pseudoCreation.value = "";
    pseudoConnexion.value = "";
    codeSalon.value = "";

    // Effacer les messages d'erreur
    messageErreur.textContent = "";
    messageErreurSalon.textContent = "";

    // Réinitialiser les participants
    document.getElementById("listeParticipants").textContent = "";
    document.getElementById("nombreParticipants").textContent = "0";

    // Vider le chat et la playlist
    document.getElementById("messagesChat").textContent = "";
    document.getElementById("listePlaylist").textContent = "";

    // Vider les champs du salon
    document.getElementById("texteMessage").value = "";
    document.getElementById("lienVideo").value = "";

    // Remonter en haut de la page
    window.scrollTo(0, 0);

}

// Quitter le salon
boutonQuitter.addEventListener("click", function () {

    // Demander une confirmation à l'utilisateur
    const confirmation = confirm(
        "Êtes-vous sûr de vouloir quitter le salon ?"
    );

    if (!confirmation) {
        return;
    }

    // Vérifier la connexion au serveur
    if (!socket.connected) {
        messageErreurSalon.textContent =
            "La connexion au serveur est interrompue.";
        return;
    }

    // Informer le serveur du départ
    socket.emit("quitter_salon");

    // Supprimer les informations sauvegardées
    sessionStorage.removeItem("pseudo");
    sessionStorage.removeItem("codeSalon");

    pseudoActuel = "";

    // Retour à la page d'accueil
    afficherAccueil();

});

// Réception des erreurs du serveur
socket.on("erreur", function (erreur) {

    console.error("Erreur du serveur :", erreur);

    let message;

    switch (erreur) {

        case "SALON_INTROUVABLE":
            sessionStorage.removeItem("pseudo");
            sessionStorage.removeItem("codeSalon");

            message =
                "Ce salon n'existe pas. Veuillez vérifier le code saisi.";
            break;

        case "PSEUDO_DEJA_PRIS":
            message =
                "Ce pseudo est déjà utilisé dans ce salon. Veuillez en choisir un autre.";
            break;

        case "PSEUDO_INVALIDE":
            message =
                "Le pseudo saisi est invalide. Veuillez le modifier.";
            break;

        case "SALON_PLEIN":
            message =
                "Ce salon est complet. Vous ne pouvez pas le rejoindre.";
            break;

        default:
            message =
                "Une erreur est survenue. Veuillez réessayer.";
    }

    // Afficher l'erreur dans l'interface actuelle
    if (pageSalon.hidden) {
        messageErreur.textContent = message;
    } else {
        messageErreurSalon.textContent = message;
    }

});

// Affichage des participants en temps réel
socket.on("participants", function (donnees) {

    const listeParticipants =
        document.getElementById("listeParticipants");

    const nombreParticipants =
        document.getElementById("nombreParticipants");

    // Vider l'ancienne liste
    listeParticipants.textContent = "";

    // Mettre à jour le nombre de participants
    nombreParticipants.textContent = donnees.pseudos.length;

    // Afficher chaque participant
    donnees.pseudos.forEach(function (pseudo) {

        const participant = document.createElement("li");

        participant.classList.add("participant");

        participant.textContent = pseudo;

        // Identifier le créateur du salon
        if (pseudo === donnees.createur) {
            participant.textContent += " (Créateur)";
            participant.classList.add("createur");
        }

        listeParticipants.appendChild(participant);

    });

});
// Reconnexion automatique après actualisation
socket.on("connect", function () {

    // Récupérer les informations sauvegardées
    const pseudo = sessionStorage.getItem("pseudo");
    const code = sessionStorage.getItem("codeSalon");

    // Vérifier que les informations existent
    if (pseudo && code) {

        pseudoActuel = pseudo;

        // Rejoindre automatiquement le salon
        socket.emit("rejoindre_salon", {
            pseudo: pseudo,
            code: code
        });

    }

});