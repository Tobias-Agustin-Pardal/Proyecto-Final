<?php
require_once "../conexion.php";
header("Content-Type: application/json; charset=utf-8");

try {
    $sql = "SELECT id_descuento, nombre_descuento, porcentaje_desc, fecha_inicio, fecha_fin FROM descuentos ORDER BY id_descuento ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    $descuentos = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "ok" => true,
        "descuentos" => $descuentos
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "ok" => false,
        "error" => "No se pudieron obtener los descuentos"
    ]);
}