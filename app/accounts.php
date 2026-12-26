<?php
declare(strict_types=1);
const ROLES=['admin'=>'Admin','user'=>'Nutzer','freelancer'=>'Freelancer'];
function sql(PDO $db,string $query,array $params=[]): PDOStatement {
    $q=$db->prepare($query);
    $q->execute($params);
    return $q;
}
function migrateAccounts(PDO $db): void {
    $db->exec('PRAGMA foreign_keys=ON');
    if((int)$db->query('PRAGMA user_version')->fetchColumn()>=1) return;
    $db->exec('BEGIN IMMEDIATE');
    if((int)$db->query('PRAGMA user_version')->fetchColumn()===0){
        $db->exec("ALTER TABLE users ADD COLUMN name TEXT NOT NULL DEFAULT '';
            ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'freelancer';
            ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
            ALTER TABLE users ADD COLUMN auth_version INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE users ADD COLUMN avatar TEXT;
            ALTER TABLE users ADD COLUMN portal_name TEXT;
            ALTER TABLE attempts ADD COLUMN uid INTEGER;
            CREATE UNIQUE INDEX usernames ON users(username COLLATE NOCASE);
            UPDATE users SET name=coalesce(username,'Portalkonto '||id);
            UPDATE users SET role='admin' WHERE id=1;
            CREATE TABLE riders(id TEXT PRIMARY KEY,owner INTEGER REFERENCES users(id),body TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 0);
            CREATE TABLE shares(rider TEXT REFERENCES riders(id) ON DELETE CASCADE,uid INTEGER REFERENCES users(id),access TEXT NOT NULL,PRIMARY KEY(rider,uid));
            CREATE TABLE grants(generation TEXT,subject TEXT, PRIMARY KEY(generation,subject));");
        foreach($db->query('SELECT id,projects FROM users ORDER BY id') as $row){
            if($row['projects']===null) continue;
            $existing=json_decode($row['projects'],true,16,JSON_THROW_ON_ERROR);
            foreach($existing['projects'] as $i=>$body){
                $id=$existing['ids'][$i]??'legacy-'.$i;
                if(sql($db,'SELECT 1 FROM riders WHERE id=?',[$id])->fetchColumn()) $id=bin2hex(random_bytes(16));
                sql($db,'INSERT INTO riders(id,owner,body) VALUES(?,?,?)',[$id,$row['id'],json_encode($body,JSON_THROW_ON_ERROR)]);
            }
        }
        $db->exec('PRAGMA user_version=1');
    }
    $db->exec('COMMIT');
}
function provision(PDO $db,array $identity): int {
    $keys=[$identity['iss'],$identity['sub']];
    $uid=sql($db,'SELECT uid FROM identities WHERE issuer=? AND subject=?',$keys)->fetchColumn();
    if(!$uid){
        $db->exec("INSERT INTO users(company,password) VALUES('','!')");
        $uid=$db->lastInsertId();
        sql($db,'INSERT INTO identities VALUES(?,?,?)',[...$keys,$uid]);
    }
    sql($db,'UPDATE users SET name=?,portal_name=? WHERE id=? AND (name IS NOT ? OR portal_name IS NOT ?)',[$identity['name'],$identity['username'],$uid,$identity['name'],$identity['username']]);
    return (int)$uid;
}
function syncDirectory(PDO $db,array $config): void {
    $rows=portalClient($config)->accounts();
    $db->exec('BEGIN IMMEDIATE');
    $db->exec('DELETE FROM grants');
    foreach($rows as $row){
        provision($db,['iss'=>$config['issuer']]+$row);
        sql($db,'INSERT INTO grants VALUES(?,?)',[$config['generation'],$row['sub']]);
    }
    $db->exec('COMMIT');
}
function localHash(string $password): string {
    if(strlen($password)>72 || !preg_match('/\A.{12,}\z/us',$password) || str_contains($password,"\0"))
        throw new DomainException('Das Passwort braucht mindestens 12 Zeichen und darf höchstens 72 Bytes lang sein.');
    return password_hash($password,PASSWORD_DEFAULT);
}
function profileFields(): array {
    $name=trim((string)($_POST['name']??''));
    $username=trim((string)($_POST['username']??''));
    if($name==='' || strlen($name)>480 || ($username!=='' && !preg_match('/^[a-zA-Z0-9._-]{2,64}$/D',$username)))
        throw new DomainException('Bitte Namen und Benutzernamen prüfen.');
    return [$name,$username===''?null:$username];
}
function changeAccount(PDO $db,array $user,string $action): void {
    $password=(string)($_POST['password']??'');
    $role=$_POST['role']??'freelancer';
    if(!is_string($role) || !isset(ROLES[$role])) throw new DomainException('Ungültige Rolle.');
    if($action==='profile'){
        if($user['email']===null) throw new DomainException('Profil bitte im Portal ändern.');
        [$name,$username]=profileFields();
        $hash=$user['password'];
        if($password!==''){
            if(!password_verify((string)($_POST['current']??''),$hash) || $password!==($_POST['repeat']??''))
                throw new DomainException('Aktuelles Passwort oder Wiederholung falsch.');
            $hash=localHash($password);
        }
        $avatar=isset($_POST['remove_avatar'])?null:$user['avatar'];
        $file=$_FILES['avatar']??null;
        if($file && $file['error']!==UPLOAD_ERR_NO_FILE){
            if($file['error']!==UPLOAD_ERR_OK || $file['size']>5242880 || !is_uploaded_file($file['tmp_name']))
                throw new DomainException('Profilbild konnte nicht hochgeladen werden.');
            $avatar=logoData(file_get_contents($file['tmp_name']));
        }
        $q=sql($db,'UPDATE users SET name=?,username=?,password=?,avatar=?,auth_version=auth_version+1 WHERE id=? AND auth_version=?',
            [$name,$username,$hash,$avatar,$user['id'],$user['auth_version']]);
        if(!$q->rowCount()) throw new DomainException('Konto wurde geändert. Bitte erneut anmelden.');
        session_regenerate_id(true);
        $_SESSION['auth_version']++;
        return;
    }
    if($action==='add_user'){
        [$name,$username]=profileFields();
        $email=strtolower(trim((string)($_POST['email']??'')));
        if(!filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($email)>190) throw new DomainException('Ungültige E-Mail-Adresse.');
        sql($db,"INSERT INTO users(company,name,username,email,password,role) VALUES('',?,?,?,?,?)",[$name,$username,$email,localHash($password),$role]);
        return;
    }
    $uid=(int)($_POST['id']??0);
    if($uid===$user['id']) throw new DomainException('Dein eigenes Konto kannst du nur unter Profil ändern.');
    $member=sql($db,'SELECT email,password FROM users WHERE id=?',[$uid])->fetch();
    if(!$member || ($member['email']===null && $password!=='')) throw new DomainException('Konto oder Passwortänderung ungültig.');
    $active=(int)isset($_POST['active']);
    $hash=$password===''?null:localHash($password);
    $mode=$db->query("SELECT name FROM sqlite_master WHERE type='table' AND name='portal_config'")->fetchColumn()?$db->query('SELECT * FROM portal_config WHERE id=1')->fetch():null;
    $q=sql($db,"UPDATE users SET role=?,active=?,password=coalesce(?,password),auth_version=auth_version+1
        WHERE id=? AND ((?='admin' AND CAST(? AS INTEGER)=1) OR EXISTS
        (SELECT 1 FROM users WHERE id<>? AND role='admin' AND active=1 AND (CASE WHEN CAST(? AS INTEGER)=1 THEN EXISTS(SELECT 1 FROM identities WHERE uid=users.id AND issuer=?) ELSE email IS NOT NULL END)))",
        [$role,$active,$hash,$uid,$role,$active,$uid,(int)!empty($mode['enabled']),$mode['issuer']??'']);
    if(!$q->rowCount()) throw new DomainException('Mindestens ein erreichbarer aktiver Admin muss erhalten bleiben.');
}
function accountToken(): void {
    echo '<input type="hidden" name="csrf" value="'.h($_SESSION['csrf']).'">';
}
function roleChoices(string $selected): void {
    foreach(ROLES as $value=>$label)
        echo '<option value="'.$value.'"'.($selected===$value?' selected':'').'>'.$label.'</option>';
}
