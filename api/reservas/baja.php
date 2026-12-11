<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

$metodo = $_SERVER["REQUEST_METHOD"] ?? "POST";
if (!in_array($metodo, array("POST", "DELETE", "PATCH"), true)) {
    http_response_code(405);
    echo json_encode(array(
        "ok" => false,
        "error" => "Método no permitido"
    ));
    exit;
}

$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true);
if (!is_array($data)) {
    $data = array_merge($_GET, $_POST);
}

$idReserva = isset($data["id_reserva"]) ? filter_var($data["id_reserva"], FILTER_VALIDATE_INT) : false;

if ($idReserva === false || $idReserva <= 0) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "ID de reserva inválido"
    ));
    exit;
}

try {
    $pdo->beginTransaction();

    $stmtCheck = $pdo->prepare("SELECT id_reserva, estado_reserva FROM reserva WHERE id_reserva = :id LIMIT 1");
    $stmtCheck->execute(array(":id" => $idReserva));
    $reserva = $stmtCheck->fetch();

    if (!$reserva) {
        $pdo->rollBack();
        http_response_code(404);
        echo json_encode(array(
            "ok" => false,
            "error" => "La reserva no existe"
        ));
        exit;
    }

    $upd = $pdo->prepare(
        "UPDATE reserva
         SET estado_reserva = :estado
         WHERE id_reserva = :id"
    );
    $upd->execute(array(
        ":estado" => "cancelada",
        ":id" => $idReserva
    ));

    $pdo->commit();

    echo json_encode(array(
        "ok" => true,
        "id_reserva" => $idReserva,
        "estado_reserva" => "cancelada",
        "accion" => "cancelada"
    ));
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo cancelar la reserva"
    ));
}