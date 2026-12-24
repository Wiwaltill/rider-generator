<?php
declare(strict_types=1);
require_once __DIR__.'/fonts.php';
function installTemplates(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS template_seeds(name TEXT PRIMARY KEY)');
    $seed='production-requirements';
    if(sql($db,'SELECT 1 FROM template_seeds WHERE name=?',[$seed])->fetchColumn())return;
    $db->exec('BEGIN IMMEDIATE');
    try{
        $db->exec("CREATE TABLE IF NOT EXISTS templates(
            id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES users(id),
            title TEXT NOT NULL, content TEXT NOT NULL, shared INTEGER NOT NULL, version INTEGER DEFAULT 0)");
        $initial=!in_array('category',$db->query('PRAGMA table_info(templates)')->fetchAll(PDO::FETCH_COLUMN,1),true);
        if($initial)$db->exec("ALTER TABLE templates ADD COLUMN category TEXT NOT NULL DEFAULT 'Allgemein'");
        $insert=$db->prepare('INSERT INTO templates(owner,title,content,category,shared)
            SELECT 1,?1,?2,?1,1 WHERE NOT EXISTS(SELECT 1 FROM templates WHERE category=?1 AND content=?2 AND shared=1)');
        if($initial){
            foreach(defaultTexts() as $title=>$content)$insert->execute([$title,$content]);
        }
        // Keep the marker separate from editable suggestions so deletions stay permanent.
        if(sql($db,'INSERT OR IGNORE INTO template_seeds(name) VALUES(?)',[$seed])->rowCount()){
            foreach(productionTexts() as $category=>$texts){
                foreach($texts as $text)$insert->execute([$category,$text]);
            }
        }
        $db->exec('COMMIT');
    }catch(Throwable $error){
        $db->exec('ROLLBACK');
        throw $error;
    }
}
function productionTexts(): array {
    return [
        'Ablauf & Hinweise'=>[
            'Dieser Technical Rider gehört zum Engagementvertrag. Bitte an die beauftragten Ton-, Licht- und Bühnenfirmen weitergeben. Änderungen vorab mit der Produktionsleitung vereinbaren.',
            'Falls die vorgesehene Ausstattung vor Ort nicht verfügbar ist, bitte frühzeitig eine Alternative mit der technischen Leitung abstimmen.',
            'Bitte den Zeitplan für Ankunft, Aufbau, Soundcheck und Auftritt spätestens eine Woche vor der Veranstaltung mit der Produktion abstimmen.',
            'Bei Ankunft der Produktion müssen Bühne, Beschallung und Licht betriebsbereit sein. Bitte den ersten Linecheck vorher abschließen.'
        ],
        'Kontakt Management'=>['Management · [Name] · [Telefon] · [E-Mail]'],
        'Kontakt Technik'=>['Technische Leitung · [Name] · [Mobilnummer] · [E-Mail]'],
        'Zufahrt & Parken'=>[
            'Bitte die Zufahrt bis zum Bühnenzugang ermöglichen und nötige Durchfahrtsgenehmigungen vor der Anreise bereitstellen.',
            'Für [Anzahl] Transporter benötigen wir bühnennahe Stellplätze von [Zeit] vor bis [Zeit] nach dem Auftritt.'
        ],
        'Sicherheit'=>[
            'Bitte die geltenden Anforderungen an Veranstaltungstechnik, Bühnenbau, Rigging, Hebezeuge, elektrische Anlagen und Brandschutz berücksichtigen und die Zuständigkeiten vor Ort klären.',
            'Der Weg von der Ladezone zur Bühne muss eben, frei und beleuchtet sein. Bitte einen sicheren Bühnenaufgang vorsehen. Gestapelte Paletten sind als Aufgang ungeeignet.'
        ],
        'Personal'=>[
            'Während der gesamten Produktion benötigen wir vor Ort eine Ansprechperson, die den Aufbau und die eingesetzte Technik kennt.',
            'Bitte für das Be- und Entladen der Backline sowie die Kabelverlegung eine Hilfskraft zum Auf- und Abbau einplanen.',
            'Die Produktion bringt eine eigene Person für den FOH-Mix mit. Bitte freien Zugang zum Mischplatz, zur Beschallungsanlage und zu allen benötigten Anschlüssen ermöglichen.',
            'Bitte für die Show eine Fachkraft zur Bedienung der Lichtanlage einplanen. Falls das nicht möglich ist, vorab Rücksprache halten.',
            'Wenn ein Verfolgerscheinwerfer eingesetzt wird, bitte auch die Bedienung dafür einplanen.'
        ],
        'Bühne & Backline'=>[
            'Die nutzbare Spielfläche muss mindestens [Breite] m breit und [Tiefe] m tief sein. Bühnenhöhe über Gelände: [Höhe] m. Bitte einen mindestens [Breite] m breiten Zugang freihalten.',
            'Bei Veranstaltungen im Freien benötigen wir eine überdachte Bühne mit seitlichem Wetterschutz. Auch die Geräte und Anschlüsse müssen gegen Regen geschützt sein.',
            'Bitte die Vorderseiten der Bühne und der Podeste mit Bühnenmolton verkleiden.',
            'Wir bringen die komplette Backline einschließlich Instrumenten, Mikrofonen, Stativen, In-Ear-Monitoring und Verkabelung mit und übernehmen den Aufbau.',
            'Aufbau und Positionen der Instrumente, Racks und Podeste bitte dem Bühnenplan entnehmen.'
        ],
        'Riser'=>[
            'Schlagzeugpodest · [Breite] × [Tiefe] m · Höhe [Höhe] cm',
            'Keyboardpodest · [Breite] × [Tiefe] m · Höhe [Höhe] cm',
            'Gemeinsames Podest für Bläser und Begleitgesang · [Breite] × [Tiefe] m · Höhe [Höhe] cm'
        ],
        'PA & FOH'=>[
            'Wir reisen ohne eigene Beschallungsanlage an. Bitte eine professionelle PA für die Größe und Akustik des Veranstaltungsorts bereitstellen.',
            'Bitte ein aktiv getrenntes Zweiwege-System mit Subwoofern vorsehen. Der vereinbarte Pegel am FOH muss verzerrungsfrei erreichbar sein. Bitte System und Modell vorab abstimmen. Keine Eigenbauten oder Clubsysteme.',
            'Bitte die Subwoofer nach Möglichkeit getrennt von den Hauptlautsprechern ansteuern.',
            'Der FOH-Platz soll mittig im Publikumsbereich mit etwa [Abstand] m Abstand zur Bühne liegen. Ein Platz auf der Bühne oder in einem Nebenraum ist ungeeignet.',
            'Bei Open-Air-Veranstaltungen benötigt der FOH-Platz ein Dach und seitlichen Wetterschutz.'
        ],
        'Pausenmusik'=>['Bitte für die Pausenmusik ein Abspielgerät mit passendem Eingang am Mischplatz bereitstellen. Das Wiedergabeformat stimmen wir vorab ab.'],
        'Mischpult'=>[
            'Wir bringen das Mischpult und das Multicore mit und bauen beides selbst auf, sofern nichts anderes vereinbart wurde.',
            'Bitte vor unserer Ankunft eine zum eingesetzten Mischpult kompatible CAT-Leitung von der Bühne zum FOH verlegen. Protokoll und Anschlüsse vorab abstimmen.'
        ],
        'Anschlüsse'=>[
            'Für die Übergabe an die Hausanlage benötigen wir zwei symmetrische XLR-Eingänge mit Line-Pegel für die Stereosumme links und rechts.',
            'Bitte XLR- und Stromleitungen mit mindestens [Länge] m Reserve mittig oder seitlich am Bühnenaufgang bereitlegen.'
        ],
        'Licht'=>[
            'Bitte den gesamten vorderen Bühnenbereich bis zur Bühnenkante gleichmäßig ausleuchten. Der Gesang bewegt sich frei und ist nicht an feste Lichtpositionen gebunden.',
            'Auch im hinteren Bühnenbereich benötigen Schlagzeug, Keyboard, Bläser und Begleitgesang eine gleichmäßige Ausleuchtung.'
        ],
        'Strom'=>[
            'Bitte am Übergabepunkt eine separat abgesicherte Schutzkontaktsteckdose für das mitgebrachte Equipment bereitstellen.',
            'Die Backline benötigt einen eigenen Stromkreis mit [Anzahl] Schutzkontaktsteckdosen, [Spannung] V und insgesamt [Stromstärke] A. Bitte die Absicherung und den Fehlerstromschutz mit der Elektrofachkraft vor Ort abstimmen.'
        ],
        'Funkkoordination'=>[
            'Bitte die aufgeführten Mikrofon- und In-Ear-Frequenzen mit allen weiteren Funkstrecken vor Ort koordinieren. Mögliche Konflikte vor dem Soundcheck mit der technischen Leitung klären.',
            'Bitte während des Auftritts nicht benötigte, störende Funkstrecken nach Absprache abschalten. Sicherheitsrelevante Kommunikation muss verfügbar bleiben.',
            'Für die Steuerung nutzen wir WLAN im 2,4- und 5-GHz-Band. Bitte die Kanalbelegung mit der örtlichen Technik abstimmen.'
        ],
        'Bestätigung'=>["Die technischen Anforderungen wurden gelesen und bestätigt. Abweichungen sind mit der Produktion abgestimmt.\n\nDatum: ____________    Unterschrift: ________________________"]
    ];
}
function defaultTexts(): array {
    return [
        'Zufahrt & Parken'=>'Bitte die Zufahrt zum Ladebereich während des Auf- und Abbaus freihalten. Schickt uns vorab die genaue Anfahrtsadresse, die Durchfahrtshöhe und den Kontakt der Person, die uns vor Ort einweist.',
        'Bühne & Backline'=>'Die Bühne muss bei Ankunft der Produktion frei, sauber und für den Aufbau zugänglich sein. Bitte die nutzbare Breite, Tiefe und lichte Höhe vorab bestätigen. Die Positionen der Instrumente sind im Bühnenplan eingezeichnet.',
        'Anschlüsse'=>'Wir übergeben dem Haustechniker ein Stereo-Summensignal auf zwei XLR-Leitungen (links und rechts). Bitte den Übergabepunkt und die benötigten Kabellängen vorab abstimmen.',
        'PA & FOH'=>'Bitte eine auf den Veranstaltungsraum abgestimmte Beschallungsanlage bereitstellen. Der Mischplatz soll mittig vor der Bühne im Publikumsbereich liegen und freie Sicht auf die gesamte Bühne bieten.',
        'Monitoring'=>'Bitte die Anforderungen an das Monitoring vorab mit der technischen Leitung abstimmen.',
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
    $db->exec('CREATE TABLE IF NOT EXISTS template_positions(
        uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        template INTEGER NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
        position INTEGER NOT NULL, PRIMARY KEY(uid,template))');
    $db->exec('CREATE TABLE IF NOT EXISTS template_category_positions(
        uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category TEXT NOT NULL, position INTEGER NOT NULL, PRIMARY KEY(uid,category))');
    $db->exec('CREATE TABLE IF NOT EXISTS template_categories(
        uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category TEXT NOT NULL, PRIMARY KEY(uid,category))');
    $rows=sql($db,'SELECT t.* FROM templates t LEFT JOIN template_positions p ON p.template=t.id AND p.uid=?
        LEFT JOIN template_category_positions c ON c.category=t.category AND c.uid=?
        WHERE t.owner=? OR t.shared=1 ORDER BY c.position IS NULL,c.position,t.category COLLATE NOCASE,t.category,p.position IS NULL,p.position,t.id',
        [$user['id'],$user['id'],$user['id']])->fetchAll(PDO::FETCH_ASSOC);
    foreach($rows as &$row){
        $row['editable']=$row['shared']?$user['role']==='admin':$row['owner']===$user['id'];
    }
    return $rows;
}
function changeTemplate(PDO $db,array $user,array $library): int {
    $id=(int)($_POST['id']??0);
    $version=(int)($_POST['version']??-1);
    $existing=null;
    foreach($library as $row) if(($row['id']??null)===$id) $existing=$row;
    if($id && empty($existing['editable'])) stopRequest(403,'Kein Zugriff auf diesen Textbaustein.');
    if(isset($_POST['delete']) && $id){
        $result=sql($db,'DELETE FROM templates WHERE id=? AND version=?',[$id,$version]);
    }else{
        $category=$existing['category']??trim((string)($_POST['category']??''));
        if($category==='') $category='Allgemein';
        if(strlen($category)>480) throw new DomainException('Bitte Kategorie kürzen.');
        $texts=$_POST['extraContent']??[];
        if(!is_array($texts) || !array_is_list($texts) || ($id && $texts))
            throw new DomainException('Bitte alle Bausteine prüfen.');
        array_unshift($texts,$_POST['content']??'');
        foreach($texts as $i=>$value){
            $texts[$i]=is_string($value)?trim($value):'';
            if($texts[$i]==='' || strlen($texts[$i])>80000)
                throw new DomainException('Bitte den Text in Baustein '.($i+1).' prüfen.');
        }
        if(!validPassageFonts($db,$user,implode("\n",$texts)))throw new DomainException('Schrift nicht verfügbar.');
        $shared=(int)($user['role']==='admin' && isset($_POST['shared']));
        if($existing && $existing['owner']!==$user['id']) $shared=1;
        if(!$id){
            $db->beginTransaction();
            try{
                $insert=$db->prepare('INSERT INTO templates(category,title,content,shared,owner) VALUES(?,?,?,?,?)');
                foreach($texts as $content) $insert->execute([$category,$category,$content,$shared,$user['id']]);
                $db->commit();
                return count($texts);
            }catch(Throwable $error){
                $db->rollBack();
                throw $error;
            }
        }
        $result=sql($db,'UPDATE templates SET content=?,shared=?,version=version+1 WHERE id=? AND version=?',[$texts[0],$shared,$id,$version]);
    }
    if(!$result->rowCount()) throw new DomainException('Dieser Baustein wurde zwischenzeitlich geändert. Bitte neu laden.');
    return 1;
}

function textCategories(PDO $db,array $user): array {
    return sql($db,'SELECT n.category FROM (
        SELECT category FROM templates WHERE owner=? OR shared=1
        UNION SELECT category FROM template_categories WHERE uid=?
    ) n LEFT JOIN template_category_positions p ON p.uid=? AND p.category=n.category
    ORDER BY p.position IS NULL,p.position,n.category COLLATE NOCASE,n.category',
        [$user['id'],$user['id'],$user['id']])->fetchAll(PDO::FETCH_COLUMN);
}

function sortTemplateCategories(PDO $db,array $user): void {
    $order=json_decode((string)$_POST['order'],true);
    $expected=textCategories($db,$user);
    if(!is_array($order) || !array_is_list($order) || count(array_filter($order,'is_string'))!==count($order))
        stopRequest(422,'Ungültige Reihenfolge.');
    $check=$order;
    sort($check,SORT_STRING);
    sort($expected,SORT_STRING);
    if($check!==$expected) stopRequest(409,'Die Kategorien wurden inzwischen geändert.');
    $db->beginTransaction();
    sql($db,'DELETE FROM template_category_positions WHERE uid=?',[$user['id']]);
    $save=$db->prepare('INSERT INTO template_category_positions(uid,category,position) VALUES(?,?,?)');
    foreach($order as $position=>$category) $save->execute([$user['id'],$category,$position]);
    $db->commit();
}
function sortTemplates(PDO $db,array $user,array $library): void {
    if(($_POST['scope']??'')==='categories'){
        sortTemplateCategories($db,$user);
        return;
    }
    $category=$_POST['category']??null;
    $ids=json_decode((string)$_POST['order'],true);
    $expected=array_column(array_filter($library,fn($row)=>$row['category']===$category),'id');
    if(!is_string($category) || $category==='' || strlen($category)>480 || !is_array($ids) || !array_is_list($ids))
        stopRequest(422,'Ungültige Reihenfolge.');
    $move=(int)($_POST['move']??0);
    if($move){
        $item=array_column($library,null,'id')[$move]??null;
        if(empty($item['editable'])) stopRequest(403,'Kein Zugriff auf diesen Textbaustein.');
        if($item['category']===$category || $item['version']!==(int)($_POST['version']??-1))
            stopRequest(409,'Der Baustein wurde inzwischen geändert.');
        $expected[]=$move;
    }
    if(!$expected) stopRequest(422,'Ungültige Reihenfolge.');
    $check=$ids;
    sort($check);
    sort($expected);
    if($check!==$expected) stopRequest(409,'Die Kategorie wurde inzwischen geändert.');
    $db->beginTransaction();
    if($move){
        $update=sql($db,'UPDATE templates SET category=?,title=?,version=version+1 WHERE id=? AND version=?',
            [$category,$item['title']===$item['category']?$category:$item['title'],$move,$item['version']]);
        if(!$update->rowCount()){
            $db->rollBack();
            stopRequest(409,'Der Baustein wurde inzwischen geändert.');
        }
        sql($db,'INSERT OR IGNORE INTO template_categories(uid,category) VALUES(?,?)',[$user['id'],$item['category']]);
        sql($db,'DELETE FROM template_positions WHERE template=?',[$move]);
    }
    $save=$db->prepare('INSERT OR REPLACE INTO template_positions(uid,template,position) VALUES(?,?,?)');
    foreach($ids as $position=>$id) $save->execute([$user['id'],$id,$position]);
    $db->commit();
}

function changeTextCategory(PDO $db,array $user): string {
    $source=(string)($_POST['source']??'');
    $operation=$_POST['categoryAction']??'';
    $delete=$operation==='delete';
    $target=trim((string)($_POST['target']??''));
    $snapshot=json_decode((string)($_POST['snapshot']??''),true);
    if(!in_array($operation,['create','rename','move','delete'],true) || ($operation!=='create' && $source==='')
        || (!$delete && ($target==='' || $target===$source || strlen($target)>480 || preg_match('/[\x00-\x1f]/',$target))))
        throw new DomainException('Bitte einen anderen Kategorienamen angeben.');

    $db->exec('BEGIN IMMEDIATE');
    try{
        $library=textLibrary($db,$user);
        $categories=textCategories($db,$user);
        $exists=in_array($target,$categories,true);
        if($operation==='create'){
            if($exists) throw new DomainException('Dieser Kategoriename ist bereits vergeben.');
            sql($db,'INSERT INTO template_categories(uid,category) VALUES(?,?)',[$user['id'],$target]);
            $db->exec('COMMIT');
            return 'Kategorie angelegt.';
        }
        $items=[];
        foreach($library as $row){
            if($row['category']!==$source) continue;
            if(!$row['editable']) throw new DomainException('Für diese Kategorie fehlen Bearbeitungsrechte.');
            $items[$row['id']]=$row['version'];
        }
        ksort($items);
        if(!in_array($source,$categories,true) || $items!==$snapshot)
            throw new DomainException('Die Kategorie wurde inzwischen geändert. Bitte neu laden.');
        if($operation==='rename' && $exists) throw new DomainException('Dieser Kategoriename ist bereits vergeben.');
        if($operation==='move' && !$exists && $target!=='Allgemein')
            throw new DomainException('Die Zielkategorie ist nicht mehr verfügbar.');

        $change=$db->prepare($delete?'DELETE FROM templates WHERE id=?':
            'UPDATE templates SET title=CASE WHEN title=category THEN ? ELSE title END,category=?,version=version+1 WHERE id=?');
        foreach($items as $id=>$version){
            $change->execute($delete?[$id]:[$target,$target,$id]);
            if($operation==='move') sql($db,'DELETE FROM template_positions WHERE template=?',[$id]);
        }
        if($operation==='rename'){
            sql($db,'UPDATE template_categories SET category=? WHERE uid=? AND category=?',[$target,$user['id'],$source]);
        }else{
            sql($db,'DELETE FROM template_categories WHERE uid=? AND category=?',[$user['id'],$source]);
        }
        if(!$delete && !$exists){
            sql($db,'UPDATE OR REPLACE template_category_positions SET category=? WHERE uid=? AND category=?',
                [$target,$user['id'],$source]);
        }else{
            sql($db,'DELETE FROM template_category_positions WHERE uid=? AND category=?',[$user['id'],$source]);
        }
        $db->exec('COMMIT');
    }catch(Throwable $error){
        $db->exec('ROLLBACK');
        throw $error;
    }
    return match($operation){
        'rename'=>'Kategorie umbenannt.',
        'move'=>'Kategorie gelöscht und Bausteine verschoben.',
        'delete'=>$items?'Kategorie und Bausteine gelöscht.':'Kategorie gelöscht.'
    };
}
