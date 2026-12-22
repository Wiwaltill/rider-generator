<?php
$recipients=sql($db,"SELECT u.id,u.name,u.active,s.access FROM users u
    LEFT JOIN shares s ON s.uid=u.id AND s.rider=?
    WHERE u.id<>? AND u.role='freelancer' AND (u.active=1 OR s.access IS NOT NULL)
    ORDER BY u.name COLLATE NOCASE",[$sharedRider['id'],$sharedRider['owner']])->fetchAll();
?>
<a class="btn btn-outline-secondary mb-3" href="./"><i class="bi bi-arrow-left"></i> Meine Rider</a>
<h1 class="h3 mb-4">Freigaben</h1>
<section class="card card-body">
    <h2 class="h5"><?= h(json_decode($sharedRider['body'],true)[0][0]?:'Rider') ?></h2>
    <p>Admins und Nutzer können alle Rider bearbeiten. Für Freelancer kannst du den Zugriff einzeln festlegen. Lesen umfasst den PDF-Export.</p>
    <?php if(!$recipients): ?><p class="text-body-secondary">Keine weiteren Freelancer vorhanden.</p><?php endif ?>
    <?php foreach($recipients as $recipient): ?>
        <form class="d-flex align-items-center gap-2 flex-wrap border-top py-3" method="post" action="?action=share">
            <?php accountToken() ?>
            <input type="hidden" name="rider" value="<?= h($sharedRider['id']) ?>">
            <input type="hidden" name="uid" value="<?= $recipient['id'] ?>">
            <strong class="me-auto text-break"><?= h($recipient['name']) ?><?= $recipient['active']?'':' (inaktiv)' ?></strong>
            <select class="form-select w-auto" name="access" aria-label="Zugriff für <?= h($recipient['name']) ?>">
                <?php foreach([''=>'Kein Zugriff','read'=>'Lesen','edit'=>'Bearbeiten'] as $value=>$label): ?>
                    <option value="<?= $value ?>" <?= $recipient['access']===$value?'selected':'' ?>><?= $label ?></option>
                <?php endforeach ?>
            </select>
            <button class="btn btn-outline-primary">Speichern</button>
        </form>
    <?php endforeach ?>
</section>
