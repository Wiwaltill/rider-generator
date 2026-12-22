<?php
declare(strict_types=1);
function riderAccess(array $user,array $row): string {
    if($user['role']==='admin' || $user['id']===$row['owner']) return 'manage';
    if($user['role']==='user') return 'edit';
    return $row['access']??'';
}
function visibleRiders(PDO $db,array $user): array {
    $q=sql($db,"SELECT r.*,s.access,u.name FROM riders r JOIN users u ON u.id=r.owner
        LEFT JOIN shares s ON s.rider=r.id AND s.uid=?
        WHERE r.owner=? OR ? IN ('admin','user') OR s.uid IS NOT NULL ORDER BY r.rowid",
        [$user['id'],$user['id'],$user['role']]);
    $result=['ids'=>[],'projects'=>[],'rights'=>[],'versions'=>[],'owners'=>[]];
    foreach($q as $row){
        $id=$row['id'];
        $result['ids'][]=$id;
        $result['projects'][]=json_decode($row['body'],true,16,JSON_THROW_ON_ERROR);
        $result['rights'][$id]=riderAccess($user,$row);
        $result['versions'][$id]=$row['version'];
        $result['owners'][$id]=$row['name'];
    }
    return $result;
}
function managedRider(PDO $db,array $user,string $id): array {
    $row=sql($db,'SELECT * FROM riders WHERE id=?',[$id])->fetch();
    if(!$row || riderAccess($user,$row)!=='manage') stopRequest(403,'Keine Berechtigung für Freigaben.');
    return $row;
}
function changeShare(PDO $db,array $user): void {
    $id=(string)($_POST['rider']??'');
    $row=managedRider($db,$user,$id);
    $uid=(int)($_POST['uid']??0);
    $access=$_POST['access']??'';
    if($access===''){
        sql($db,'DELETE FROM shares WHERE rider=? AND uid=?',[$id,$uid]);
        return;
    }
    if(!in_array($access,['read','edit'],true) || $row['owner']===$uid ||
        !sql($db,"SELECT 1 FROM users WHERE id=? AND active=1 AND role='freelancer'",[$uid])->fetchColumn())
        throw new DomainException('Bitte einen aktiven Freelancer auswählen.');
    sql($db,'INSERT OR REPLACE INTO shares(rider,uid,access) VALUES(?,?,?)',[$id,$uid,$access]);
}
function insertExample(PDO $db,int $uid): void {
    sql($db,'INSERT INTO riders(id,owner,body) VALUES(?,?,?)',[bin2hex(random_bytes(16)),$uid,file_get_contents(__DIR__.'/example.json')]);
}
