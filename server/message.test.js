const Message = require('./Message');

// T4 : message vide, puis message de 501 caractères
test('un message normal est valide', () => {
  const m = new Message('Ali', 'Salut');
  expect(m.estValide()).toBe(true);
});

test('un message vide est refusé', () => {
  const m = new Message('Ali', '   ');
  expect(m.estValide()).toBe(false);
});

test('un message de 501 caractères est refusé', () => {
  const m = new Message('Ali', 'a'.repeat(501));
  expect(m.estValide()).toBe(false);
});
