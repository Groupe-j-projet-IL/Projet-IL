const { VideoYouTube, Playlist } = require('./playlist');

// T5 : un lien qui n'est pas un lien YouTube est refusé
test('un lien youtube.com valide est accepté', () => {
  const video = new VideoYouTube('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  expect(video.estValide()).toBe(true);
  expect(video.idYouTube).toBe('dQw4w9WgXcQ');
});
test('un texte qui n\'est pas un lien est refusé', () => {
  const video = new VideoYouTube('bonjour');
  expect(video.estValide()).toBe(false);
});

test('un lien d\'un autre site est refusé', () => {
  const video = new VideoYouTube('https://www.google.com/watch?v=dQw4w9WgXcQ');
  expect(video.estValide()).toBe(false);
});

test('videoSuivante passe à la vidéo suivante, puis renvoie null', () => {
  const p = new Playlist();
  p.ajouter(new VideoYouTube('https://youtu.be/aaaaaaaaaaa'));
  p.ajouter(new VideoYouTube('https://youtu.be/bbbbbbbbbbb'));
  expect(p.videoSuivante().idYouTube).toBe('bbbbbbbbbbb');
  expect(p.videoSuivante()).toBe(null);
});