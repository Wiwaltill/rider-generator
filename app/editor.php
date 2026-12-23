<main class="container-xxl flex-grow-1 py-4">
    <div class="d-flex flex-wrap gap-3 justify-content-between align-items-center mb-4 d-print-none">
        <div class="d-flex gap-3 align-items-center">
            <a href="./" class="btn btn-outline-secondary" aria-label="Zurück zu Meine Rider" title="Meine Rider"><i class="bi bi-arrow-left"></i></a>
            <h1 class="h3 mb-0 text-break" id="heading">Rider bearbeiten</h1>
        </div>
        <div class="d-flex flex-wrap gap-2 align-items-center">
            <span id="status" role="status" class="small text-body-secondary me-2"></span>
            <button class="btn btn-outline-secondary" id="copy"><i class="bi bi-copy"></i> Duplizieren</button>
            <button class="btn btn-primary" id="pdf"><i class="bi bi-file-earmark-pdf"></i> PDF herunterladen</button>
        </div>
    </div>
    <div class="alert alert-danger" role="alert" id="pdfError" hidden></div>
    <div class="row g-4 align-items-start">
        <aside class="col-lg-6 d-print-none">
            <div class="card card-body">
                <nav class="nav nav-underline gap-3 border-bottom mb-4" id="tabs" aria-label="Rider-Abschnitte"></nav>
                <section id="editor"></section>
                <a class="btn btn-outline-primary d-lg-none" href="#preview"><i class="bi bi-eye"></i> Zur Vorschau</a>
            </div>
        </aside>
        <div class="col-lg-6" id="preview">
            <div class="card card-body">
                <div class="preview-toolbar d-flex flex-wrap gap-2 align-items-center mb-3 d-print-none">
                    <h2 class="h5 mb-0 me-auto"><i class="bi bi-eye"></i> Live-Vorschau</h2>
                    <span class="small text-body-secondary" id="previewStatus" role="status">DIN A4</span>
                    <div class="btn-group btn-group-sm preview-zoom" role="group" aria-label="PDF-Zoom">
                        <button type="button" class="btn btn-outline-secondary" id="zoomOut" aria-label="Verkleinern" title="Verkleinern"><i class="bi bi-dash"></i></button>
                        <button type="button" class="btn btn-outline-secondary" id="zoomFit" aria-label="An Seitenbreite anpassen" title="An Seitenbreite anpassen">100 %</button>
                        <button type="button" class="btn btn-outline-secondary" id="zoomHeight" title="An Seitenhöhe anpassen" aria-label="An Seitenhöhe anpassen" aria-pressed="false"><i class="bi bi-arrows-vertical"></i></button>
                        <button type="button" class="btn btn-outline-secondary" id="zoomIn" aria-label="Vergrößern" title="Vergrößern"><i class="bi bi-plus"></i></button>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-secondary" id="previewFullscreen" title="Vorschau vergrößern" aria-label="Vorschau vergrößern">
                        <i class="bi bi-arrows-angle-expand" aria-hidden="true"></i>
                    </button>
                </div>
                <div id="pdfViewport"><div id="pdfPages" aria-hidden="true"></div></div>
                <div id="previewText" class="screen-reader-text"><article class="border rounded"></article></div>
                <a class="btn btn-outline-secondary mt-3 d-lg-none d-print-none" href="#tabs">Zurück zum Editor</a>
            </div>
        </div>
    </div>
</main>
