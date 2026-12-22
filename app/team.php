<?php
$syncFailed=false;
if($enabled){
    try{syncDirectory($db,$config);}
    catch(Throwable){$syncFailed=true;}
}
$members=sql($db,"SELECT u.id,u.name,u.username,u.portal_name,u.email,u.role,u.active,i.subject,g.subject AS granted
    FROM users u LEFT JOIN identities i ON i.uid=u.id
    LEFT JOIN grants g ON g.subject=i.subject AND g.generation=? AND i.issuer=?
    ORDER BY u.email IS NULL,u.name COLLATE NOCASE",[$config['generation']??'',$config['issuer']??''])->fetchAll(PDO::FETCH_ASSOC);
?>
<h1 class="h3 mb-4">Team</h1>
<div class="vstack gap-3">
    <section class="card card-body">
        <h2 class="h5 mb-3">Rollen und Zugänge</h2>
        <p class="mb-1"><strong>Admin</strong> verwaltet alle Rider, Freigaben, Konten und das System.</p>
        <p class="mb-1"><strong>Nutzer</strong> bearbeiten alle Rider und verwalten ihre eigenen.</p>
        <p class="mb-0"><strong>Freelancer</strong> arbeiten mit eigenen und ausdrücklich freigegebenen Ridern.</p>
        <?php if($enabled): ?>
            <hr>
            <p>Die Anmeldung gibst du im Produktionsportal frei. Neue SSO-Konten starten als Freelancer. Die Liste aktualisiert sich automatisch, solange du keine Konten bearbeitest.</p>
            <a class="btn btn-outline-secondary align-self-start" href="?page=team"><i class="bi bi-arrow-repeat"></i> Freigaben abgleichen</a>
        <?php else: ?><a class="mt-3" href="?page=system#portal">Single Sign-on einrichten</a><?php endif ?>
    </section>
    <details class="card card-body">
        <summary class="h5 mb-0">Lokales Konto anlegen</summary>
        <form method="post" action="?action=add_user" class="row g-3 mt-1">
            <?php accountToken() ?>
            <label class="col-sm-6">Name<input required class="form-control" name="name" maxlength="120"></label>
            <label class="col-sm-6">E-Mail<input required type="email" name="email" class="form-control" maxlength="190"></label>
            <label class="col-sm-6">Passwort (mind. 12 Zeichen)<input required type="password" name="password" autocomplete="new-password" minlength="12" maxlength="72" class="form-control"></label>
            <label class="col-sm-6">Rolle<select class="form-select" name="role"><?php roleChoices('freelancer') ?></select></label>
            <div><button class="btn btn-primary"><i class="bi bi-person-plus-fill"></i> Konto anlegen</button></div>
        </form>
    </details>
    <section class="card card-body" id="portal-directory">
            <?php if($syncFailed): ?><div class="alert alert-warning">Portalfreigaben konnten nicht geprüft werden. Angezeigt werden die zuletzt bekannten Konten.</div><?php endif ?>
        <h2 class="h5">Konten (<?= count($members) ?>)</h2>
        <?php foreach($members as $member):
            $self=$member['id']===$user['id'];
            $sso=$member['subject']!==null;
            $granted=$enabled && !$syncFailed && $member['granted']!==null; ?>
            <form method="post" action="?action=update_user" class="border-top py-3" data-member="<?= $member['id'] ?>">
                <?php accountToken() ?>
                <input type="hidden" name="id" value="<?= $member['id'] ?>">
                <div class="d-flex flex-wrap gap-3 align-items-center">
                    <div class="me-auto text-break">
                        <strong><?= h($member['name']) ?></strong><?= $self?' (Du)':'' ?>
                        <div class="small text-body-secondary"><?= $sso?'SSO · ':'' ?><?= h($member['email']??$member['portal_name']??'') ?>
                            <?php if($sso): ?><span class="badge text-bg-<?= $granted?'success':'secondary' ?>"><?= $granted?'Freigegeben':($syncFailed?'Ungeprüft':($enabled?'Ohne Portalfreigabe':'SSO deaktiviert')) ?></span><?php endif ?>
                        </div>
                    </div>
                    <?php if($self): ?><span><?= ROLES[$member['role']] ?></span><a href="?page=profile">Mein Profil</a>
                    <?php else: ?>
                        <select name="role" class="form-select w-auto" aria-label="Rolle für <?= h($member['name']) ?>"><?php roleChoices($member['role']) ?></select>
                        <label class="form-check mb-0"><input type="checkbox" class="form-check-input" name="active" <?= $member['active']?'checked':'' ?>> Aktiv</label>
                        <button class="btn btn-outline-secondary"><i class="bi bi-check-lg"></i> Speichern</button>
                    <?php endif ?>
                </div>
                <?php if(!$self && !$sso): ?>
                    <details class="mt-2"><summary class="small text-body-secondary">Passwort zurücksetzen</summary>
                        <label class="mt-2">Neues Passwort (mind. 12 Zeichen)<input type="password" name="password" class="form-control" autocomplete="new-password" minlength="12" maxlength="72"></label>
                    </details>
                <?php endif ?>
            </form>
        <?php endforeach ?>
    </section>
</div>
