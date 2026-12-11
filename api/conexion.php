<?php
header("Content-Type: application/json; charset=UTF-8");

$host = "localhost";
$db   = "kalua_db"; // Cambialo por el nombre real de tu base
$user = "admin";          // Tu usuario de MySQL
$pass = "admin_kalua";              // Tu contraseña de MySQL
$charset = "utf8mb4";

$dsn = "mysql:host=" . $host . ";dbname=" . $db . ";charset=" . $charset;

$opciones = array(
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false
);

try {
    $pdo = new PDO($dsn, $user, $pass, $opciones);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "Error de conexion a la base de datos"
    ));
    exit;
}