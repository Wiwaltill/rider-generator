<?php
$categories=textCategories($db,$user);
$groups=array_fill_keys($categories,[]);
natcasesort($categories);
foreach($library as $entry) $groups[$entry['category']][]=$entry;
$icons=['Zufahrt & Parken'=>'truck','Bühne & Backline'=>'music-note-beamed','Anschlüsse'=>'plug-fill',
    'PA & FOH'=>'speaker-fill','Monitoring'=>'headphones','Licht'=>'lamp-fill','Strom'=>'lightning-charge-fill',
    'Personal'=>'people-fill','Auf- und Abbau'=>'tools','Sicherheit'=>'shield-check','Spezialeffekte'=>'stars',
    'Kontakt Management'=>'telephone-fill','Ablauf & Hinweise'=>'clock-fill','Bestätigung'=>'check-circle-fill'];
?>
<datalist id="categories">
    <?php foreach($categories as $category): ?><option value="<?= h($category) ?>"></option><?php endforeach ?>
</datalist>
<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
    <h1 class="h3 mb-0">Textbausteine</h1>
    <button type="button" class="btn btn-primary" id="newCategory"><i class="bi bi-plus-lg"></i> Neue Kategorie</button>
</div>
<details class="card card-body mb-3" id="createTexts">
    <summary class="fw-semibold text-primary"><i class="bi bi-plus-circle me-2"></i>Textbausteine anlegen</summary>
    <form method="post" action="?action=template" class="vstack gap-3 mt-3" id="newText">
        <?php accountToken() ?>
        <label>Kategorie<input class="form-control" list="categories" name="category" maxlength="120" placeholder="Kategorie wählen oder neu eingeben"></label>
        <label>Text<textarea class="form-control" rows="4" name="content" required maxlength="20000"></textarea></label>
        <div id="moreTexts" class="vstack gap-3" hidden></div>
        <?php if($isAdmin): ?><label><input type="checkbox" class="form-check-input" name="shared"> Für das ganze Team bereitstellen</label><?php endif ?>
        <div class="d-flex flex-wrap gap-2">
            <button type="submit" class="btn btn-primary">Baustein speichern</button>
            <button type="button" class="btn btn-outline-primary" id="addText"><i class="bi bi-plus-lg"></i> Weiteren Baustein hinzufügen</button>
        </div>
    </form>
</details>
<div class="row g-2 mb-4">
    <div class="col-sm-8"><input type="search" class="form-control" id="textSearch" placeholder="Kategorie oder Text suchen" aria-label="Bausteine suchen"></div>
    <div class="col-sm-4"><select id="categoryFilter" class="form-select" aria-label="Nach Kategorie filtern">
        <option value="">Alle Kategorien</option>
        <?php foreach(array_keys($groups) as $category): ?><option><?= h((string)$category) ?></option><?php endforeach ?>
    </select></div>
</div>
<p class="text-body-secondary" id="noTexts" hidden>Keine passenden Textbausteine gefunden.</p>
<div class="text-groups">
<?php foreach($groups as $category=>$items): ?>
<section class="text-group" data-icon="<?= $icons[$category]??'file-text-fill' ?>" data-group="<?= h((string)$category) ?>">
    <div class="d-flex align-items-center gap-2 mb-2">
        <button type="button" class="btn text-body-secondary tile-grip" data-category-grip title="Kategorie verschieben" aria-label="Kategorie <?= h((string)$category) ?> verschieben"><i class="bi bi-grip-vertical"></i></button>
        <h2 class="h6 mb-0 text-break"><?= h((string)$category) ?></h2>
        <span class="small text-body-secondary" data-count><?= count($items) ?></span>
        <div class="btn-group ms-auto flex-shrink-0">
        <button type="button" class="btn btn-sm btn-outline-secondary" data-rename-group aria-label="Kategorie umbenennen" title="Kategorie umbenennen"><i class="bi bi-pencil"></i></button>
        <button type="button" class="btn btn-sm btn-outline-danger" data-delete-group aria-label="Kategorie löschen" title="Kategorie löschen"><i class="bi bi-trash"></i></button>
        <button class="btn btn-sm btn-outline-secondary" data-new-in-group aria-label="Baustein hinzufügen – <?= h((string)$category) ?>" title="Baustein hinzufügen"><i class="bi bi-plus-lg"></i></button>
        </div>
    </div>
    <p class="small text-body-secondary border rounded p-3 mb-0" data-empty-group>Baustein hierher ziehen oder über das Plus hinzufügen.</p>
    <?php foreach($items as $index=>$entry): ?>
    <details class="text-tile" data-template data-team="<?= (int)$entry['shared'] ?>" data-id="<?= $entry['id'] ?>" data-category="<?= h($entry['category']) ?>">
        <summary class="d-flex align-items-center gap-2" aria-label="Baustein bearbeiten oder anzeigen">
            <i aria-hidden="true" class="tile-icon bi bi-<?= $icons[$category]??'file-text-fill' ?>"></i>
            <span class="template-content text-break me-auto py-3" data-text><?= h($entry['content']) ?></span>
            <i class="bi bi-chevron-up me-auto" aria-hidden="true"></i>
            <small class="text-body-secondary"><?= $entry['shared']?'Team':'Privat' ?></small>
            <button type="button" class="btn text-body-secondary tile-grip" title="Ziehen oder mit Pfeiltasten sortieren" aria-label="Baustein <?= $index+1 ?> verschieben" data-grip><i class="bi bi-grip-vertical"></i></button>
        </summary>
        <?php if($entry['editable']): ?>
        <form class="vstack gap-3 mt-3" method="post" action="?action=template">
            <?php accountToken() ?>
            <input type="hidden" name="id" value="<?= $entry['id'] ?>">
            <input type="hidden" name="version" value="<?= $entry['version'] ?>">
            <textarea class="form-control" rows="5" aria-label="Text" name="content" required maxlength="20000"><?= h($entry['content']) ?></textarea>
            <?php if($isAdmin && $entry['owner']===$user['id']): ?><label><input class="form-check-input" type="checkbox" name="shared" <?= $entry['shared']?'checked':'' ?>> Für das ganze Team bereitstellen</label><?php endif ?>
            <div class="d-flex gap-2"><button class="btn btn-primary">Speichern</button>
            <button type="button" class="btn btn-outline-danger" data-delete>Löschen</button></div>
        </form>
        <?php else: ?><p class="mt-3 text-break template-content"><?= h($entry['content']) ?></p><?php endif ?>
        <button type="button" class="btn btn-link px-0" data-clone>Als neue Vorlage übernehmen</button>
    </details>
    <?php endforeach ?>
</section>
<?php endforeach ?>
</div>
<?php require __DIR__.'/confirmation.php'; ?>
<dialog id="categoryDialog" class="border-0 rounded-3 bg-body text-body shadow p-0" aria-labelledby="categoryTitle">
    <form method="post" action="?action=template" id="categoryForm">
        <?php accountToken() ?>
        <input type="hidden" name="source">
        <input type="hidden" name="snapshot">
        <input type="hidden" name="categoryAction">
        <h2 class="h5 m-0 p-3 border-bottom" id="categoryTitle"></h2>
        <div class="p-3">
            <p class="text-break" id="categoryInfo"></p>
            <label id="renameGroup" class="w-100">Neuer Kategoriename
                <input class="form-control mt-1" name="target" maxlength="120" required>
            </label>
            <div id="deleteGroup">
                <label class="w-100">Bausteine verschieben nach
                    <select class="form-select mt-1" name="target" required></select>
                </label>
                <label class="mt-3"><input type="checkbox" class="form-check-input" id="deleteContents"> Alle Bausteine dieser Kategorie endgültig mitlöschen</label>
            </div>
            <div class="form-text">Bereits erstellte Rider bleiben unverändert.</div>
        </div>
        <div class="p-3 border-top d-flex flex-wrap gap-2 justify-content-end">
            <button type="button" class="btn btn-outline-secondary" data-cancel>Abbrechen</button>
            <button type="submit" class="btn btn-primary"></button>
        </div>
    </form>
</dialog>
<script src="texts.js?v=<?= filemtime(__DIR__.'/../public/texts.js') ?>" defer></script>
