const { depasseLimite } = require('./chat');

// T12 : 6 messages envoyés en moins de 5 secondes
test('après 5 messages en moins de 5 secondes, le suivant est refusé', () => {
  const maintenant = Date.now();
  const envois = [maintenant - 4000, maintenant - 3000, maintenant - 2000, maintenant - 1000, maintenant - 500];
  expect(depasseLimite(envois, maintenant)).toBe(true);
});

test('avec seulement 4 messages récents, on peut encore envoyer', () => {
  const maintenant = Date.now();
  const envois = [maintenant - 3000, maintenant - 2000, maintenant - 1000, maintenant - 500];
  expect(depasseLimite(envois, maintenant)).toBe(false);
});