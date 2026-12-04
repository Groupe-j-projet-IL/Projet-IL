const Utilisateur = require('./Utilisateur');
const Salon = require('./Salon');
const GestionnaireSalons = require('./GestionnaireSalons');
function nouveauSalon() {
  const createur = new Utilisateur('id1', 'Ilhem');
  return new Salon('ABC234', '/?code=ABC234', createur);
}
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
test('le créateur est le premier membre du salon', () => {
  const salon = nouveauSalon();
  expect(salon.membres.length).toBe(1);
  expect(salon.createur.pseudo).toBe('Ilhem');
});

test('un nouveau membre est ajouté au salon', () => {
  const salon = nouveauSalon();
  salon.ajouterUtilisateur(new Utilisateur('id2', 'Ali'));
  expect(salon.membres.length).toBe(2);
});

test('un pseudo invalide est refusé', () => {
  const salon = nouveauSalon();
  expect(() => salon.ajouterUtilisateur(new Utilisateur('id2', 'A'))).toThrow('PSEUDO_INVALIDE');
});

test('le 11e membre est refusé', () => {
  const salon = nouveauSalon();
  for (let i = 2; i <= 10; i++) {
    salon.ajouterUtilisateur(new Utilisateur('id' + i, 'Membre' + i));
  }
  expect(salon.membres.length).toBe(10);
  expect(() => salon.ajouterUtilisateur(new Utilisateur('id11', 'Membre11'))).toThrow('SALON_PLEIN');
});

test('le même utilisateur ne peut pas entrer deux fois', () => {
  const salon = nouveauSalon();
  expect(() => salon.ajouterUtilisateur(new Utilisateur('id1', 'Ilhem'))).toThrow('DEJA_MEMBRE');
});

test('quand le créateur part, le plus ancien devient créateur', () => {
  const salon = nouveauSalon();
  salon.ajouterUtilisateur(new Utilisateur('id2', 'Ali'));
  salon.ajouterUtilisateur(new Utilisateur('id3', 'Amnay'));
  salon.retirerUtilisateur('id1');
  expect(salon.createur.pseudo).toBe('Ali');
});
test('le code du salon fait 6 caractères, sans O, 0, I ni 1', () => {
  const gestionnaire = new GestionnaireSalons();
  for (let i = 0; i < 50; i++) {
    const salon = gestionnaire.creerSalon('id' + i, 'Membre' + i);
    expect(salon.code.length).toBe(6);
    expect(salon.code).not.toMatch(/[O0I1]/);
  }
});

test('on retrouve un salon par son code, même en minuscules et avec des espaces', () => {
  const gestionnaire = new GestionnaireSalons();
  const salon = gestionnaire.creerSalon('id1', 'Ilhem');
  const codeMalTape = '  ' + salon.code.toLowerCase() + '  ';
  expect(gestionnaire.trouverSalon(codeMalTape)).toBe(salon);
});

test('rejoindre un salon qui n\'existe pas est refusé', () => {
  const gestionnaire = new GestionnaireSalons();
  expect(() => gestionnaire.rejoindreSalon('ABC234', 'id2', 'Ali')).toThrow('SALON_INTROUVABLE');
});

test('le salon est supprimé quand le dernier membre part', () => {
  const gestionnaire = new GestionnaireSalons();
  const salon = gestionnaire.creerSalon('id1', 'Ilhem');
  gestionnaire.quitterSalon(salon.code, 'id1');
  expect(gestionnaire.trouverSalon(salon.code)).toBe(null);
});

test('le salon reste quand il reste des membres', () => {
  const gestionnaire = new GestionnaireSalons();
  const salon = gestionnaire.creerSalon('id1', 'Ilhem');
  gestionnaire.rejoindreSalon(salon.code, 'id2', 'Ali');
  gestionnaire.quitterSalon(salon.code, 'id1');
  expect(gestionnaire.trouverSalon(salon.code)).toBe(salon);
});
test('deux membres ne peuvent pas avoir le même pseudo', () => {
  const salon = nouveauSalon();
  expect(() => salon.ajouterUtilisateur(new Utilisateur('id2', 'ilhem'))).toThrow('PSEUDO_DEJA_PRIS');
});
test('après un F5, le créateur reprend sa place et reste créateur', () => {
  const salon = nouveauSalon();
  salon.ajouterUtilisateur(new Utilisateur('id2', 'Ali'));
  salon.mettreEnAttente('id1');
  const membre = salon.reprendrePlace('Ilhem', 'id1-nouveau');
  expect(membre).not.toBe(null);
  expect(salon.estCreateur('id1-nouveau')).toBe(true);
  expect(salon.membres.length).toBe(2);
});

test('on ne reprend pas la place de quelqu\'un qui n\'est pas en attente', () => {
  const salon = nouveauSalon();
  expect(salon.reprendrePlace('Ilhem', 'id9')).toBe(null);
  expect(salon.estCreateur('id1')).toBe(true);
});
test('le créateur qui revient après un F5 retrouve son rôle', () => {
  const gestionnaire = new GestionnaireSalons();
  const salon = gestionnaire.creerSalon('id1', 'Ilhem');
  gestionnaire.rejoindreSalon(salon.code, 'id2', 'Ali');
  salon.mettreEnAttente('id1');
  gestionnaire.rejoindreSalon(salon.code, 'id1-nouveau', 'Ilhem');
  expect(salon.estCreateur('id1-nouveau')).toBe(true);
  expect(salon.membres.length).toBe(2);
});