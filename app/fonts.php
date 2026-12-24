<?php
declare(strict_types=1);

function fontTable(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS rider_fonts(
        id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id),
        name TEXT NOT NULL COLLATE NOCASE, content TEXT NOT NULL, UNIQUE(owner,name))');
}

function validTrueType(string $bytes,?string &$cut,?array &$range=null): bool {
    $size=strlen($bytes);
    if($size<12 || $size>2097152 || substr($bytes,0,4)!=="\x00\x01\x00\x00") return false;
    $count=unpack('n',$bytes,4)[1];
    if($count>128 || 12+16*$count>$size) return false;
    $tables=[];
    for($i=0;$i<$count;$i++){
        $pos=12+16*$i;
        $tag=substr($bytes,$pos,4);
        ['offset'=>$offset,'length'=>$length]=unpack('Noffset/Nlength',$bytes,$pos+8);
        if(isset($tables[$tag]) || $offset<12+16*$count || $offset+$length>$size) return false;
        $tables[$tag]=[$offset,$length];
    }
    if(array_diff(['head','maxp','hhea','hmtx','cmap','glyf','loca','name','OS/2'],array_keys($tables))) return false;
    if($tables['OS/2'][1]<10) return false;
    $os=$tables['OS/2'][0];
    $weight=unpack('n',$bytes,$os+4)[1];
    if($weight<1 || $weight>1000) return false;
    $label=[100=>'Thin',200=>'ExtraLight',300=>'Light',400=>'Regular',500=>'Medium',
        600=>'SemiBold',700=>'Bold',800=>'ExtraBold',900=>'Black'][$weight]??'';
    $italic=$tables['OS/2'][1]>=64 && (unpack('n',$bytes,$os+62)[1] & 0x201);
    $cut=trim($weight.' '.$label.($italic?' Italic':''));
    $range=null;
    if(isset($tables['fvar'])){
        [$start,$length]=$tables['fvar'];
        if($length<16 || !isset($tables['gvar'])) return false;
        $axes=unpack('noffset/nreserved/ncount/nstride',$bytes,$start+4);
        if($axes['offset']<16 || $axes['stride']<20 || $axes['offset']+$axes['count']*$axes['stride']>$length) return false;
        for($i=0;$i<$axes['count'];$i++){
            $axis=$start+$axes['offset']+$i*$axes['stride'];
            if(substr($bytes,$axis,4)!=='wght') continue;
            $values=unpack('Nmin/Ndefault/Nmax',$bytes,$axis+4);
            $min=(int)ceil($values['min']/65536);
            $max=(int)floor($values['max']/65536);
            if($min<1 || $max>1000 || $min>=$max || $values['default']<$values['min'] || $values['default']>$values['max']) return false;
            $range=[$min,$max];
            $cut="Variabel {$min}–{$max}".($italic?' Italic':'');
        }
        if(!$range) return false;
    }
    // Restricted, no subsetting, and bitmap-only licences are incompatible with this PDF export.
    return !(unpack('n',$bytes,$tables['OS/2'][0]+8)[1] & 0x302);
}

const RIDER_FONT_FIELDS=['titleFont','headingFont','bodyFont','footerFont','italicFont','boldFont','boldItalicFont'];
function passageFontIds(string $text): array {
    preg_match_all('/\[font=([a-f0-9]{32}(?:,(?:[a-f0-9]{32})?){0,3})(?::(?:[1-9][0-9]{0,2}|1000))?\]/',$text,$matches);
    $ids=[];
    foreach($matches[1] as $token)
        foreach(explode(',',$token) as $id)if($id!=='')$ids[$id]=true;
    return array_keys($ids);
}
function riderPassages(array $project): string {
    return json_encode([$project[0]??[],$project[4]??[]],JSON_THROW_ON_ERROR);
}
function validPassageFonts(PDO $db,array $user,string $text): bool {
    foreach(passageFontIds($text) as $id)if(!availableFont($db,$user,$id))return false;
    return true;
}
function templateUsesFont(PDO $db,string $id,?int $uid=null): bool {
    if(!$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='templates'")->fetchColumn())return false;
    $rows=sql($db,'SELECT content FROM templates WHERE instr(content,?)>0'.($uid===null?'':' AND (owner=? OR shared=1)'),
        $uid===null?[$id]:[$id,$uid]);
    foreach($rows as $row)if(in_array($id,passageFontIds($row['content']),true))return true;
    return false;
}
function availableFont(PDO $db,array $user,string $id): bool {
    if(in_array($id,['Helvetica','Arial','Sans','Serif','Mono','Roboto','NotoSerif','NotoSansMono'],true)) return true;
    if(!preg_match('/^[a-f0-9]{32}$/D',$id)) return false;
    fontTable($db);
    $owner=sql($db,'SELECT owner FROM rider_fonts WHERE id=?',[$id])->fetchColumn();
    if($owner===false) return false;
    if($owner===$user['id'] || templateUsesFont($db,$id,$user['id'])) return true;
    $rows=sql($db,'SELECT r.body,r.owner,s.access FROM riders r LEFT JOIN shares s ON s.rider=r.id AND s.uid=? WHERE instr(r.body,?)>0',[$user['id'],$id]);
    foreach($rows as $row){
        if(!riderAccess($user,$row)) continue;
        $project=json_decode($row['body'],true,16);
        if(in_array($id,passageFontIds(riderPassages($project)),true))return true;
        $layout=$project[5]??[];
        foreach(RIDER_FONT_FIELDS as $field)
            if(($layout[$field]??null)===$id)return true;
    }
    return false;
}

function fontInUse(PDO $db,string $id): bool {
    if(templateUsesFont($db,$id))return true;
    $sources=['riders'=>'body'];
    if($db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='layout_templates'")->fetchColumn())
        $sources['layout_templates']='layout';
    foreach($sources as $table=>$column){
        $rows=sql($db,"SELECT $column FROM $table WHERE instr($column,?)>0",[$id]);
        foreach($rows as $row){
            $data=json_decode($row[$column],true,16,JSON_THROW_ON_ERROR);
            if($table==='riders' && in_array($id,passageFontIds(riderPassages($data)),true))return true;
            $layout=$table==='riders'?($data[5]??[]):$data;
            foreach(RIDER_FONT_FIELDS as $field)
                if(($layout[$field]??null)===$id)return true;
        }
    }
    return false;
}

function fontFamilyName(string $name): string {
    return preg_replace('/ · (?:Variabel |[0-9]{1,4}\b)[^·]*$/u','',$name);
}

function handleFonts(PDO $db,array $user,array $data): void {
    fontTable($db);
    $owner=$user['id'];
    $operation=$data['operation']??'';
    $id=$data['id']??'';
    header('Content-Type: application/json');
    if($operation==='load'){
        if(!is_string($id) || !availableFont($db,$user,$id)) stopRequest(404,'Schrift nicht gefunden.');
        $row=sql($db,'SELECT name,content FROM rider_fonts WHERE id=?',[$id])->fetch(PDO::FETCH_ASSOC);
        if(!$row) stopRequest(404,'Schrift nicht gefunden.');
        validTrueType(base64_decode($row['content']),$cut,$range);
        $row['range']=$range;
        $row['cut']=$cut;
        echo json_encode($row,JSON_THROW_ON_ERROR);
        return;
    }
    if($operation==='deleteFamily'){
        $family=$data['family']??null;
        $expected=$data['ids']??null;
        if(!is_string($family) || !is_array($expected) || !array_is_list($expected) || !$expected
            || count(array_filter($expected,'is_string'))!==count($expected))stopRequest(422,'Ungültige Schriftfamilie.');
        $db->exec('BEGIN IMMEDIATE');
        $ids=[];
        foreach(sql($db,'SELECT id,name FROM rider_fonts WHERE owner=? ORDER BY id',[$owner]) as $row){
            if(fontFamilyName($row['name'])===$family)$ids[]=$row['id'];
        }
        sort($expected,SORT_STRING);
        if($ids!==$expected)stopRequest(409,'Die Schriftfamilie hat sich geändert. Bitte Seite neu laden.');
        foreach($ids as $fontId){
            if(fontInUse($db,$fontId))stopRequest(409,'Ein Schnitt wird noch in einem Rider oder einer Vorlage verwendet. Die Familie bleibt erhalten.');
        }
        foreach($ids as $fontId)sql($db,'DELETE FROM rider_fonts WHERE owner=? AND id=?',[$owner,$fontId]);
        $db->exec('COMMIT');
    }elseif(in_array($operation,['rename','delete'],true)){
        if(!is_string($id))stopRequest(422,'Ungültige Schrift.');
        $db->exec('BEGIN IMMEDIATE');
        $current=sql($db,'SELECT name FROM rider_fonts WHERE owner=? AND id=?',[$owner,$id])->fetchColumn();
        if($current===false)stopRequest(404,'Schrift nicht gefunden.');
        if(($data['previous']??null)!==$current)stopRequest(409,'Schrift wurde geändert. Bitte Seite neu laden.');
        if($operation==='delete'){
            if(fontInUse($db,$id))stopRequest(409,'Diese Schrift wird noch in einem Rider oder einer Vorlage verwendet.');
            sql($db,'DELETE FROM rider_fonts WHERE owner=? AND id=?',[$owner,$id]);
        }else{
            $name=is_string($data['name']??null)?trim($data['name']):'';
            if($name==='' || strlen($name)>240)stopRequest(422,'Bitte einen Familiennamen eingeben.');
            if(preg_match('/ · (?:Variabel |[0-9]{1,4}\b)[^·]*$/u',$current,$match))$name.=$match[0];
            $changed=sql($db,'UPDATE OR IGNORE rider_fonts SET name=? WHERE owner=? AND id=?',[$name,$owner,$id]);
            if(!$changed->rowCount())stopRequest(409,'Dieser Schriftname ist bereits vergeben.');
        }
        $db->exec('COMMIT');
    }elseif($operation==='upload'){
        $name=is_string($data['name']??null)?trim($data['name']):'';
        $bytes=is_string($data['content']??null)?base64_decode($data['content'],true):false;
        if(!$name || strlen($name)>240 || !$bytes || !validTrueType($bytes,$cut))
            stopRequest(422,'Bitte eine TTF-Datei bis 2 MB mit erlaubter PDF-Einbettung (statisch oder variabel mit wght-Achse) wählen.');
        if(($data['family']??false)===true) $name.=' · '.$cut;
        $id=bin2hex(random_bytes(16));
        $result=sql($db,'INSERT OR IGNORE INTO rider_fonts(id,owner,name,content) VALUES(?,?,?,?)',
            [$id,$owner,$name,base64_encode($bytes)]);
        if(!$result->rowCount()) stopRequest(409,'Dieser Schriftname ist bereits vergeben.');
    }elseif($operation!=='list') stopRequest(422,'Ungültige Aktion.');
    echo json_encode(['selected'=>$operation==='upload'?$id:null,
        'items'=>sql($db,'SELECT id,name FROM rider_fonts WHERE owner=? ORDER BY name',[$owner])->fetchAll(PDO::FETCH_ASSOC)],JSON_THROW_ON_ERROR);
}
