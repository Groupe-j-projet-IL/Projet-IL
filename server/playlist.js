class VideoYouTube {
  constructor(url) {
    this.url = url;
    this.idYouTube = this.extraireId(url);
  }

  // Trouve l'identifiant YouTube (11 caractères) dans le lien, ou renvoie null
  extraireId(url) {
    let adresse;
    try {
      adresse = new URL(url);
    } catch (erreur) {
      return null; // ce n'est pas un lien
    }

    let id = null;
    if (adresse.hostname === "www.youtube.com" || adresse.hostname === "youtube.com") {
      id = adresse.searchParams.get("v");   // https://www.youtube.com/watch?v=ID
    } else if (adresse.hostname === "youtu.be") {
      id = adresse.pathname.slice(1);       // https://youtu.be/ID
    }

    if (id !== null && /^[A-Za-z0-9_-]{11}$/.test(id)) {
      return id;
    }
    return null;
  }

  estValide() {
    return this.idYouTube !== null;
  }
}

class Playlist {
  constructor() {
    this.videos = [];       // liste ordonnée de VideoYouTube
    this.indexCourant = 0;  // position de la vidéo en cours dans la liste
  }

  // UC8 : tout utilisateur ajoute une vidéo à la fin
  ajouter(v) {
    this.videos.push(v);
  }

  // UC9 : le créateur supprime la vidéo n° index
  supprimer(index) {
    if (index < 0 || index >= this.videos.length) {
      return;
    }
    this.videos.splice(index, 1);
    if (index < this.indexCourant) {
      this.indexCourant--;   // la vidéo en cours a reculé d'une place
    }
  }

  // UC9 : le créateur déplace la vidéo n° debut à la place n° fin
  deplacer(debut, fin) {
    if (debut < 0 || debut >= this.videos.length || fin < 0 || fin >= this.videos.length) {
      return;
    }
    const enCours = this.videos[this.indexCourant];
    const [video] = this.videos.splice(debut, 1);
    this.videos.splice(fin, 0, video);
    this.indexCourant = this.videos.indexOf(enCours);  // on retrouve la vidéo en cours
  }

  // UC8 : à la fin d'une vidéo, on passe à la suivante (null s'il n'y en a plus)
  videoSuivante() {
    if (this.indexCourant + 1 >= this.videos.length) {
      return null;
    }
    this.indexCourant++;
    return this.videos[this.indexCourant];
  }
}

function configurerPlaylist(io, socket, gestionnaire) {

  socket.on("ajouter_playlist", (lien) => {
    const salon = gestionnaire.trouverSalon(socket.data.code);

    if (!salon) {
      socket.emit("erreur", "Vous devez rejoindre un salon");
      return;
    }

    const video = new VideoYouTube(lien);

    if (!video.estValide()) {
      socket.emit("erreur", "Lien YouTube invalide");
      return;
    }

    salon.playlist.ajouter(video);
    io.to(salon.code).emit("playlist", salon.playlist.videos);
  });
socket.on("modifier_playlist", (donnees) => {
    const salon = gestionnaire.trouverSalon(socket.data.code);

    if (!salon) {
      socket.emit("erreur", "Vous devez rejoindre un salon");
      return;
    }
        if (!salon.estCreateur(socket.id)) {
      socket.emit("erreur", "Action réservée au créateur du salon");
      return;
    }

     if (donnees?.action === "supprimer") {
      salon.playlist.supprimer(donnees.index);
    } else if (donnees?.action === "deplacer") {
      salon.playlist.deplacer(donnees.debut, donnees.fin);
    } else {
      socket.emit("erreur", "Action inconnue");
      return;
    }

    io.to(salon.code).emit("playlist", salon.playlist.videos);

  });
   socket.on("video_suivante", () => {
    const salon = gestionnaire.trouverSalon(socket.data.code);

    if (!salon) {
      socket.emit("erreur", "Vous devez rejoindre un salon");
      return;
    }

    if (!salon.estCreateur(socket.id)) {
      socket.emit("erreur", "Action réservée au créateur du salon");
      return;
    }
        const video = salon.playlist.videoSuivante();

    if (video === null) {
      salon.etatLecture.pause();
      salon.etatLecture.definirPosition(0);
      io.to(salon.code).emit("maj_lecture", { enLecture: false, positionSecondes: 0, idYouTube: null });
      return;
    }

    salon.etatLecture.definirPosition(0);
    salon.etatLecture.demarrer();
    io.to(salon.code).emit("maj_lecture", { enLecture: true, positionSecondes: 0, idYouTube: video.idYouTube });

  });
}

module.exports = { VideoYouTube, Playlist, configurerPlaylist };