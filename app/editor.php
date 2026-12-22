<main class="container-xxl py-4">
<div class="d-flex flex-wrap gap-2 align-items-center mb-4 d-print-none">
<h1 class="h3 mb-0 me-2">Meine Rider</h1>
<select class="form-select w-auto" id="projects" aria-label="Projekt auswählen"></select>
<button class="btn btn-outline-primary" id="create"><i class="bi bi-plus-lg"></i> Neu</button>
<button class="btn btn-outline-secondary" id="copy"><i class="bi bi-copy"></i> Duplizieren</button>
<button class="btn btn-outline-danger" id="remove" aria-label="Rider löschen"><i class="bi bi-trash-fill"></i></button>
<span id="status" role="status" class="small text-body-secondary ms-auto"></span>
<button class="btn btn-primary" id="pdf"><i class="bi bi-file-earmark-pdf-fill"></i> PDF / Drucken</button></div>
<div class="row g-4">
<aside class="col-xl-5 d-print-none"><div class="card shadow-sm">
<nav class="card-header nav nav-pills p-2" id="tabs"></nav><section class="card-body p-md-4" id="editor"></section></div></aside>
<div class="col-xl-7" id="preview"><div class="d-flex justify-content-between mb-2 text-body-secondary small d-print-none"><span><i class="bi bi-eye-fill"></i> Live-Vorschau</span>A4</div><article class="shadow-sm"></article></div>
</div></main>
<dialog id="confirm" class="border rounded-3 bg-body text-body p-4"><h2 class="h5">Wirklich löschen?</h2><p id="item"></p><form method="dialog" class="d-flex gap-2 justify-content-end"><button class="btn btn-secondary">Abbrechen</button><button class="btn btn-danger" value="yes">Löschen</button></form></dialog>
<div id="initial" hidden data-revision="<?= (int)$user['revision'] ?>"><?= h($user['projects']??'null') ?></div>
