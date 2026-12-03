const Utilisateur = require('./Utilisateur');

test('un pseudo de 2 à 20 caractères est valide', () => {
  const u = new Utilisateur('id1', 'Ilhem');
  expect(u.estPseudoValide()).toBe(true);
});

test('un pseudo trop court est refusé', () => {
  const u = new Utilisateur('id1', 'A');
  expect(u.estPseudoValide()).toBe(false);
});
test('un pseudo trop long est refusé', () => {
  const u = new Utilisateur('id1', 'a'.repeat(21));
  expect(u.estPseudoValide()).toBe(false);
});

test('les espaces autour du pseudo sont enlevés', () => {
  const u = new Utilisateur('id1', '  Ilhem  ');
  expect(u.pseudo).toBe('Ilhem');
});