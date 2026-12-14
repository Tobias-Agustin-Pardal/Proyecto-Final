<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(array(
        "ok" => false,
        "error" => "Método no permitido"
    ));
    exit;
}

$limite = isset($_GET["limite"]) ? filter_var($_GET["limite"], FILTER_VALIDATE_INT) : 0;

try {
    $sql = "SELECT m.id_movimiento,
                   m.fecha_mov,
                   m.tipo_mov,
                   m.es_sena,
                   m.descripcion,
                   m.id_metodo,
                   m.valor,
                   mp.nombre_metodo
            FROM movimientos m
            LEFT JOIN metodo_pago mp ON mp.id_metodo = m.id_metodo
            ORDER BY m.fecha_mov DESC, m.id_movimiento DESC";

    if ($limite && $limite > 0) {
        $limiteSeguro = min($limite, 100);
        $sql .= " LIMIT " . (int) $limiteSeguro;
    }

    $stmt = $pdo->query($sql);
    $movimientos = $stmt->fetchAll();

    echo json_encode(array(
        "ok" => true,
        "movimientos" => $movimientos
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "Error al obtener movimientos: " . $e->getMessage()
    ));
}