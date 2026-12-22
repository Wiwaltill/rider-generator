<main class="container-xxl flex-grow-1 py-4 narrow">
    <div class="d-flex flex-wrap gap-3 justify-content-between align-items-center mb-4">
        <h1 class="h3 mb-0">Meine Rider <span class="fs-6 fw-normal text-body-secondary" id="total"></span></h1>
        <button class="btn btn-primary" id="create"><i class="bi bi-plus-lg"></i> Neuer Rider</button>
    </div>
    <section class="card overflow-hidden" aria-label="Rider-Liste">
        <div class="d-flex flex-wrap gap-2 p-3 border-bottom">
            <div class="input-group flex-fill rider-search">
                <span class="input-group-text"><i class="bi bi-search"></i></span>
                <input type="search" class="form-control" id="search" aria-label="Rider durchsuchen" placeholder="Künstler, Kunde oder Spielstätte suchen">
            </div>
            <select id="sort" class="form-select w-auto" aria-label="Rider sortieren">
                <option value="new">Zuletzt hinzugefügt</option>
                <option value="name">Name A–Z</option>
                <option value="date">Datum absteigend</option>
            </select>
        </div>
        <div id="projects" class="list-group list-group-flush"></div>
    </section>
    <div id="status" role="status" class="small text-body-secondary mt-2"></div>
</main>
