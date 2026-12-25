<?php
declare(strict_types=1);

// Persist pairing, identities and grants together. New identities keep minimal roles.
function savePortalConnection(PDO $db,string $issuer,string $client,string $secret,array $brand,array $accounts,bool $requested): bool
{
    $generation=bin2hex(random_bytes(16));
    $db->beginTransaction();
    try{
        $hasAdmin=false;
        foreach($accounts as $account){
            $uid=provision($db,['iss'=>$issuer]+$account);
            $local=sql($db,'SELECT active,role FROM users WHERE id=?',[$uid])->fetch(PDO::FETCH_ASSOC);
            if($local && $local['active'] && $local['role']==='admin')$hasAdmin=true;
        }
        $enabled=$requested && $hasAdmin;
        $db->prepare('INSERT OR REPLACE INTO portal_config VALUES(1,?,?,?,?,?,?)')
            ->execute([$issuer,$client,$secret,$generation,(int)$enabled,json_encode($brand,JSON_THROW_ON_ERROR)]);
        $db->exec('DELETE FROM grants');
        foreach($accounts as $account)sql($db,'INSERT INTO grants VALUES(?,?)',[$generation,$account['sub']]);
        $db->commit();return $enabled;
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
