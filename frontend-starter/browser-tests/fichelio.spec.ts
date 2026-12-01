import { expect, Page, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const password = 'Fichelio-demo-2026!';
const suffix = randomUUID().slice(0, 7);
const demo = (file: string) => path.resolve('../demo', file);
const writesEvidence = process.env.FICHELIO_CAPTURES === '1';

async function signUp(page: Page, name: string) {
  await page.goto('/inscription');
  await page.getByLabel('Nom public').fill(name);
  await page.getByLabel('Adresse e-mail').fill(`${name.split(' ')[0].toLowerCase()}-${suffix}@example.test`);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('heading', { name: 'Bonjour, ' + name })).toBeVisible();
}

async function publish(page: Page, options: {
  title: string; kind: string; description: string; public: boolean;
  file: string | { name: string; mimeType: string; buffer: Buffer };
}) {
  await page.goto('/deposer');
  await page.locator('#upload').setInputFiles(typeof options.file === 'string' ? demo(options.file) : options.file);
  await page.getByLabel('Titre').fill(options.title);
  await page.getByLabel('Description').fill(options.description);
  await page.getByLabel('Matière').selectOption({ label: 'Développement web' });
  await page.getByLabel('Type', { exact: false }).selectOption({ label: options.kind });
  await page.getByLabel('Mots-clés').fill('Angular, composants');
  if (options.public) await page.getByRole('radio', { name: /Public/ }).check();
  await page.getByRole('button', { name: 'Déposer la ressource' }).click();
  await expect(page.getByRole('heading', { name: options.title })).toBeVisible();
  return new URL(page.url()).pathname;
}

async function fileStatus(page: Page, resource: string) {
  return page.evaluate(async url => {
    const token = localStorage.getItem('fichelio_token');
    const headers = token ? { Authorization: 'Bearer ' + token } : undefined;
    return (await fetch(url, { headers })).status;
  }, '/api' + resource.replace('/ressources/', '/resources/') + '/file');
}

async function capture(page: Page, filename: string, fullPage = false) {
  if (writesEvidence) {
    await page.screenshot({ path: path.resolve('../evidence', filename), fullPage, animations: 'disabled' });
  }
}

test('bibliothèque publique, invitations, partage et révocation sur Chrome', async ({ browser, page }) => {
  const health = await page.request.get('/api/health');
  expect(await health.json()).toMatchObject({ status: 'ok', demo: true });
  const anonymous = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const bobContext = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const outsiderContext = await browser.newContext();
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1, hasTouch: true });
  const tablet = await browser.newContext({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1 });
  const visitor = await anonymous.newPage();
  const bob = await bobContext.newPage();
  const outsider = await outsiderContext.newPage();
  const mobilePage = await mobile.newPage();
  const tabletPage = await tablet.newPage();
  const errors: string[] = [];
  for (const browserPage of [page, visitor, bob, outsider, mobilePage, tabletPage]) {
    browserPage.on('pageerror', error => errors.push(error.message));
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  await signUp(page, 'Alice Démo');
  const publicDoc = await publish(page, {
    title: 'Composants et signaux Angular', kind: 'Fiche de révision',
    description: 'Une fiche sur les composants standalone, les signaux et l’injection de dépendances.',
    file: 'fiche-angular.pdf', public: true,
  });
  const officeDoc = await publish(page, {
    title: 'Trame de compte rendu de TP', kind: 'TD/TP',
    description: 'Un modèle bureautique à compléter pour présenter une démarche et ses résultats.',
    file: 'modele-cours.docx', public: true,
  });
  const otherDoc = await publish(page, {
    title: 'Exercices de programmation web', kind: 'Annale',
    description: 'Deux exercices sur les formulaires Angular et le contrôle d’accès.',
    file: 'annale-miage.pdf', public: true,
  });
  await visitor.goto('/');
  await expect(visitor.getByRole('link', { name: 'Dépôt GitHub' })).toHaveAttribute('href', 'https://github.com/Estugua-03/fichelio');
  await expect(visitor.getByRole('link', { name: 'Composants et signaux Angular' }).first()).toBeVisible();
  await capture(visitor, 'accueil-ordinateur.png', true);
  await visitor.keyboard.press('Tab');
  await expect(visitor.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
  await mobilePage.goto('/');
  await expect(mobilePage.getByRole('heading', { name: 'Vos cours, à portée de fiche.' })).toBeVisible();
  await expect(mobilePage.getByRole('link', { name: 'Composants et signaux Angular' }).first()).toBeVisible();
  expect(await mobilePage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await capture(mobilePage, 'accueil-mobile.png', true);
  await tabletPage.goto('/');
  await expect(tabletPage.getByRole('heading', { name: 'Vos cours, à portée de fiche.' })).toBeVisible();
  expect(await tabletPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);

  await visitor.getByRole('link', { name: 'Explorer les ressources' }).click();
  await expect(visitor.getByRole('heading', { name: 'Explorer les ressources' })).toBeVisible();
  await expect(visitor.getByRole('link', { name: 'Composants et signaux Angular' }).first()).toBeVisible();
  await visitor.mouse.move(0, 0);
  await capture(visitor, 'explorer.png');
  await visitor.getByRole('searchbox', { name: 'Rechercher des ressources' }).fill('Angular');
  await visitor.getByRole('button', { name: 'Rechercher', exact: true }).click();
  await expect(visitor).toHaveURL(/q=Angular/);
  await visitor.getByRole('combobox', { name: 'Type', exact: true }).selectOption('Fiche de révision');
  await expect(visitor).toHaveURL(/kind=Fiche/);
  await expect(visitor.getByRole('link', { name: 'Composants et signaux Angular' }).first()).toBeVisible();
  await visitor.goto(publicDoc);
  await visitor.getByRole('button', { name: 'Afficher l’aperçu' }).click();
  await expect(visitor.locator('iframe')).toHaveAttribute('src', /^blob:/);
  await visitor.getByRole('button', { name: 'Fermer l’aperçu' }).click();
  const downloadPromise = visitor.waitForEvent('download');
  await visitor.getByRole('button', { name: 'Télécharger' }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('fiche-angular.pdf');
  await visitor.goto(officeDoc);
  await expect(visitor.getByText('Téléchargez ce document pour l’ouvrir dans une application compatible.')).toBeVisible();

  const imageDoc = await publish(page, {
    title: 'Image de vérification', kind: 'Autre', description: 'Fichier PNG fictif pour les tests.',
    file: { name: 'controle.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lY/0AAAAASUVORK5CYII=', 'base64') },
    public: false,
  });
  await page.getByRole('button', { name: 'Afficher l’aperçu' }).click();
  const preview = page.locator('.preview img');
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1);

  await signUp(bob, 'Bob Démo');
  await mobilePage.goto('/login');
  await mobilePage.getByLabel('Adresse e-mail').fill(`bob-${suffix}@example.test`);
  await mobilePage.getByLabel('Mot de passe').fill(password);
  await mobilePage.getByRole('button', { name: 'Se connecter' }).click();
  await expect(mobilePage.getByRole('heading', { name: 'Bonjour, Bob Démo' })).toBeVisible();
  await mobilePage.getByRole('button', { name: 'Navigation principale' }).click();
  await expect(mobilePage.getByRole('link', { name: 'Partagés avec moi' })).toBeVisible();
  await capture(mobilePage, 'menu-mobile.png');
  await mobilePage.getByRole('link', { name: 'Partagés avec moi' }).click();
  await expect(mobilePage.getByRole('heading', { name: 'Partagés avec moi' })).toBeVisible();
  await expect(mobilePage.getByRole('button', { name: 'Navigation principale' })).toHaveAttribute('aria-expanded', 'false');
  await signUp(outsider, 'Charlie Démo');
  await page.goto('/amis?vue=recherche');
  await page.getByRole('searchbox', { name: 'Nom public' }).fill('Bob');
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
  await expect(page.getByText('Bob Démo').first()).toBeVisible();
  const person = page.getByRole('listitem').filter({ hasText: 'Bob Démo' });
  await person.getByRole('button', { name: 'Inviter' }).last().click();
  await expect(page.getByText('Invitation envoyée.', { exact: true })).toBeVisible();
  await bob.goto('/amis?vue=recues');
  await bob.getByRole('button', { name: 'Accepter' }).click();
  await expect(bob.getByText('Invitation acceptée.')).toBeVisible();

  const privateDoc = await publish(page, {
    title: 'Annale privée de programmation web', kind: 'Annale',
    description: 'Une annale fictive réservée aux camarades à qui Alice donne accès.',
    file: 'annale-miage.pdf', public: false,
  });
  await page.getByRole('checkbox', { name: 'Bob Démo' }).check();
  await page.getByRole('button', { name: 'Accorder l’accès' }).click();
  await expect(page.getByText('Accès accordé.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retirer l’accès' })).toBeVisible();
  await capture(page, 'partage-prive.png', true);
  await bob.goto('/accueil');
  await expect(bob.getByRole('link', { name: 'Annale privée de programmation web' })).toBeVisible();
  await capture(bob, 'accueil-connecte.png', true);
  await bob.goto('/partages');
  await bob.getByRole('link', { name: 'Annale privée de programmation web' }).click();
  expect(await fileStatus(bob, privateDoc)).toBe(200);
  expect(await fileStatus(outsider, privateDoc)).toBe(404);
  expect(await fileStatus(visitor, privateDoc)).toBe(404);
  await page.getByRole('button', { name: 'Retirer l’accès' }).click();
  await expect(page.getByText('Accès retiré.')).toBeVisible();
  expect(await fileStatus(bob, privateDoc)).toBe(404);
  await bob.reload();
  await expect(bob.getByRole('heading', { name: 'Ressource indisponible' })).toBeVisible();

  await page.getByRole('link', { name: 'Modifier', exact: true }).click();
  await page.getByRole('radio', { name: /Public/ }).check();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByText('Modifications enregistrées.')).toBeVisible();
  expect(await fileStatus(visitor, privateDoc)).toBe(200);
  await page.getByRole('link', { name: 'Modifier', exact: true }).click();
  await page.getByRole('radio', { name: /Privé/ }).check();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByText('Modifications enregistrées.')).toBeVisible();
  expect(await fileStatus(visitor, privateDoc)).toBe(404);
  expect(await fileStatus(bob, privateDoc)).toBe(404);

  await page.getByRole('checkbox', { name: 'Bob Démo' }).check();
  await page.getByRole('button', { name: 'Accorder l’accès' }).click();
  await expect(page.getByText('Accès accordé.', { exact: true })).toBeVisible();
  await page.goto('/amis');
  await page.getByRole('button', { name: 'Retirer', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Retirer', exact: true }).click();
  await expect(page.getByText('Ami retiré et accès révoqués.')).toBeVisible();
  expect(await fileStatus(bob, privateDoc)).toBe(404);
  await page.goto('/mes-ressources');
  await expect(page.getByRole('link', { name: 'Modifier Annale privée de programmation web' })).toBeVisible();
  await capture(page, 'mes-ressources.png');
  await page.getByRole('button', { name: 'Supprimer Annale privée de programmation web' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Annuler' })).toBeFocused();
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(page.getByText('Ressource supprimée.')).toBeVisible();
  expect(await fileStatus(page, privateDoc)).toBe(404);

  await bob.evaluate(() => localStorage.setItem('fichelio_token', 'invalid-demo-token'));
  await bob.goto('/profil');
  await expect(bob).toHaveURL(/session=expired/);
  await expect(bob.getByText('Votre session a expiré. Connectez-vous à nouveau.')).toBeVisible();
  await page.goto('/profil');
  await expect(page.getByLabel('Nom public')).toHaveValue('Alice Démo');
  await page.getByLabel('Nom public').fill('Alice Démonstration');
  await page.getByRole('button', { name: 'Enregistrer mon profil' }).click();
  await expect(page.getByText('Profil enregistré.')).toBeVisible();

  // Le serveur utilisé par ce scénario doit pointer vers la base dédiée de démonstration.
  for (const doc of [publicDoc, officeDoc, otherDoc, imageDoc]) {
    const response = await page.evaluate(async url => {
      const token = localStorage.getItem('fichelio_token');
      return (await fetch('/api' + url.replace('/ressources/', '/resources/'), { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })).status;
    }, doc);
    expect(response).toBe(204);
  }
  expect(errors).toEqual([]);
  await Promise.all([anonymous.close(), bobContext.close(), outsiderContext.close(), mobile.close(), tablet.close()]);
});
