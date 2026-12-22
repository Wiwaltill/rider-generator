<?php
$raw=file_get_contents('php://input',false,null,0,4000001);
if(strlen($raw)>4000000) stopRequest(413,'Speicherlimit erreicht');
$data=json_decode($raw,true,12);
function validFields(mixed $row,int $count): bool {
    return is_array($row) && array_is_list($row) && count($row)===$count && count(array_filter($row,'is_string'))===$count;
}
function validBlocks(mixed $rows): bool {
    if(validFields($rows,5)) return true;
    if(!is_array($rows) || !array_is_list($rows)) return false;
    $required=['1','2','3'];
    foreach($rows as $block){
        if(!validFields($block,4) || !in_array($block[3],['','1'],true)) return false;
        if($block[0]==='text') continue;
        $index=array_search($block[0],$required,true);
        if($index===false) return false;
        unset($required[$index]);
    }
    return !$required;
}
$id=$data['id']??null;
$operation=$data['operation']??'';
if(!is_string($id) || !preg_match('/^[a-z0-9-]{1,48}$/D',$id) || !in_array($operation,['create','update','delete'],true))
    stopRequest(422,'Ungültiger Speichervorgang');
if($operation!=='delete'){
    $p=$data['project']??null;
    if(!is_array($p) || !array_is_list($p) || count($p)!==5 || !validFields($p[0],6)
        || !validFields($p[1],9) || !validBlocks($p[4])) stopRequest(422,'Projekt ungültig');
    foreach([$p[2],$p[3]] as $rows){
        if(!is_array($rows) || !array_is_list($rows)) stopRequest(422,'Liste ungültig');
        foreach($rows as $row) if(!validFields($row,3)) stopRequest(422,'Zeile ungültig');
    }
}
$db->exec('BEGIN IMMEDIATE');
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
