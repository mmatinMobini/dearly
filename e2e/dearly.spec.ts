import { expect, test, type Page } from '@playwright/test';

/**
 * Dearly end-to-end journeys. These run against the local demo backend, which
 * mirrors the Supabase contracts (auth, owner-scoped repository, private share
 * links) inside the browser so no credentials or network are required.
 */

async function enterDemoWorkspace(page: Page) {
  await page.goto('/auth/sign-in');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await page.getByRole('button', { name: 'Explore the demo workspace' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/,\s*Maya\.$/);
}

test('studio: edit with autosave, preview, publish, open the live page, then unpublish', async ({
  page,
  context,
}) => {
  await enterDemoWorkspace(page);

  // Seeded workspace shows every demo project.
  await page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: 'Birthdays' }).click();
  await expect(page).toHaveURL(/\/dashboard\/birthdays$/);
  for (const title of [
    'Maya’s Golden Hour',
    'Noah Turns Thirty',
    'Mom’s Garden Party',
    'Theo’s Peach Soda Summer',
  ]) {
    await expect(page.getByRole('link', { name: `Open studio for ${title}` })).toBeVisible();
  }

  // Open the seeded draft in the studio.
  await page.getByRole('link', { name: 'Open studio for Noah Turns Thirty' }).click();
  await expect(page).toHaveURL(/\/dashboard\/birthdays\/[0-9a-f-]+\/edit$/);
  const studioUrl = page.url();
  await expect(page.locator('header h1')).toHaveText('Noah Turns Thirty');
  await expect(page.getByText('All changes saved')).toBeVisible();

  // Edit the title in the Details tab and watch the autosave lifecycle.
  await page.getByRole('tab', { name: 'Details' }).click();
  const titleInput = page.locator('#studio-title');
  await expect(titleInput).toHaveValue('Noah Turns Thirty');
  await titleInput.fill('Noah’s Big Thirty');
  await page.getByRole('button', { name: 'Apply changes' }).click();
  await expect(page.locator('header h1')).toHaveText('Noah’s Big Thirty');
  await expect(page.getByText('Unsaved changes')).toBeVisible();
  await expect(page.getByText('All changes saved')).toBeVisible({ timeout: 10_000 });

  // Reloading proves the edit was persisted through the repository.
  await page.reload();
  await expect(page.locator('header h1')).toHaveText('Noah’s Big Thirty');
  await expect(page.getByText('All changes saved')).toBeVisible();

  // Preview reflects the saved copy.
  await page.getByRole('button', { name: 'Preview experience' }).click();
  await expect(page).toHaveURL(/\/preview$/);
  await expect(page.getByRole('link', { name: 'Back to studio' })).toBeVisible();
  await expect(page.getByText('Only you can see this preview')).toBeVisible();
  await page.getByRole('button', { name: 'Open your surprise' }).click();
  await expect(page.getByRole('heading', { name: 'Happy birthday, old friend.' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to studio' }).click();
  await expect(page).toHaveURL(studioUrl);

  // Publish and capture the private share link from the success dialog.
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'It’s live.' });
  await expect(dialog).toBeVisible();
  const openLink = dialog.getByRole('link', { name: 'Open the celebration' });
  const href = await openLink.getAttribute('href');
  expect(href).toMatch(/^\/b\/[A-Za-z0-9_-]{24}$/);
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Unpublish birthday' })).toBeVisible();

  // Open the live page as a recipient would (separate tab, same browser storage).
  const publicPage = await context.newPage();
  await publicPage.goto(href!);
  await expect(publicPage.getByRole('heading', { level: 1 })).toContainText('Happy birthday,');
  await expect(publicPage.getByRole('heading', { level: 1 })).toContainText('Noah.');
  await expect(publicPage.getByText('Noah’s Big Thirty')).toBeVisible();
  await expect(publicPage.getByText('Made just for Noah')).toBeVisible();

  // Walk through the live experience: opening, envelope, cake, gallery, music state.
  await publicPage.getByRole('button', { name: 'Open your surprise' }).click();
  const stage = publicPage.getByRole('main', { name: 'Birthday experience for Noah' });
  await expect(stage).toBeVisible();
  await expect(publicPage.getByRole('heading', { name: 'Happy birthday, old friend.' })).toBeVisible();

  await publicPage.getByRole('button', { name: 'Open the envelope' }).click();
  await expect(publicPage.getByRole('button', { name: 'Close the envelope' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );

  await publicPage.getByRole('button', { name: 'Blow out all candles' }).click();
  await expect(publicPage.getByText('Wish made', { exact: true })).toBeVisible();
  await expect(publicPage.getByRole('button', { name: 'Light them again' })).toBeVisible();

  await publicPage
    .getByRole('button', { name: 'View photo 1 of 3: The road trip where we got spectacularly lost.' })
    .click();
  const lightbox = publicPage.getByRole('dialog', { name: 'Photo viewer: photo 1 of 3' });
  await expect(lightbox).toBeVisible();
  await lightbox.getByRole('button', { name: 'Next photo' }).click();
  await expect(publicPage.getByRole('dialog', { name: 'Photo viewer: photo 2 of 3' })).toBeVisible();
  await publicPage.keyboard.press('Escape');
  await expect(publicPage.getByRole('dialog')).toHaveCount(0);

  // Noah's draft has no music yet, so no music control should be offered.
  await expect(publicPage.getByRole('button', { name: /background music/i })).toHaveCount(0);
  await expect(publicPage.getByText('The voice note isn’t here yet')).toBeVisible();
  await expect(publicPage.getByRole('link', { name: 'Made with Dearly' })).toBeVisible();

  // Unpublish from the studio: the private link stops working immediately.
  await page.bringToFront();
  await page.getByRole('button', { name: 'Unpublish birthday' }).click();
  await expect(page.getByText('Moved back to drafts. The public link is paused.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toBeVisible();

  await publicPage.reload();
  await expect(publicPage.getByRole('heading', { name: 'This celebration isn’t available.' })).toBeVisible();
  await expect(publicPage.getByRole('link', { name: 'Make a birthday with Dearly' })).toBeVisible();

  await publicPage.close();
});

test('published demo page plays with real media and never autoplays audio', async ({ page }) => {
  await enterDemoWorkspace(page);

  await page
    .getByRole('navigation', { name: 'Workspace' })
    .getByRole('link', { name: 'Birthdays' })
    .click();
  await expect(page.getByRole('link', { name: 'Open studio for Maya’s Golden Hour' })).toBeVisible();

  // A published page exposes its private link from the studio header.
  await page.getByRole('link', { name: 'Open studio for Maya’s Golden Hour' }).click();
  await expect(page.locator('header h1')).toHaveText('Maya’s Golden Hour');
  const publicUrl = await page
    .locator('header')
    .getByRole('link', { name: 'Open public page in a new tab' })
    .getAttribute('href');
  expect(publicUrl).toMatch(/\/b\/[A-Za-z0-9_-]{24}$/);

  await page.goto(publicUrl!);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Maya.');
  // No audio element exists before the recipient chooses to begin.
  await expect(page.locator('audio')).toHaveCount(0);

  await page.getByRole('button', { name: 'Open your surprise' }).click();
  await expect(page.getByRole('button', { name: 'Open the envelope' })).toBeVisible();

  // Background music is mounted paused; playback only starts on an explicit press.
  const musicToggle = page.getByRole('button', { name: 'Play background music' });
  await expect(musicToggle).toBeVisible();
  await expect(musicToggle).toHaveAttribute('aria-pressed', 'false');
  const musicAudio = page.locator('audio[aria-label^="Background music"]');
  await expect(musicAudio).toHaveAttribute('preload', 'none');
  expect(await musicAudio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(true);

  await musicToggle.click();
  await expect(page.getByRole('button', { name: 'Pause background music' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Now playing')).toBeVisible();
  await page.getByRole('button', { name: 'Pause background music' }).click();
  await expect(page.getByRole('button', { name: 'Play background music' })).toHaveAttribute('aria-pressed', 'false');

  // Voice note: explicit play, then pause.
  const voiceToggle = page.getByRole('button', { name: 'Play voice message' });
  await voiceToggle.click();
  await expect(page.getByRole('button', { name: 'Pause voice message' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause voice message' }).click();
  await expect(voiceToggle).toBeVisible();

  // Replay returns to the cover and tears down the music dock.
  await page.getByRole('button', { name: 'Replay from the beginning' }).click();
  await expect(page.getByRole('button', { name: 'Open your surprise' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play background music' })).toHaveCount(0);
});

test('studio media: uploads a photo, saves a caption, and persists both across reloads', async ({ page }) => {
  await enterDemoWorkspace(page);

  await page
    .getByRole('navigation', { name: 'Workspace' })
    .getByRole('link', { name: 'Birthdays' })
    .click();
  await page.getByRole('link', { name: 'Open studio for Noah Turns Thirty' }).click();
  await expect(page.locator('header h1')).toHaveText('Noah Turns Thirty');

  await page.getByRole('tab', { name: 'Media' }).click();
  const gallery = page.getByRole('list', { name: 'Gallery photos' });
  await expect(gallery.getByRole('listitem')).toHaveCount(3);

  // A 1×1 PNG is enough to exercise validation, decoding, storage, and URL resolution.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    'base64',
  );
  await page.locator('input[aria-label="Choose photos to upload"]').setInputFiles({
    name: 'rooftop-night.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(gallery.getByRole('listitem')).toHaveCount(4);

  // Captions save on blur; pressing Enter commits the field.
  const captionInput = page.getByLabel('Caption for photo 4');
  await captionInput.fill('Fresh from the upload test');
  await captionInput.press('Enter');

  // Wait until the local demo database (the persistence layer in demo mode)
  // holds the uploaded asset and its caption before reloading.
  await page.waitForFunction(
    ({ key, caption }) => {
      const raw = window.localStorage.getItem(key);
      if (!raw) return false;
      try {
        const parsed = JSON.parse(raw) as {
          pages?: Array<{ title: string; media?: Array<{ caption: string }> }>;
        };
        return Boolean(
          parsed.pages?.some(
            (item) => item.title === 'Noah Turns Thirty' && item.media?.some((asset) => asset.caption === caption),
          ),
        );
      } catch {
        return false;
      }
    },
    { key: 'dearly.local.db.v1', caption: 'Fresh from the upload test' },
  );

  // A full reload rebuilds the studio from persisted state only.
  await page.reload();
  await expect(page.locator('header h1')).toHaveText('Noah Turns Thirty');
  await page.getByRole('tab', { name: 'Media' }).click();
  await expect(gallery.getByRole('listitem')).toHaveCount(4);
  await expect(page.getByLabel('Caption for photo 4')).toHaveValue('Fresh from the upload test');
  await expect
    .poll(() =>
      gallery
        .getByRole('img', { name: 'Fresh from the upload test' })
        .evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(page.getByText('All changes saved')).toBeVisible();
});

test('wizard creates a new birthday and persists details across steps', async ({ page }) => {
  await enterDemoWorkspace(page);

  await page.getByRole('link', { name: 'New birthday' }).first().click();
  await expect(page).toHaveURL(/\/dashboard\/birthdays\/new$/);
  await expect(page.getByRole('heading', { name: 'Who is this birthday for?' })).toBeVisible();

  await page.locator('#recipientName').fill('Ava');
  await page.locator('#relationship').fill('Sister');
  await expect(page.getByText(/A birthday for/)).toContainText('Ava');
  await page.getByRole('button', { name: 'Start creating' }).click();

  await expect(page).toHaveURL(/\/dashboard\/birthdays\/[0-9a-f-]+\/wizard\?step=2$/);
  await expect(page.getByRole('heading', { name: 'Name the celebration' })).toBeVisible();
  await expect(page.locator('#title')).toHaveValue('Ava’s birthday');

  await page.locator('#title').fill('Ava’s Garden Party');
  await page.locator('#birthdayDate').fill('1995-05-20');
  await page.getByRole('button', { name: 'Save & continue' }).click();

  await expect(page).toHaveURL(/\?step=3$/);
  await expect(page.getByRole('heading', { name: 'Choose a look & feel' })).toBeVisible();

  // Jump back through the step rail: saved details are still there.
  const rail = page.getByRole('navigation', { name: 'Wizard steps' });
  await rail.getByRole('button', { name: 'Details' }).click();
  await expect(page).toHaveURL(/\?step=2$/);
  await expect(page.locator('#title')).toHaveValue('Ava’s Garden Party');
  await expect(page.locator('#birthdayDate')).toHaveValue('1995-05-20');
  await rail.getByRole('button', { name: 'Recipient' }).click();
  await expect(page.locator('#recipientName')).toHaveValue('Ava');
  await expect(page.locator('#relationship')).toHaveValue('Sister');

  // The new draft shows up on the birthdays page with its saved title.
  await page.goto('/dashboard/birthdays');
  await expect(page.getByRole('link', { name: 'Open studio for Ava’s Garden Party' })).toBeVisible();
});

test('accounts: failed sign-in, sign-up into an empty workspace, and unavailable public links', async ({
  page,
}) => {
  // A wrong password surfaces a clear, accessible error and keeps the user on the form.
  await page.goto('/auth/sign-in');
  await page.locator('#email').fill('demo@dearly.app');
  await page.locator('#password').fill('definitely-wrong-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('That email and password don’t match our records.');
  await expect(page).toHaveURL(/\/auth\/sign-in$/);

  // Client-side validation catches a weak or mismatched sign-up before creating anything.
  await page.goto('/auth/sign-up');
  await page.locator('#displayName').fill('Jordan Rivera');
  await page.locator('#email').fill('jordan@example.com');
  await page.locator('#password').fill('birthday1');
  await page.locator('#confirmPassword').fill('birthday2');
  await page.locator('#acceptTerms').check();
  await page.getByRole('button', { name: 'Create my account' }).click();
  await expect(page.getByText('Passwords don’t match yet.')).toBeVisible();

  await page.locator('#confirmPassword').fill('birthday1');
  await page.getByRole('button', { name: 'Create my account' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/,\s*Jordan\.$/);
  await expect(page.getByText('Your first birthday is waiting to be made')).toBeVisible();

  // A session cookie/local state persists across reloads.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/,\s*Jordan\.$/);

  // Malformed and unknown share tokens both show the friendly unavailable screen.
  await page.goto('/b/not-a-real-token');
  await expect(page.getByRole('heading', { name: 'This celebration isn’t available.' })).toBeVisible();
  await page.goto('/b/aaaaaaaaaaaaaaaaaaaaaaaa');
  await expect(page.getByRole('heading', { name: 'This celebration isn’t available.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Make a birthday with Dearly' })).toBeVisible();

  // Unknown routes get the branded not-found page.
  await page.goto('/this/route/does/not/exist');
  await expect(page.getByRole('heading', { name: 'We couldn’t find that page.' })).toBeVisible();
});

test('live demo: the landing call-to-action opens the seeded demo workspace in one click', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Make their birthday feel like');

  // The landing page advertises the live demo and hands off to /demo.
  await page.getByRole('link', { name: 'Try the live demo' }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole('heading', { name: 'Setting up your demo workspace…' })).toBeVisible();

  // Seeding finishes, signs in the demo account, and forwards to the workspace.
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 45_000 });
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/,\s*Maya\.$/);
  await expect(page.getByText('Local demo').first()).toBeVisible();
});
