class VuePlaylist {
   constructor(socket) {
    this.socket = socket;
    this.liste = document.getElementById("playlist");
    this.champ = document.getElementById("playlist-lien");
    this.bouton = document.getElementById("playlist-ajouter");

    this.estCreateur = false;
    this.videos = [];

    this.socket.on("participants", (p) => {
      this.estCreateur = p.createurId === this.socket.id;
      this.afficher(this.videos);
    });

    this.socket.on("playlist", (videos) => this.afficher(videos));

    this.bouton.addEventListener("click", () => {
      this.ajouter(this.champ.value);
      this.champ.value = "";
    });
  }

  ajouter(lien) {
    this.socket.emit("ajouter_playlist", lien);
  }

   afficher(videos) {
    this.videos = videos;
    this.liste.innerHTML = "";

    videos.forEach((video, index) => {
      const element = document.createElement("li");
      element.textContent = video.url + " ";

      if (this.estCreateur) {
        if (index > 0) {
          const monter = document.createElement("button");
          monter.textContent = "↑";
          monter.addEventListener("click", () => {
            this.socket.emit("modifier_playlist", { action: "deplacer", debut: index, fin: index - 1 });
          });
          element.appendChild(monter);
        }

        const supprimer = document.createElement("button");
        supprimer.textContent = "Supprimer";
        supprimer.addEventListener("click", () => {
                    this.socket.emit("modifier_playlist", { action: "supprimer", index });
        });
        element.appendChild(supprimer);
      }

      this.liste.appendChild(element);
    });
  }
}

const vuePlaylist = new VuePlaylist(socket);