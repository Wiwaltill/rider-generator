<?php
$categories=array_unique(array_merge(array_keys(defaultTexts()),array_column($library,'category')));
natcasesort($categories);
?>
<datalist id="categories">
    <?php foreach($categories as $category): ?><option value="<?= h($category) ?>"></option><?php endforeach ?>
</datalist>
<h1 class="h3 mb-2">Textbausteine</h1>
<p class="text-body-secondary">Im Editor unter „Bausteine“ einfügen. Änderungen an Vorlagen lassen bereits erstellte Rider unverändert.</p>
<section class="card card-body mb-4">
    <h2 class="h5">Textbausteine anlegen</h2>
    <form method="post" action="?action=template" class="vstack gap-3" id="newText">
        <?php accountToken() ?>
        <label>Kategorie<input class="form-control" list="categories" name="category" maxlength="120" placeholder="Kategorie wählen oder neu eingeben"></label>
        <label>Überschrift<input class="form-control" name="title" required maxlength="120"></label>
        <label>Text<textarea class="form-control" rows="4" name="content" required maxlength="20000"></textarea></label>
        <div id="moreTexts" class="vstack gap-3" hidden></div>
        <?php if($isAdmin): ?><label><input type="checkbox" class="form-check-input" name="shared"> Für das ganze Team bereitstellen</label><?php endif ?>
        <div class="d-flex flex-wrap gap-2">
            <button type="submit" class="btn btn-primary">Baustein speichern</button>
            <button type="button" class="btn btn-outline-primary" id="addText"><i class="bi bi-plus-lg"></i> Weiteren Baustein hinzufügen</button>
        </div>
    </form>
</section>
<section class="card card-body">
    <h2 class="h5 mb-3">Bibliothek</h2>
    <select id="categoryFilter" class="form-select mb-2" aria-label="Nach Kategorie filtern">
        <option value="">Alle Kategorien</option>
        <?php foreach(array_unique(array_column($library,'category')) as $category): ?><option><?= h($category) ?></option><?php endforeach ?>
    </select>
    <input type="search" class="form-control mb-3" id="textSearch" placeholder="Überschrift oder Inhalt suchen" aria-label="Bausteine suchen">
    <?php foreach($library as $entry): ?>
    <details class="py-3 border-top" data-template data-id="<?= $entry['id'] ?>" data-category="<?= h($entry['category']) ?>">
        <summary class="fw-semibold text-break"><?= h($entry['title']) ?> <span class="badge text-bg-secondary"><?= h($entry['category']) ?></span> <small class="fw-normal text-body-secondary"><?= $entry['shared']?'Team':'Privat' ?></small></summary>
        <?php if($entry['editable']): ?>
        <form class="vstack gap-3 mt-3" method="post" action="?action=template">
            <?php accountToken() ?>
            <input type="hidden" name="id" value="<?= $entry['id'] ?>">
            <input type="hidden" name="version" value="<?= $entry['version'] ?>">
            <label>Kategorie<input class="form-control" list="categories" name="category" maxlength="120" value="<?= h($entry['category']) ?>"></label>
            <label>Überschrift<input class="form-control" name="title" required maxlength="120" value="<?= h($entry['title']) ?>"></label>
            <label>Text<textarea class="form-control" rows="5" name="content" required maxlength="20000"><?= h($entry['content']) ?></textarea></label>
            <?php if($isAdmin && $entry['owner']===$user['id']): ?><label><input class="form-check-input" type="checkbox" name="shared" <?= $entry['shared']?'checked':'' ?>> Für das ganze Team bereitstellen</label><?php endif ?>
            <div class="d-flex gap-2"><button class="btn btn-primary">Speichern</button>
            <button type="button" class="btn btn-outline-danger" data-delete>Löschen</button></div>
        </form>
        <?php else: ?><p class="mt-3 text-break template-content"><?= h($entry['content']) ?></p><?php endif ?>
        <button type="button" class="btn btn-link px-0" data-clone>Als neue Vorlage übernehmen</button>
    </details>
    <?php endforeach ?>
</section>
<?php require __DIR__.'/confirmation.php'; ?>
<script src="texts.js?v=<?= filemtime(__DIR__.'/../public/texts.js') ?>" defer></script>
