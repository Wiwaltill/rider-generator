<main class="container-xxl flex-grow-1 py-4 narrow">
    <h1 class="h3 mb-3">Design</h1>
    <details class="card p-3 mb-3" id="fontUpload" open>
        <summary class="h5 mb-0"><i class="bi bi-cloud-arrow-up me-2"></i>Schriften hochladen</summary>
        <div id="fontFields" class="mt-2"></div>
        <div id="fontStatus" class="small mt-2" role="status"></div>
    </details>
    <section aria-labelledby="ownFonts">
        <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
            <h2 class="h5 mb-0" id="ownFonts">Meine Schriften</h2>
            <input id="fontSearch" type="search" class="form-control form-control-sm w-auto mw-100" placeholder="Schrift suchen" aria-label="Schrift suchen">
        </div>
        <p class="text-body-secondary small mb-2">Deine Schriften stehen in allen deinen Ridern unter „PDF-Layout“ bereit. Wer einen Rider sehen darf, kann die darin verwendeten Schriftdateien laden.</p>
        <div id="fontList" class="vstack gap-2"></div>
    </section>
</main>
<dialog class="border-0 rounded-3 bg-body text-body shadow p-0" id="renameFont" aria-labelledby="renameTitle">
    <h2 class="h5 p-3 border-bottom" id="renameTitle">Schriftschnitt umbenennen</h2>
    <form>
        <div class="p-3">
            <label class="w-100">Familienname für diesen Schnitt<input class="form-control mt-1" required maxlength="60" id="renameValue"></label>
            <div class="form-text" id="renameCut"></div>
            <div class="text-danger" role="alert"></div>
        </div>
        <div class="border-top p-3 d-flex justify-content-end gap-2 flex-wrap">
            <button type="button" class="btn btn-outline-secondary">Abbrechen</button>
            <button class="btn btn-primary">Speichern</button>
        </div>
    </form>
</dialog>
<?php require __DIR__.'/confirmation.php'; ?>
