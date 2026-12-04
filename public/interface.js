// Connexion au serveur Socket.IO
const socket = io();

// Récupération des champs de saisie
const pseudoCreation = document.getElementById("pseudoCreation");
const pseudoConnexion = document.getElementById("pseudoConnexion");
const codeSalon = document.getElementById("codeSalon");

// Récupération des boutons
const boutonCreer = document.getElementById("creerSalon");
const boutonRejoindre = document.getElementById("rejoindreSalon");

// Zone d'affichage des erreurs
const messageErreur = document.getElementById("messageErreur");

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

// Réception des informations du salon
socket.on("salon", function (donnees) {

    messageErreur.textContent = "";

    console.log("Salon :", donnees);

    alert("Vous avez rejoint le salon : " + donnees.code);

});

// Réception des erreurs du serveur
socket.on("erreur", function (erreur) {

    console.error("Erreur du serveur :", erreur);

    switch (erreur) {

        case "SALON_INTROUVABLE":
            messageErreur.textContent =
                "Ce salon n'existe pas. Veuillez vérifier le code saisi.";
            break;

        default:
            messageErreur.textContent =
                "Une erreur est survenue. Veuillez réessayer.";
    }

});