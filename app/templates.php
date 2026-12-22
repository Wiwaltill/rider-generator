<?php
declare(strict_types=1);
function installTemplates(PDO $db): void {
    if(in_array('category',$db->query('PRAGMA table_info(templates)')->fetchAll(PDO::FETCH_COLUMN,1),true)) return;
    $db->exec('BEGIN IMMEDIATE');
    $db->exec("CREATE TABLE IF NOT EXISTS templates(
        id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES users(id),
        title TEXT NOT NULL, content TEXT NOT NULL, shared INTEGER NOT NULL, version INTEGER DEFAULT 0)");
    if(!in_array('category',$db->query('PRAGMA table_info(templates)')->fetchAll(PDO::FETCH_COLUMN,1),true)){
        $db->exec("ALTER TABLE templates ADD COLUMN category TEXT NOT NULL DEFAULT 'Allgemein'");
        $insert=$db->prepare('INSERT INTO templates(owner,title,content,category,shared) VALUES(1,?,?,?,1)');
        foreach(defaultTexts() as $title=>$content) $insert->execute([$title,$content,$title]);
    }
    $db->exec('COMMIT');
}
function defaultTexts(): array {
    return [
        'Zufahrt & Parken'=>'Bitte die Zufahrt zum Ladebereich während des Auf- und Abbaus freihalten. Schickt uns vorab die genaue Anfahrtsadresse, die Durchfahrtshöhe und den Kontakt der Person, die uns vor Ort einweist.',
        'Bühne & Backline'=>'Die Bühne muss bei Ankunft der Produktion frei, sauber und für den Aufbau zugänglich sein. Bitte die nutzbare Breite, Tiefe und lichte Höhe vorab bestätigen. Die Positionen der Instrumente sind im Bühnenplan eingezeichnet.',
        'Anschlüsse'=>'Wir übergeben dem Haustechniker ein Stereo-Summensignal auf zwei XLR-Leitungen (links und rechts). Bitte den Übergabepunkt und die benötigten Kabellängen vorab abstimmen.',
        'PA & FOH'=>'Bitte eine auf den Veranstaltungsraum abgestimmte Beschallungsanlage bereitstellen. Der Mischplatz soll mittig vor der Bühne im Publikumsbereich liegen und freie Sicht auf die gesamte Bühne bieten.',
        'Monitoring'=>'Die benötigten Monitorwege sind in der Monitorliste aufgeführt. Bitte alle Wege unabhängig voneinander regelbar einrichten und vor dem Soundcheck prüfen.',
        'Licht'=>'Bitte alle Spielpositionen gleichmäßig mit warmweißem Frontlicht ausleuchten. Farben und Lichtwechsel stimmen wir beim Soundcheck mit der Lichttechnik ab.',
        'Strom'=>'Bitte Lage und Ausführung der Stromanschlüsse vorab mit der technischen Leitung abstimmen. Die Anschlüsse müssen zum Aufbaubeginn an den vereinbarten Positionen verfügbar sein.',
        'Personal'=>'Für Aufbau, Soundcheck und Konzert benötigen wir eine mit der örtlichen Anlage vertraute Ansprechperson. Bitte Name und Mobilnummer vorab mitteilen.',
        'Auf- und Abbau'=>'Bitte die Zeiten für Einlass, Aufbau, Soundcheck, Auftritt und Abbau vorab bestätigen. Der Weg zwischen Ladebereich und Bühne muss während der Ladezeiten frei bleiben.',
        'Sicherheit'=>'Bitte vor dem Aufbau die örtlichen Fluchtwege, Sammelpunkte und die zuständige Ansprechperson für Sicherheitsfragen mit der Crew durchgehen.',
        'Spezialeffekte'=>'Den Einsatz von Nebel, Stroboskop und weiteren Effekten bitte mit der Produktion und der Veranstaltungsleitung vorab abstimmen.',
        'Kontakt Management'=>'Bitte Änderungen am Zeitplan oder an den Rahmenbedingungen direkt mit dem Management abstimmen und die technische Leitung in Kopie setzen.',
        'Ablauf & Hinweise'=>'Bitte diesen Rider an alle beteiligten technischen Gewerke weiterleiten. Abweichungen vorab mit der technischen Ansprechperson abstimmen.',
        'Bestätigung'=>"Gelesen und bestätigt.\n\n_________________________     _________________________\nOrt, Datum                                     Unterschrift"
    ];
}
function textLibrary(PDO $db,array $user): array {
    installTemplates($db);
    $rows=sql($db,'SELECT * FROM templates WHERE owner=? OR shared=1 ORDER BY category COLLATE NOCASE,title COLLATE NOCASE',[$user['id']])->fetchAll(PDO::FETCH_ASSOC);
    foreach($rows as &$row){
        $row['editable']=$row['shared']?$user['role']==='admin':$row['owner']===$user['id'];
    }
    return $rows;
}
function changeTemplate(PDO $db,array $user,array $library): void {
    $id=(int)($_POST['id']??0);
    $version=(int)($_POST['version']??-1);
    $existing=null;
    foreach($library as $row) if(($row['id']??null)===$id) $existing=$row;
    if($id && empty($existing['editable'])) stopRequest(403,'Kein Zugriff auf diesen Textbaustein.');
    if(isset($_POST['delete']) && $id){
        $result=sql($db,'DELETE FROM templates WHERE id=? AND version=?',[$id,$version]);
    }else{
        $title=trim((string)($_POST['title']??''));
        $category=trim((string)($_POST['category']??''));
        if($category==='') $category='Allgemein';
        if(strlen($category)>480) throw new DomainException('Bitte Kategorie kürzen.');
        $content=trim((string)($_POST['content']??''));
        if($title==='' || $content==='' || strlen($title)>480 || strlen($content)>80000)
            throw new DomainException('Bitte Überschrift und Text prüfen.');
        $shared=(int)($user['role']==='admin' && isset($_POST['shared']));
        if($existing && $existing['owner']!==$user['id']) $shared=1;
        $result=$id?sql($db,'UPDATE templates SET category=?,title=?,content=?,shared=?,version=version+1 WHERE id=? AND version=?',[$category,$title,$content,$shared,$id,$version]):
            sql($db,'INSERT INTO templates(category,title,content,shared,owner) VALUES(?,?,?,?,?)',[$category,$title,$content,$shared,$user['id']]);
    }
    if(!$result->rowCount()) throw new DomainException('Dieser Baustein wurde zwischenzeitlich geändert. Bitte neu laden.');
}
