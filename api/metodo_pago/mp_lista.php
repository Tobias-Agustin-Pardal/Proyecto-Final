<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

try {
    $stmt = $pdo->prepare("SELECT id_metodo, nombre_metodo FROM metodo_pago ORDER BY id_metodo ASC");
    $stmt->execute();
    $metodos = $stmt->fetchAll();

    echo json_encode(array(
        "ok" => true,
        "metodos_pago" => $metodos
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudieron obtener los métodos de pago"
    ));
}