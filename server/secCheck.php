<?php
/**
 * 微信小程序内容安全检测接口（图片 img_sec_check + 文本 msg_sec_check）
 * 部署路径：https://api.haiyong.site/moyu/secCheck.php
 * 部署说明：只需将下方 $appSecret 替换为你小程序（YOUR_WECHAT_APPID）的真实 AppSecret（与 login.php 里一致）
 */
header('Content-Type: application/json; charset=utf-8');

$appId = 'YOUR_WECHAT_APPID';
$appSecret = '请替换为你的小程序AppSecret';

function jsonOut($code, $msg, $extra = []) {
    echo json_encode(array_merge(['code' => $code, 'msg' => $msg], $extra), JSON_UNESCAPED_UNICODE);
    exit;
}

function getAccessToken($appId, $appSecret, $forceRefresh = false) {
    $cacheFile = sys_get_temp_dir() . '/wx_token_' . md5($appId) . '.json';
    if (!$forceRefresh && file_exists($cacheFile)) {
        $cached = json_decode(file_get_contents($cacheFile), true);
        if (!empty($cached['access_token']) && !empty($cached['expires_at']) && time() < $cached['expires_at']) {
            return $cached['access_token'];
        }
    }

    $url = "https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid={$appId}&secret={$appSecret}";
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    $resp = curl_exec($ch);
    curl_close($ch);

    $data = json_decode($resp, true);
    if (empty($data['access_token'])) {
        jsonOut(500, '获取微信 access_token 失败，请检查 AppSecret 配置', ['wx' => $data]);
    }

    file_put_contents($cacheFile, json_encode([
        'access_token' => $data['access_token'],
        'expires_at' => time() + max(600, intval($data['expires_in'] ?? 7200) - 300)
    ]));
    return $data['access_token'];
}

function shrinkImageIfNeeded($tmpPath, $mime) {
    // 微信 img_sec_check 要求图片不超过 1MB，超过时若开启 GD 则自动压缩
    if (filesize($tmpPath) <= 950 * 1024 || !function_exists('imagecreatefromstring')) {
        return [$tmpPath, $mime];
    }
    $raw = @file_get_contents($tmpPath);
    $img = @imagecreatefromstring($raw);
    if (!$img) return [$tmpPath, $mime];

    $w = imagesx($img);
    $h = imagesy($img);
    $maxSide = 750;
    if ($w > $maxSide || $h > $maxSide) {
        $scale = $maxSide / max($w, $h);
        $nw = max(1, intval($w * $scale));
        $nh = max(1, intval($h * $scale));
        $dst = imagecreatetruecolor($nw, $nh);
        imagecopyresampled($dst, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
        imagedestroy($img);
        $img = $dst;
    }

    $outPath = sys_get_temp_dir() . '/wx_sec_' . uniqid() . '.jpg';
    imagejpeg($img, $outPath, 75);
    imagedestroy($img);
    return [$outPath, 'image/jpeg'];
}

function callWxImgCheck($token, $filePath, $mime) {
    $url = "https://api.weixin.qq.com/wxa/img_sec_check?access_token={$token}";
    $cfile = new CURLFile($filePath, $mime ?: 'image/jpeg', 'media.jpg');
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, ['media' => $cfile]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    $resp = curl_exec($ch);
    curl_close($ch);
    return json_decode($resp, true);
}

function callWxMsgCheck($token, $content) {
    $url = "https://api.weixin.qq.com/wxa/msg_sec_check?access_token={$token}";
    $payload = json_encode(['content' => $content], JSON_UNESCAPED_UNICODE);
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    $resp = curl_exec($ch);
    curl_close($ch);
    return json_decode($resp, true);
}

$type = $_GET['type'] ?? '';
$body = null;
if (!$type) {
    $raw = file_get_contents('php://input');
    $body = json_decode($raw, true);
    $type = $body['type'] ?? ($_POST['type'] ?? '');
}

if ($type === 'image') {
    if (empty($_FILES['media']) || $_FILES['media']['error'] !== UPLOAD_ERR_OK) {
        jsonOut(400, '缺少图片文件');
    }
    $tmpPath = $_FILES['media']['tmp_name'];
    $mime = $_FILES['media']['type'] ?? 'image/jpeg';
    list($checkPath, $checkMime) = shrinkImageIfNeeded($tmpPath, $mime);

    $token = getAccessToken($appId, $appSecret, false);
    $wxRes = callWxImgCheck($token, $checkPath, $checkMime);
    if (in_array($wxRes['errcode'] ?? -1, [40001, 42001], true)) {
        $token = getAccessToken($appId, $appSecret, true);
        $wxRes = callWxImgCheck($token, $checkPath, $checkMime);
    }

    if ($checkPath !== $tmpPath && file_exists($checkPath)) {
        @unlink($checkPath);
    }

    $errcode = intval($wxRes['errcode'] ?? -1);
    if ($errcode === 0) {
        jsonOut(0, 'ok');
    } elseif ($errcode === 87014) {
        jsonOut(87014, '内容含有违规信息');
    } else {
        jsonOut(500, '图片安全检测异常', ['errcode' => $errcode, 'errmsg' => $wxRes['errmsg'] ?? '']);
    }
} elseif ($type === 'text') {
    if ($body === null) {
        $body = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    }
    $content = trim(strval($body['content'] ?? ''));
    if ($content === '') {
        jsonOut(0, 'ok');
    }

    $token = getAccessToken($appId, $appSecret, false);
    $wxRes = callWxMsgCheck($token, $content);
    if (in_array($wxRes['errcode'] ?? -1, [40001, 42001], true)) {
        $token = getAccessToken($appId, $appSecret, true);
        $wxRes = callWxMsgCheck($token, $content);
    }

    $errcode = intval($wxRes['errcode'] ?? -1);
    $suggest = $wxRes['result']['suggest'] ?? 'pass';
    if ($errcode === 0 && $suggest === 'pass') {
        jsonOut(0, 'ok');
    } elseif ($errcode === 87014 || $suggest !== 'pass') {
        jsonOut(87014, '内容含有违规信息');
    } else {
        jsonOut(500, '文本安全检测异常', ['errcode' => $errcode, 'errmsg' => $wxRes['errmsg'] ?? '']);
    }
} else {
    jsonOut(400, '参数 type 必须为 image 或 text');
}
