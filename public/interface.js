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

// Messages d'erreur
const messageErreur = document.getElementById("messageErreur");
const messageErreurSalon = document.getElementById("messageErreurSalon");

// Création d'un salon
boutonCreer.addEventListener("click", function () {

    const pseudo = pseudoCreation.value.trim();

    messageErreur.textContent = "";

    // Vérification du pseudo
    if (pseudo === "") {
        messageErreur.textContent = "Veuillez saisir votre pseudo.";
        return;
    }

    // Envoi de la demande au serveur
    socket.emit("creerSalon", {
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

}

// Réception des informations du salon
socket.on("salon", function (donnees) {

    console.log("Salon :", donnees);

    afficherSalon(donnees);

});

// Réception des erreurs du serveur
socket.on("erreur", function (erreur) {

    console.error("Erreur du serveur :", erreur);

    let message;

    switch (erreur) {

        case "SALON_INTROUVABLE":
            message =
                "Ce salon n'existe pas. Veuillez vérifier le code saisi.";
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