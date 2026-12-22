<dialog id="confirm" class="border-0 rounded-3 bg-body text-body shadow p-0" aria-labelledby="confirm-title">
    <div class="p-3 border-bottom"><h2 class="h5 m-0" id="confirm-title"><?= $page==='texts'?'Textbaustein löschen?':'Wirklich löschen?' ?></h2></div>
    <p id="item" class="p-3 mb-0 text-break"></p>
    <form method="dialog" class="p-3 border-top d-flex flex-wrap gap-2 justify-content-end">
        <button class="btn btn-outline-secondary" autofocus>Abbrechen</button>
        <button class="btn btn-danger" value="yes">Löschen</button>
    </form>
</dialog>
