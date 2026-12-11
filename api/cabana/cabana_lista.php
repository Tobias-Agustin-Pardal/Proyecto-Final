<?php
require_once "../conexion.php";

try {
    $sql = "SELECT id_cabana, nombre_cabana, valor_cabana, estado_cabana FROM cabanas ORDER BY id_cabana ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    $cabanas = $stmt->fetchAll();

    echo json_encode(array(
        "ok" => true,
        "cabanas" => $cabanas
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudieron obtener las cabañas"
    ));
}