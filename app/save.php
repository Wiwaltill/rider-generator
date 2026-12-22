<?php
$raw=file_get_contents('php://input',false,null,0,4000001);
if(strlen($raw)>4000000) stopRequest(413,'Speicherlimit erreicht');
$data=json_decode($raw,true,12);
function validFields(mixed $row,int $count): bool {
    return is_array($row) && array_is_list($row) && count($row)===$count && count(array_filter($row,'is_string'))===$count;
}
$projects=$data['projects']??null;
if(!is_array($projects) || !array_is_list($projects) || !is_int($data['current']??null)
    || ($projects ? !isset($projects[$data['current']]) : $data['current']!==0) || !is_int($data['revision']??null)) stopRequest(422,'Ungültige Projektdaten');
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
$ids=$data['ids']??null;
if(!is_array($ids) || !array_is_list($ids) || count($ids)!==count($projects) || count(array_filter($ids,'is_string'))!==count($ids)
    || count(array_unique($ids))!==count($ids)) stopRequest(422,'Ungültige Rider-Kennungen');
foreach($ids as $id) if(!preg_match('/^[a-z0-9-]{1,48}$/D',$id)) stopRequest(422,'Ungültige Rider-Kennung');
foreach($projects as $p){
    if(!is_array($p) || !array_is_list($p) || count($p)!==5 || !validFields($p[0],6)
        || !validFields($p[1],9) || !validBlocks($p[4])) stopRequest(422,'Projekt ungültig');
    foreach([$p[2],$p[3]] as $rows){
        if(!is_array($rows) || !array_is_list($rows)) stopRequest(422,'Liste ungültig');
        foreach($rows as $row) if(!validFields($row,3)) stopRequest(422,'Zeile ungültig');
    }
}
$stmt=$db->prepare('UPDATE users SET projects=?,revision=revision+1 WHERE id=? AND revision=?');
$stmt->execute([$raw,$_SESSION['uid'],$data['revision']]);
if(!$stmt->rowCount()) stopRequest(409,'In anderem Fenster geändert');
echo $data['revision']+1;
