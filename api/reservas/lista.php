<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

try {
    $sql = "SELECT
                r.id_reserva,
                r.fecha_creacion,
                r.fecha_inicio,
                r.fecha_fin,
                r.precio_total,
                r.estado_reserva,
                r.dni_cliente,
                c.nombre_cliente,
                c.apellido_cliente,
                c.mail_cliente,
                c.telefono_cliente,
                c.saldo,
                a.id_cabana,
                cb.nombre_cabana
            FROM reserva r
            LEFT JOIN cliente c ON c.dni_cliente = r.dni_cliente
            LEFT JOIN asigna a ON a.id_reserva = r.id_reserva
            LEFT JOIN cabanas cb ON cb.id_cabana = a.id_cabana
            ORDER BY r.id_reserva DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    $reservas = $stmt->fetchAll();

    echo json_encode(array(
        "ok" => true,
        "reservas" => $reservas
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudieron obtener las reservas"
    ));
}