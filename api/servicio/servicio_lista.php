<?php
require_once "../conexion.php";

try {
    $sql = "SELECT id_servicio, nombre_servicio, precio_servicio, descripcion FROM servicios ORDER BY nombre_servicio ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    $servicios = $stmt->fetchAll();

    echo json_encode(array(
        "ok" => true,
        "servicios" => $servicios
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudieron obtener los servicios"
    ));
}