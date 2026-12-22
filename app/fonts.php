<?php
declare(strict_types=1);

function fontTable(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS rider_fonts(
        id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id),
        name TEXT NOT NULL COLLATE NOCASE, content TEXT NOT NULL, UNIQUE(owner,name))');
}

function validTrueType(string $bytes,?string &$cut): bool {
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
    if(isset($tables['fvar']) || array_diff(['head','maxp','hhea','hmtx','cmap','glyf','loca','name','OS/2'],array_keys($tables))) return false;
    if($tables['OS/2'][1]<10) return false;
    $os=$tables['OS/2'][0];
    $weight=unpack('n',$bytes,$os+4)[1];
    if($weight<1 || $weight>1000) return false;
    $label=[100=>'Thin',200=>'ExtraLight',300=>'Light',400=>'Regular',500=>'Medium',
        600=>'SemiBold',700=>'Bold',800=>'ExtraBold',900=>'Black'][$weight]??'';
    $italic=$tables['OS/2'][1]>=64 && (unpack('n',$bytes,$os+62)[1] & 0x201);
    $cut=trim($weight.' '.$label.($italic?' Italic':''));
    // Restricted, no subsetting, and bitmap-only licences are incompatible with this PDF export.
    return !(unpack('n',$bytes,$tables['OS/2'][0]+8)[1] & 0x302);
}

function availableFont(PDO $db,array $user,string $id): bool {
    if(in_array($id,['Sans','Serif','Mono'],true)) return true;
    if(!preg_match('/^[a-f0-9]{32}$/D',$id)) return false;
    fontTable($db);
    $owner=sql($db,'SELECT owner FROM rider_fonts WHERE id=?',[$id])->fetchColumn();
    if($owner===false) return false;
    if($owner===$user['id']) return true;
    $rows=sql($db,'SELECT r.body,r.owner,s.access FROM riders r LEFT JOIN shares s ON s.rider=r.id AND s.uid=? WHERE instr(r.body,?)>0',[$user['id'],$id]);
    foreach($rows as $row){
        if(!riderAccess($user,$row)) continue;
        $layout=json_decode($row['body'],true,16)[5]??[];
        if(in_array($id,[$layout['bodyFont']??null,$layout['titleFont']??null],true)) return true;
    }
    return false;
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
        echo json_encode($row,JSON_THROW_ON_ERROR);
        return;
    }
    if($operation==='upload'){
        $name=is_string($data['name']??null)?trim($data['name']):'';
        $bytes=is_string($data['content']??null)?base64_decode($data['content'],true):false;
        if(!$name || strlen($name)>240 || !$bytes || !validTrueType($bytes,$cut))
            stopRequest(422,'Bitte eine statische TTF-Schrift bis 2 MB mit erlaubter PDF-Einbettung wählen.');
        if(($data['family']??false)===true) $name.=' · '.$cut;
        $id=bin2hex(random_bytes(16));
        $result=sql($db,'INSERT OR IGNORE INTO rider_fonts(id,owner,name,content) VALUES(?,?,?,?)',
            [$id,$owner,$name,base64_encode($bytes)]);
        if(!$result->rowCount()) stopRequest(409,'Dieser Schriftname ist bereits vergeben.');
    }elseif($operation!=='list') stopRequest(422,'Ungültige Aktion.');
    echo json_encode(['selected'=>$operation==='upload'?$id:null,
        'items'=>sql($db,'SELECT id,name FROM rider_fonts WHERE owner=? ORDER BY name',[$owner])->fetchAll(PDO::FETCH_ASSOC)],JSON_THROW_ON_ERROR);
}
