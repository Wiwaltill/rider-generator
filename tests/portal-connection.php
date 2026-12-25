<?php
declare(strict_types=1);
require __DIR__.'/../app/accounts.php';require __DIR__.'/../app/portal-connection.php';
function check(bool $ok,string $why):void{if(!$ok)throw new RuntimeException($why);}
$db=new PDO('sqlite::memory:');$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE,PDO::FETCH_ASSOC);
$db->exec('CREATE TABLE users(id INTEGER PRIMARY KEY,company TEXT NOT NULL,username TEXT UNIQUE,email TEXT UNIQUE,password TEXT NOT NULL,projects TEXT,revision INTEGER DEFAULT 0);CREATE TABLE attempts(stamp INTEGER NOT NULL);CREATE TABLE identities(issuer TEXT,subject TEXT,uid INTEGER UNIQUE,PRIMARY KEY(issuer,subject));CREATE TABLE portal_config(id INTEGER PRIMARY KEY,issuer TEXT,client TEXT,secret TEXT,generation TEXT,enabled INTEGER,brand TEXT)');
$db->exec("INSERT INTO users VALUES(1,'Company','owner','owner@example.org','existing-hash',NULL,0)");
migrateAccounts($db);
$issuer='https://portal.example.org/index.php';$accounts=[['sub'=>'7','name'=>'Member','username'=>'member','is_admin'=>true]];
check(!savePortalConnection($db,$issuer,'client','key',[],$accounts,true),'Enabled without a reachable Rider administrator');
$uid=(int)$db->query("SELECT uid FROM identities WHERE subject='7'")->fetchColumn();
check($uid!==1 && $db->query('SELECT password FROM users WHERE id=1')->fetchColumn()==='existing-hash','Existing local account changed or merged');
check($db->query('SELECT role FROM users WHERE id='.$uid)->fetchColumn()==='freelancer','Portal admin silently elevated');
$db->exec("UPDATE users SET role='admin' WHERE id=$uid");
$db->exec("INSERT INTO riders VALUES('rider-1',$uid,'{}',3)");
$db->exec("INSERT INTO shares VALUES('rider-1',1,'read')");
$before=$db->query('SELECT * FROM riders')->fetchAll();$shares=$db->query('SELECT * FROM shares')->fetchAll();
check(savePortalConnection($db,$issuer,'client','key',[],$accounts,true),'Explicit Rider admin could not activate SSO');
check((int)$db->query("SELECT uid FROM identities WHERE subject='7'")->fetchColumn()===$uid,'Stable identity changed');
check($db->query('SELECT * FROM riders')->fetchAll()===$before && $db->query('SELECT * FROM shares')->fetchAll()===$shares,'Existing riders or grants changed');
$db->exec("UPDATE users SET active=0 WHERE id=$uid");
check(!savePortalConnection($db,$issuer,'client','key',[],$accounts,true),'Inactive administrator enabled SSO');
check(!savePortalConnection($db,$issuer,'client','key',[],[],true),'Revoked grant enabled SSO');
check((int)$db->query('SELECT count(*) FROM users')->fetchColumn()===2,'Revocation removed accounts');
echo "PASS pairing activation, explicit roles, stable IDs, local passwords, rider data and grants\n";
