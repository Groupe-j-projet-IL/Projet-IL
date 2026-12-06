
class Lecteur {
    constructor(socket) {
        this.socket = socket;
        this.player = null;
        this.pret = false;
        this.enSalon = false;
        this.videoId = null;

        // UC8 : seul le créateur demande la vidéo suivante
        this.estCreateur = false;
        this.demandeSuivanteEnvoyee = false;

        // Éviter de revenir à videos[0] après un changement
        this.videoPlaylistInitialisee = false;
        this.videoChoisieParServeur = false;

        // UC8 : seul le créateur demande la vidéo suivante
        this.estCreateur = false;
        this.demandeSuivanteEnvoyee = false;

        // Éviter de revenir à videos[0] après un changement
        this.videoPlaylistInitialisee = false;
        this.videoChoisieParServeur = false;

        this.etatServeur = {
            enLecture: false,
            positionSecondes: 0
        };

        this.dateEtat = Date.now();
        this.dernierEchantillon = null;
        this.ignorerDetectionJusqua = 0;

        // Identifier le créateur du salon
        this.socket.on("participants", (donnees) => {
            this.estCreateur =
                donnees.createurId === this.socket.id;
        });

        // Recevoir les mises à jour de lecture
        this.socket.on("maj_lecture", (etat) => {
            this.recevoirEtat(etat);
        });

        // Recevoir les mises à jour de playlist
// Recevoir les mises à jour de playlist
this.socket.on("playlist", (videos) => {
    this.recevoirPlaylist(videos);
});

// Récupérer la playlist initiale à l'arrivée dans le salon
// Récupérer la vidéo en cours à l'arrivée dans le salon
this.socket.on("salon", (donnees) => {
    this.enSalon = true;

    // Donner la priorité à la vidéo sélectionnée par le serveur
    if (donnees.lecture) {
        this.recevoirEtat(donnees.lecture);
    }

    // Récupérer la playlist initiale
    this.recevoirPlaylist(donnees.playlist || []);
});
    }

    initialiser() {
        this.player = new YT.Player("youtube-player", {
            height: "390",
            width: "640",

            events: {
                onReady: () => {
                    this.pret = true;
                    console.log("Lecteur YouTube prêt !");

                    if (this.videoId) {
                        this.player.cueVideoById(this.videoId);
                    }

                    this.appliquerEtat();

                    // Détecter les déplacements dans YouTube
                    setInterval(() => this.verifierPosition(), 500);

                    // Recalage toutes les 5 secondes
                    setInterval(() => this.recaler(), 5000);
                },

                onStateChange: (evenement) => {
                    this.changementEtatYouTube(evenement);
                }
            }
        });
    }

    rejoindreSalon(donnees) {
        this.enSalon = true;

        if (donnees.playlist) {
            this.recevoirPlaylist(donnees.playlist);
        }

        if (donnees.lecture) {
            this.recevoirEtat(donnees.lecture);
        } else {
            this.recevoirEtat({
                enLecture: false,
                positionSecondes: 0
            });
        }
    }

    recevoirPlaylist(videos) {
        if (!Array.isArray(videos) || videos.length === 0) {
            return;
        }

        // La playlist ne doit pas remettre videos[0]
        // si une vidéo a déjà été choisie.
        if (this.videoChoisieParServeur ||
            this.videoPlaylistInitialisee) {
            return;
        }

        const premiereVideo = videos[0];

        if (premiereVideo.idYouTube) {
            this.videoPlaylistInitialisee = true;
            this.chargerVideo(premiereVideo.idYouTube);
        }
    }

    chargerVideo(videoId) {
        if (videoId === this.videoId) {
            return;
        }

        this.videoId = videoId;
        // Masquer le message lorsqu'une vidéo est sélectionnée
        const messageLecteur = document.getElementById("messageLecteur");

        if (messageLecteur) {
            messageLecteur.hidden = true;
        }
        this.demandeSuivanteEnvoyee = false;
        this.ignorerDetectionJusqua = Date.now() + 2000;
        this.dernierEchantillon = null;

        if (this.pret) {
            this.player.cueVideoById(videoId);
            this.appliquerEtat();
        }
    }

    recevoirEtat(etat) {
        if (!etat ||
            !Number.isFinite(etat.positionSecondes)) {
            return;
        }

        // UC8 : la playlist est terminée
        if (etat.idYouTube === null) {
            this.videoChoisieParServeur = true;
            this.videoId = null;
            this.demandeSuivanteEnvoyee = false;
            this.dernierEchantillon = null;
            this.ignorerDetectionJusqua = Date.now() + 1500;

            this.etatServeur = {
                enLecture: false,
                positionSecondes: 0
            };

            this.dateEtat = Date.now();

            if (this.pret) {
                this.player.stopVideo();
            }

            console.log("Fin de la playlist");
            return;
        }

        // Mémoriser l'état avant de charger une nouvelle vidéo
        this.etatServeur = {
            enLecture: etat.enLecture === true,
            positionSecondes: etat.positionSecondes
        };

        this.dateEtat = Date.now();

        // UC8 : charger la vidéo indiquée par le serveur
        if (typeof etat.idYouTube === "string" &&
            etat.idYouTube.length > 0) {

            this.videoChoisieParServeur = true;

            if (etat.idYouTube !== this.videoId) {
                this.chargerVideo(etat.idYouTube);
                return;
            }

            this.demandeSuivanteEnvoyee = false;
        }

        this.appliquerEtat();
    }

    positionAttendue() {
        const position = this.etatServeur.positionSecondes;

        if (!this.etatServeur.enLecture) {
            return position;
        }

        const tempsEcoule =
            (Date.now() - this.dateEtat) / 1000;

        return position + tempsEcoule;
    }

    appliquerEtat() {
        if (!this.pret || !this.videoId) {
            return;
        }

        this.ignorerDetectionJusqua = Date.now() + 1500;

        const position = this.positionAttendue();
        const positionLocale = this.positionActuelle();

        if (Math.abs(positionLocale - position) > 0.5) {
            this.definirPosition(position);
        }

        if (this.etatServeur.enLecture) {
            this.demarrer();
        } else {
            this.pause();
        }

        this.dernierEchantillon = null;
    }

    changementEtatYouTube(evenement) {
        if (!this.pret || !this.enSalon || !this.videoId) {
            return;
        }

        const etat = evenement.data;

        // UC8 : détecter la fin de la vidéo
        if (etat === YT.PlayerState.ENDED) {
            if (this.estCreateur &&
                !this.demandeSuivanteEnvoyee) {

                this.demandeSuivanteEnvoyee = true;

                console.log("Demande de vidéo suivante");
                this.socket.emit("video_suivante");
            }

            return;
        }

        // Éviter les boucles causées par le serveur
        if (Date.now() < this.ignorerDetectionJusqua) {
            return;
        }

        if (etat === YT.PlayerState.PLAYING &&
            !this.etatServeur.enLecture) {
            this.demanderLecture();
        }

        if (etat === YT.PlayerState.PAUSED &&
            this.etatServeur.enLecture) {
            this.demanderPause();
        }
    }

    verifierPosition() {
        if (!this.pret || !this.enSalon || !this.videoId) {
            return;
        }

        const maintenant = Date.now();
        const position = this.positionActuelle();

        if (maintenant < this.ignorerDetectionJusqua) {
            this.dernierEchantillon = null;
            return;
        }

        if (this.dernierEchantillon !== null) {
            const precedent = this.dernierEchantillon;

            const tempsEcoule =
                (maintenant - precedent.date) / 1000;

            const progressionNormale =
                precedent.enLecture ? tempsEcoule : 0;

            const deplacement =
                position - precedent.position;

            if (Math.abs(
                deplacement - progressionNormale
            ) > 3) {

                this.demanderPosition(position);
                this.dernierEchantillon = null;

                this.ignorerDetectionJusqua =
                    maintenant + 1500;

                return;
            }
        }

        this.dernierEchantillon = {
            position: position,
            date: maintenant,
            enLecture:
                this.player.getPlayerState() ===
                YT.PlayerState.PLAYING
        };
    }

    recaler() {
        if (!this.pret || !this.enSalon || !this.videoId) {
            return;
        }

        const difference = Math.abs(
            this.positionActuelle() - this.positionAttendue()
        );

        if (difference > 0.5) {
            this.ignorerDetectionJusqua = Date.now() + 1500;

            this.definirPosition(this.positionAttendue());
            this.dernierEchantillon = null;
        }
    }

    demarrer() {
        if (this.pret) {
            this.player.playVideo();
        }
    }

    pause() {
        if (this.pret) {
            this.player.pauseVideo();
        }
    }

    demanderPause() {
        if (this.enSalon) {
            this.socket.emit("pause");
        }
    }

    demanderLecture() {
        if (this.enSalon) {
            this.socket.emit("lecture");
        }
    }

    demanderPosition(secondes) {
        if (this.enSalon &&
            Number.isFinite(secondes) &&
            secondes >= 0) {

            this.socket.emit("changer_position", secondes);
        }
    }

    definirPosition(secondes) {
        if (this.pret &&
            Number.isFinite(secondes) &&
            secondes >= 0) {

            this.player.seekTo(secondes, true);
        }
    }

    positionActuelle() {
        if (this.pret) {
            return this.player.getCurrentTime() || 0;
        }

        return 0;
    }
}
