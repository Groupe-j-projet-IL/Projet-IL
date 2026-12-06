class VuePlaylist {

    constructor(socket) {

        this.socket = socket;

        // Compatibilité avec les deux interfaces
        this.liste = document.getElementById("listePlaylist")
            || document.getElementById("playlist");

        this.champ = document.getElementById("lienVideo")
            || document.getElementById("playlist-lien");

        this.bouton = document.getElementById("ajouterVideo")
            || document.getElementById("playlist-ajouter");

        this.estCreateur = false;
        this.videos = [];

        // Identification du créateur du salon
        this.socket.on("participants", (p) => {
            this.estCreateur = p.createurId === this.socket.id;
            this.afficher(this.videos);
        });

        // Réception de la playlist
        this.socket.on("playlist", (videos) => {
            this.afficher(videos);
        });

        // Chargement de la playlist à l'arrivée dans un salon
        this.socket.on("salon", (donnees) => {
            this.afficher(donnees.playlist || []);
        });

        // Ajouter une vidéo avec le bouton
        this.bouton.addEventListener("click", () => {
            this.ajouter(this.champ.value);
        });

        // Ajouter une vidéo avec la touche Entrée
        this.champ.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                this.ajouter(this.champ.value);
            }
        });

    }

    // Ajouter une vidéo
    ajouter(lien) {

        lien = lien.trim();

        if (lien === "" || !this.socket.connected) {
            return;
        }

        this.socket.emit("ajouter_playlist", lien);

        this.champ.value = "";
        this.champ.focus();

    }

    // Afficher les vidéos
    afficher(videos) {

        this.videos = videos;
        this.liste.innerHTML = "";

        // Playlist vide
        if (videos.length === 0) {

            const vide = document.createElement("li");
            vide.classList.add("playlist-vide");
            vide.textContent = "Aucune vidéo dans la playlist.";

            this.liste.appendChild(vide);
            return;

        }

        videos.forEach((video, index) => {

            const element = document.createElement("li");
            element.classList.add("video-playlist");

            const titre = document.createElement("span");
            titre.classList.add("titre-video");
            titre.textContent = (index + 1) + ". " + video.url;

            element.appendChild(titre);

            // Actions réservées au créateur
            if (this.estCreateur) {

                const actions = document.createElement("div");
                actions.classList.add("actions-playlist");

                // Monter une vidéo
                if (index > 0) {

                    const monter = document.createElement("button");
                    monter.textContent = "↑";
                    monter.classList.add("bouton-monter");
                    monter.title = "Monter la vidéo";

                    monter.addEventListener("click", () => {

                        this.socket.emit("modifier_playlist", {
                            action: "deplacer",
                            debut: index,
                            fin: index - 1
                        });

                    });

                    actions.appendChild(monter);

                }

                // Supprimer une vidéo
                const supprimer = document.createElement("button");
                supprimer.textContent = "Supprimer";
                supprimer.classList.add("bouton-supprimer");

                supprimer.addEventListener("click", () => {

                    this.socket.emit("modifier_playlist", {
                        action: "supprimer",
                        index: index
                    });

                });

                actions.appendChild(supprimer);
                element.appendChild(actions);

            }

            this.liste.appendChild(element);

        });

    }

}

const vuePlaylist = new VuePlaylist(socket);