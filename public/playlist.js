class VuePlaylist {
  constructor(socket) {
    this.socket = socket;
    this.liste = document.getElementById("playlist");
    this.champ = document.getElementById("playlist-lien");
    this.bouton = document.getElementById("playlist-ajouter");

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
    this.liste.innerHTML = "";
    videos.forEach((video) => {
      const element = document.createElement("li");
      element.textContent = video.url;
      this.liste.appendChild(element);
    });
  }
}

const vuePlaylist = new VuePlaylist(socket);