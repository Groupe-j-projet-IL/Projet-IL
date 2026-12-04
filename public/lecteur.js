
class Lecteur {
    constructor(socket) {
        this.socket = socket;
        this.player = null;
        this.pret = false;
        this.enSalon = false;
        this.videoId = "JxZxAxDaSdE";

        this.etatServeur = {
            enLecture: false,
            positionSecondes: 0
        };

        this.dateEtat = Date.now();
        this.dernierEchantillon = null;
        this.ignorerDetectionJusqua = 0;

        // Recevoir les changements du serveur
        this.socket.on("maj_lecture", (etat) => {
            this.recevoirEtat(etat);
        });

        // Recevoir les mises à jour de la playlist
        this.socket.on("playlist", (videos) => {
            this.recevoirPlaylist(videos);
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

                    this.player.cueVideoById(this.videoId);
                    this.appliquerEtat();

                    // Surveillance des déplacements dans la vidéo
                    setInterval(() => this.verifierPosition(), 500);

                    // Recalage périodique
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

        const premiereVideo = videos[0];

        if (premiereVideo.idYouTube) {
            this.chargerVideo(premiereVideo.idYouTube);
        }
    }

    chargerVideo(videoId) {
        if (videoId === this.videoId) {
            return;
        }

        this.videoId = videoId;
        this.ignorerDetectionJusqua = Date.now() + 2000;
        this.dernierEchantillon = null;

        if (this.pret) {
            this.player.cueVideoById(videoId);
            this.appliquerEtat();
        }
    }

    recevoirEtat(etat) {
        if (!etat || !Number.isFinite(etat.positionSecondes)) {
            return;
        }

        this.etatServeur = {
            enLecture: etat.enLecture === true,
            positionSecondes: etat.positionSecondes
        };

        this.dateEtat = Date.now();
        this.appliquerEtat();
    }

    positionAttendue() {
        const position = this.etatServeur.positionSecondes;

        if (!this.etatServeur.enLecture) {
            return position;
        }

        const tempsEcoule = (Date.now() - this.dateEtat) / 1000;
        return position + tempsEcoule;
    }

    appliquerEtat() {
        if (!this.pret) {
            return;
        }

        this.ignorerDetectionJusqua = Date.now() + 1500;

        const position = this.positionAttendue();
        const positionLocale = this.positionActuelle();

        if (Math.abs(positionLocale - position) > 2) {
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
        if (!this.pret || !this.enSalon) {
            return;
        }

        if (Date.now() < this.ignorerDetectionJusqua) {
            return;
        }

        const etat = evenement.data;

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
        if (!this.pret || !this.enSalon) {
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

            // Détecter un saut important dans la barre YouTube
            if (Math.abs(deplacement - progressionNormale) > 3) {
                this.demanderPosition(position);
                this.dernierEchantillon = null;
                this.ignorerDetectionJusqua = maintenant + 1500;
                return;
            }
        }

        this.dernierEchantillon = {
            position: position,
            date: maintenant,
            enLecture:
                this.player.getPlayerState() === YT.PlayerState.PLAYING
        };
    }

    recaler() {
        if (!this.pret || !this.enSalon) {
            return;
        }

        const difference = Math.abs(
            this.positionActuelle() - this.positionAttendue()
        );

        if (difference > 2) {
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
