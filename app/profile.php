<div class="suite-profile">
<h1 class="h3 mb-4">Mein Profil</h1>
<section class="card card-body">
    <div class="d-flex align-items-center gap-3 mb-3">
        <?php if($avatar): ?><img class="avatar flex-shrink-0 profile-avatar" src="<?= h($avatar) ?>" alt=""><?php endif ?>
        <div class="text-break"><h2 class="h5"><?= h($accountName) ?></h2>
            <?= h($user['email']??$user['portal_name']) ?> · <?= ROLES[$user['role']] ?>
        </div>
    </div>
    <?php if(!$local): ?>
        <?php if(!empty($_SESSION['avatar_error'])): ?>
            <p class="alert alert-warning">Das Profilbild konnte nicht aktualisiert werden. Öffne dein Profil erneut, um den Abruf zu wiederholen.</p>
        <?php endif ?>
        <p>Dein Profilbild und dein Passwort verwaltest du im Produktionsportal.</p>
        <a class="align-self-start" href="<?= h($config['issuer']) ?>" target="_blank" rel="noopener noreferrer">Profil im Produktionsportal verwalten <i class="bi bi-box-arrow-up-right"></i></a>
    <?php else: ?>
        <form method="post" action="?action=profile" class="vstack gap-3" enctype="multipart/form-data">
            <?php accountToken() ?>
            <label>Name<input class="form-control" name="name" required maxlength="120" value="<?= h($user['name']) ?>"></label>
            <label>Lokaler Benutzername (optional)<input class="form-control" autocomplete="username" name="username" maxlength="64" value="<?= h($user['username']??'') ?>">
                <span class="form-text">2–64 Zeichen aus Buchstaben A–Z, Ziffern, Punkt, Bindestrich und Unterstrich. Die Anmeldung per E-Mail bleibt möglich.</span>
            </label>
            <label>Profilbild<input class="form-control" type="file" name="avatar" accept="image/png,image/jpeg,image/webp"><span class="form-text">PNG, JPEG oder WebP bis 5 MB</span></label>
            <?php if($avatar): ?><label><input class="form-check-input" type="checkbox" name="remove_avatar"> Profilbild entfernen</label><?php endif ?>
            <details><summary>Passwort ändern</summary>
                <div class="vstack gap-3 mt-3">
                    <label>Aktuelles Passwort<input type="password" class="form-control" name="current" autocomplete="current-password"></label>
                    <label>Neues Passwort (mind. 12 Zeichen)<input type="password" class="form-control" name="password" minlength="12" maxlength="72" autocomplete="new-password"></label>
                    <label>Passwort wiederholen<input type="password" class="form-control" name="repeat" autocomplete="new-password"></label>
                </div>
            </details>
            <button class="btn btn-primary align-self-start"><i class="bi bi-floppy-fill"></i> Profil speichern</button>
        </form>
    <?php endif ?>
</section>

</div>
