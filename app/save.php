<?php
require_once __DIR__.'/fonts.php';
$raw=file_get_contents('php://input',false,null,0,4000001);
if(strlen($raw)>4000000) stopRequest(413,'Speicherlimit erreicht');
$data=json_decode($raw,true,12);
if($action==='riderFonts'){
    handleFonts($db,$user,is_array($data)?$data:[]);
    return;
}
function validFields(mixed $row,int $count): bool {
    return is_array($row) && array_is_list($row) && count($row)===$count && count(array_filter($row,'is_string'))===$count;
}
function validRiderLayout(mixed $layout): bool {
    global $db,$user;
    if(!is_array($layout)) return false;
    foreach(['titleColor','headingColor','bodyColor','footerColor'] as $key){
        if(!array_key_exists($key,$layout)) continue;
        if(!is_string($layout[$key]) || !preg_match('/^#[a-fA-F0-9]{6}$/D',$layout[$key])) return false;
        unset($layout[$key]);
    }
    foreach(['titleSize'=>[12,44],'headingSize'=>[9,24],'bodySize'=>[8,16],'footerSize'=>[6,12]] as $key=>[$min,$max]){
        if(!array_key_exists($key,$layout)) continue;
        $value=$layout[$key];
        if(!(is_int($value) || is_float($value)) || $value<$min || $value>$max || floor(2*$value)!=2*$value) return false;
        unset($layout[$key]);
    }
    foreach(['bodyWeight','titleWeight','headingWeight','footerWeight'] as $key){
        if(!array_key_exists($key,$layout)) continue;
        if(!is_int($layout[$key]) || $layout[$key]<1 || $layout[$key]>1000) return false;
        unset($layout[$key]);
    }
    foreach(RIDER_FONT_FIELDS as $key){
        if(!array_key_exists($key,$layout)) continue;
        if(!is_string($layout[$key]) || !availableFont($db,$user,$layout[$key])) return false;
        unset($layout[$key]);
    }
    if(count($layout)!==8
        || !in_array($layout['header']??null,['standard','classic','inline','center'],true)
        || !is_bool($layout['columns']??null) || !is_bool($layout['showName']??null)
        || !is_int($layout['size']??null) || $layout['size']<10 || $layout['size']>36) return false;
    foreach(['ink','accent','paper'] as $key){
        if(!is_string($layout[$key]??null) || !preg_match('/^#[a-fA-F0-9]{6}$/D',$layout[$key])) return false;
    }
    $logo=$layout['logo']??null;
    if($logo==='') return true;
    if(!is_string($logo) || strlen($logo)>900000 || !preg_match('~^data:image/(png|jpeg);base64,~',$logo,$match)) return false;
    $bytes=base64_decode(substr($logo,strlen($match[0])),true);
    $info=$bytes===false?false:@getimagesizefromstring($bytes);
    return $info && $info['mime']==='image/'.$match[1] && $info[0]<=1200 && $info[1]<=720;
}
function validStageSize(mixed $size): bool {
    if(!is_array($size) || count($size)!==2) return false;
    foreach(['widthCm','depthCm'] as $key){
        $value=$size[$key]??null;
        if(!is_int($value) || $value<1 || $value>100000) return false;
    }
    return true;
}
function validStage(mixed $items): bool {
    if(validFields($items,9)) return true;
    if(!is_array($items) || !array_is_list($items)) return false;
    foreach($items as $item){
        if(!is_array($item) || !is_string($item['label']??null)
            || !in_array($item['type']??null,['drums','guitar','bass','keys','mic','brass','sax','trombone','trumpet','tuba','clarinet','rack','amp','wedge','power','dj','riser','custom'],true)
            || (array_key_exists('sizePercent',$item) && (!is_int($item['sizePercent']) || $item['sizePercent']<50 || $item['sizePercent']>250))
            || (array_key_exists('groupId',$item) && (!is_string($item['groupId']) || !preg_match('/^[a-f0-9-]{36}$/D',$item['groupId'])))
            || (array_key_exists('angle',$item) && (!is_int($item['angle']) || $item['angle']<0 || $item['angle']>359))
            || !is_int($item['x']??null) || $item['x']<0 || $item['x']>1000
            || !is_int($item['y']??null) || $item['y']<0 || $item['y']>540) return false;
        if(array_key_exists('labelX',$item) || array_key_exists('labelY',$item)){
            if(!is_int($item['labelX']??null) || abs($item['labelX'])>1000
                || !is_int($item['labelY']??null) || abs($item['labelY'])>540)return false;
        }
        if($item['type']!=='riser' && ($item['x']<95 || $item['x']>905 || $item['y']<50 || $item['y']>469)) return false;
        if($item['type']==='riser'){
            foreach(['widthCm','depthCm','heightCm'] as $dimension){
                $value=$item[$dimension]??null;
                if(!is_int($value) || $value<1 || $value>9999) return false;
            }
        }
    }
    return true;
}
function validMHz(mixed $value): bool {
    return is_string($value) && preg_match('/^\d{1,10},\d{3,6}$/D',$value) && (float)str_replace(',','.',$value)>0;
}
function validRadioList(mixed $radio): bool {
    if(is_array($radio) && array_key_exists('columns',$radio)){
        if(!in_array($radio['columns'],[1,2,3,4],true)) return false;
        unset($radio['columns']);
    }
    if(!is_array($radio) || count($radio)!==2 || !is_bool($radio['showNames']??null)
        || !is_array($radio['channels']??null) || !array_is_list($radio['channels']) || count($radio['channels'])>1000) return false;
    foreach($radio['channels'] as $channel){
        if(is_array($channel) && array_key_exists('tunings',$channel)){
            $values=$channel['tunings'];
            if(($channel['kind']??null)!=='channel' || !is_array($values) || !array_is_list($values) || count($values)<2) return false;
            foreach($values as $value) if(!validMHz($value)) return false;
            unset($channel['tunings']);
        }
        if(!is_array($channel) || count($channel)!==4 || !is_bool($channel['selected']??null)
            || !in_array($channel['kind']??null,['channel','reserve','coordination'],true)
            || !is_string($channel['name']??null) || strlen($channel['name'])>1024 || preg_match('/[\r\n]/',$channel['name'])
            || !validMHz($channel['mhz']??null)) return false;
    }
    return true;
}
function validBlocks(mixed $rows): bool {
    if(validFields($rows,5)) return true;
    if(!is_array($rows) || !array_is_list($rows)) return false;
    $required=['1','2','3'];
    foreach($rows as $block){
        if(is_array($block) && array_is_list($block) && count($block)===5 && $block[0]==='text'){
            if(!validRadioList(array_pop($block))) return false;
        }
        if(($block[0]??null)==='text' && is_array($block[2]??null)){
            $parts=$block[2];
            if(!$parts || !validFields($parts,count($parts))) return false;
            $block[2]='';
        }
        if(!validFields($block,4) || !in_array($block[3],['','1'],true)) return false;
        if($block[0]==='text') continue;
        $index=array_search($block[0],$required,true);
        if($index===false) return false;
        unset($required[$index]);
    }
    return !$required;
}
if($action==='stageClipboard'){
    $row=sql($db,'SELECT r.owner,s.access FROM riders r LEFT JOIN shares s ON s.rider=r.id AND s.uid=? WHERE r.id=?',
        [$user['id'],$data['id']??''])->fetch();
    if(!$row || !in_array(riderAccess($user,$row),['edit','manage'],true)) stopRequest(403,'Keine Bearbeitungsrechte.');
    if(($data['operation']??'')==='copy'){
        $items=$data['items']??null;
        if(!validStage($items) || !$items || validFields($items,9)) stopRequest(422,'Ungültige Bühnenelemente.');
        $_SESSION['stageClipboard']=['source'=>$data['id'],'items'=>$items];
        http_response_code(204);
    }elseif(($data['operation']??'')==='paste'){
        header('Content-Type: application/json');
        echo json_encode($_SESSION['stageClipboard']??null,JSON_THROW_ON_ERROR);
    }else stopRequest(422,'Ungültige Aktion.');
    return;
}
if($action==='layoutTemplate' || $action==='stageTemplate'){
    $stage=$action==='stageTemplate';
    $table=$stage?'stage_templates':'layout_templates';
    $db->exec('CREATE TABLE IF NOT EXISTS ' . $table . '(
        id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL REFERENCES users(id),
        name TEXT NOT NULL COLLATE NOCASE, layout TEXT NOT NULL, UNIQUE(owner,name))');
    $owner=$user['id'];
    $operation=$data['operation']??'';
    $id=$data['id']??null;
    if($operation==='create'){
        $name=is_string($data['name']??null)?trim($data['name']):'';
        $payload=$data[$stage?'stage':'layout']??null;
        if(!$stage)$db->exec('BEGIN IMMEDIATE');
        $valid=$stage ? (validStage($payload) && $payload && !validFields($payload,9)) : validRiderLayout($payload);
        if($stage && isset($payload['size'],$payload['items'])){
            $valid=count($payload)===2 && validStageSize($payload['size']) && validStage($payload['items'])
                && $payload['items'] && !validFields($payload['items'],9);
        }
        if($name==='' || strlen($name)>320 || !$valid)
            stopRequest(422,'Bitte Vorlagenname und Inhalt prüfen.');
        $stmt=sql($db,'INSERT OR IGNORE INTO ' . $table . '(owner,name,layout) VALUES(?,?,?)',
            [$owner,$name,json_encode($payload,JSON_THROW_ON_ERROR)]);
        if(!$stmt->rowCount()) stopRequest(409,'Dieser Vorlagenname ist bereits vergeben.');
        $id=(int)$db->lastInsertId();
        if(!$stage)$db->exec('COMMIT');
    }elseif($operation==='load' && is_int($id)){
        $layout=sql($db,'SELECT layout FROM ' . $table . ' WHERE owner=? AND id=?',[$owner,$id])->fetchColumn();
        if(!$layout) stopRequest(404,'Vorlage nicht gefunden.');
        header('Content-Type: application/json');
        echo $layout;
        return;
    }elseif($operation==='delete' && is_int($id)){
        sql($db,'DELETE FROM ' . $table . ' WHERE owner=? AND id=?',[$owner,$id]);
    }elseif($operation!=='list') stopRequest(422,'Ungültige Aktion.');
    header('Content-Type: application/json');
    echo json_encode(['selected'=>$operation==='create'?$id:null,
        'items'=>sql($db,'SELECT id,name FROM ' . $table . ' WHERE owner=? ORDER BY name',[$owner])->fetchAll(PDO::FETCH_ASSOC)],JSON_THROW_ON_ERROR);
    return;
}
$id=$data['id']??null;
$operation=$data['operation']??'';
if(!is_string($id) || !preg_match('/^[a-z0-9-]{1,48}$/D',$id) || !in_array($operation,['create','update','delete'],true))
    stopRequest(422,'Ungültiger Speichervorgang');
$db->exec('BEGIN IMMEDIATE');
if($operation!=='delete'){
    $p=$data['project']??null;
    if(!is_array($p) || !array_is_list($p) || !in_array(count($p),[5,6,7],true)
        || (count($p)===7 && !validStageSize($p[6]))
        || (count($p)>=6 && !validRiderLayout($p[5])) || !(validFields($p[0],6)
            || (validFields($p[0],9) && in_array($p[0][6],['compact','long'],true)))
        || !validStage($p[1]) || !validBlocks($p[4])) stopRequest(422,'Projekt ungültig');
    if(!validPassageFonts($db,$user,riderPassages($p)))stopRequest(422,'Schrift nicht verfügbar.');
    foreach([$p[2],$p[3]] as $rows){
        if(!is_array($rows) || !array_is_list($rows)) stopRequest(422,'Liste ungültig');
        foreach($rows as $row) if(!validFields($row,3)) stopRequest(422,'Zeile ungültig');
    }
}
if(!sql($db,'SELECT 1 FROM users WHERE id=? AND active=1 AND auth_version=?',[$user['id'],$user['auth_version']])->fetchColumn())
    stopRequest(403,'Kontorechte geändert.');
$body=json_encode($data['project']??null,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
if($operation==='create'){
    $stmt=sql($db,'INSERT OR IGNORE INTO riders(id,owner,body) VALUES(?,?,?)',[$id,$user['id'],$body]);
    $version=0;
}else{
    $row=sql($db,'SELECT r.*,s.access FROM riders r LEFT JOIN shares s ON s.rider=r.id AND s.uid=? WHERE r.id=?',[$user['id'],$id])->fetch();
    $access=$row?riderAccess($user,$row):'';
    if($access!=='manage' && !($operation==='update' && $access==='edit')) stopRequest(403,'Keine Berechtigung.');
    if(($data['version']??null)!==$row['version']) stopRequest(409,'Rider wurde bereits geändert.');
    $version=$row['version']+1;
    $stmt=$operation==='delete'?sql($db,'DELETE FROM riders WHERE id=?',[$id]):
        sql($db,'UPDATE riders SET version=?,body=? WHERE id=?',[$version,$body,$id]);
}
if(!$stmt->rowCount()) stopRequest(409,'Rider wurde geändert.');
$db->exec('COMMIT');
echo $version;
