<?php
declare(strict_types=1);
function logoData(string $bytes): string {
    $info=@getimagesizefromstring($bytes);
    if(!$info || !in_array($info['mime'],['image/png','image/jpeg','image/webp'],true)
        || min($info[0],$info[1])<1 || max($info[0],$info[1])>8192 || $info[0]*$info[1]>25000000
        || strlen($bytes)>5242880) throw new InvalidArgumentException('Bitte PNG, JPEG oder WebP bis 5 MB und 25 Megapixel wählen.');
    return 'data:'.$info['mime'].';base64,'.base64_encode($bytes);
}
$db->exec('CREATE TABLE IF NOT EXISTS design(id INTEGER PRIMARY KEY, primary_color TEXT, header_color TEXT, theme TEXT, logo TEXT, central INTEGER)');
$personal=$db->query('SELECT * FROM design WHERE id=1')->fetch(PDO::FETCH_ASSOC) ?: [
    'primary_color'=>'#0d6efd','header_color'=>'#0d6efd','theme'=>'system','logo'=>'','central'=>1
];
$personal['company_name']=$admin['company']??'';
$central=$enabled && $personal['central'];
$brand=$central?json_decode($config['brand'],true):$personal;
if($central && $logged && $isGet && !isset($_SERVER['HTTP_X_DIRECTORY_REFRESH']) && ($brand['refresh_after']??0)<=time()){
    try{
        $brand=portalBrand(portalClient($config),$callback);
    }catch(RuntimeException|InvalidArgumentException){
        // Keep the last validated branding during an outage.
        $brand['refresh_after']=time()+300;
    }
    sql($db,'UPDATE portal_config SET brand=? WHERE generation=? AND enabled=1 AND brand=?',
        [json_encode($brand,JSON_THROW_ON_ERROR),$config['generation'],$config['brand']]);
}
if($user) $user['company']=$brand['company_name']?:$personal['company_name'];
$logo=$brand['logo']??'';

function saveDesign(PDO $db,array $personal): never {
    if(isset($_POST['central']) && !isset($_POST['company'])){
        $db->exec('UPDATE design SET central=1 WHERE id=1');
        $_SESSION['notice']='Portaldesign aktiviert.';
        header('Location: ./?page=system',true,303);
        exit;
    }
    try {
        $company=trim((string)($_POST['company']??''));
        $theme=$_POST['theme']??'';
        $colors=[];
        foreach(['primary_color','header_color'] as $field){
            $value=strtolower((string)($_POST[$field]??''));
            if(!preg_match('/^#[a-f0-9]{6}$/D',$value)) throw new InvalidArgumentException('Bitte gültige Hex-Farben eingeben.');
            $colors[]=$value;
        }
        if($company==='' || strlen($company)>150 || !in_array($theme,['light','dark','system'],true))
            throw new InvalidArgumentException('Bitte Firmenname und Darstellung prüfen.');
        $image=isset($_POST['remove_logo'])?'':$personal['logo'];
        $file=$_FILES['logo']??null;
        if($file && $file['error']!==UPLOAD_ERR_NO_FILE){
            if($file['error']!==UPLOAD_ERR_OK || $file['size']>5242880 || !is_uploaded_file($file['tmp_name']))
                throw new InvalidArgumentException('Logo konnte nicht geladen werden. Bitte Dateigröße und Uploadlimit prüfen.');
            $image=logoData(file_get_contents($file['tmp_name']));
        }
        $db->beginTransaction();
        $db->prepare('UPDATE users SET company=? WHERE id=1')->execute([$company]);
        $db->prepare('INSERT OR REPLACE INTO design VALUES(1,?,?,?,?,?)')
           ->execute([...$colors,$theme,$image,(int)isset($_POST['central'])]);
        $db->commit();
        $_SESSION['notice']='Firmenauftritt gespeichert.';
    }catch(InvalidArgumentException $e){
        $_SESSION['noticeError']=true;
        $_SESSION['notice']=$e->getMessage();
    }
    header('Location: ./?page=system',true,303);
    exit;
}
