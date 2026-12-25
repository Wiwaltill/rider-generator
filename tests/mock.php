<?php
// Only loaded in the disposable test copy. Exercise stale caches without real delays.
$_SERVER['HTTPS']='on';$_SERVER['HTTP_HOST']='rider.example.org';$_SERVER['SERVER_PORT']=443;
$scenario=trim((string)@file_get_contents(__DIR__.'/scenario'));
if($scenario==='revoked' && isset($_SESSION['identity'])) $_SESSION['checked']=time()-61;
if(in_array($scenario,['branding','outage'],true) && $config){
    $cached=json_decode($config['brand'],true);
    $cached['refresh_after']=0;
    $config['brand']=json_encode($cached);
    sql($db,'UPDATE portal_config SET brand=?',[$config['brand']]);
}
function mockPortal(string $url,array $headers,?string $post): array {
    global $scenario;
    if($scenario==='outage') return [503,''];
    $issuer='https://portal.example.org/index.php';
    parse_str(parse_url($url,PHP_URL_QUERY),$query);
    parse_str($post??'',$fields);
    $client=str_repeat('a',64);
    $base=['issuer'=>$issuer,'client_id'=>$client,'version'=>1];
    if($query['api']==='v1'){
        $reply=$base+['authorization_endpoint'=>$issuer];
        foreach(['exchange','services','connection','avatar','accounts'] as $name)
            $reply[$name.'_endpoint']=$issuer.'?api=v1/'.$name;
        return [200,json_encode($reply)];
    }
    if($scenario==='revoked' && $query['api']==='v1/services') return [403,''];
    if(!in_array('X-Portal-Key: '.str_repeat($scenario==='rotation'?'d':'b',64),$headers,true) || $fields['client_id']!==$client) return [401,''];
    $expires=time()+3600;
    $reply=match($query['api']){
        'v1/connection'=>$base+['saml'=>json_decode(file_get_contents(__DIR__.'/saml-metadata.json'),true),'redirect_uri'=>'https://rider.example.org/portal-login',
            'branding'=>['company_name'=>$scenario==='branding'?'Neue Firma':'Test','theme'=>'system','header_color'=>'#123456','primary_color'=>'#123456','logo_url'=>null]],
        'v1/accounts'=>$base+['accounts'=>[
            ['sub'=>'7','name'=>'Anna Test','username'=>'anna','is_admin'=>true],
            ['sub'=>'8','name'=>'Bert Beispiel','username'=>'bert']
        ]],
        'v1/avatar'=>$base+['sub'=>$fields['sub']??'7','avatar'=>['type'=>'image/png',
            'data'=>'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=']],
        'v1/saml-session'=>['iss'=>$issuer,'sub'=>$fields['sub'],'name'=>$fields['sub']==='8'?'Bert Beispiel':'Anna Test','username'=>$fields['sub']==='8'?'bert':'anna','services_expires'=>$expires,'services_ticket'=>$expires.'.'.str_repeat('e',64)],
        'v1/services'=>$base+['services'=>[
            ['url'=>'https://cloud.example.org','name'=>'Production Cloud','icon'=>'cloud'],
            ['url'=>'https://power.example.org','name'=>'Stromplaner','icon'=>'plug'],
            ['url'=>'https://labels.example.org','name'=>'Tourlabel Creator','icon'=>'box'],
            ['url'=>'https://cards.example.org','name'=>'vCards','icon'=>'website'],
            ['url'=>'https://other.example.org','name'=>'Weiterer Dienst','icon'=>'unknown'],
            ['url'=>'https://docs.example.org','name'=>'Cheatsheets und ausführliche Anleitungen','icon'=>'folder']
        ]],
    };
    return [200,json_encode($reply)];
}
