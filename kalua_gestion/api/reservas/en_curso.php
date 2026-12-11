<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

$metodo = $_SERVER["REQUEST_METHOD"] ?? "POST";
if (!in_array($metodo, array("POST", "PATCH", "PUT"), true)) {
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

    $stmtRes = $pdo->prepare(
        "SELECT r.id_reserva, r.estado_reserva, a.id_cabana
         FROM reserva r
         LEFT JOIN asigna a ON a.id_reserva = r.id_reserva
         WHERE r.id_reserva = :id
         LIMIT 1"
    );
    $stmtRes->execute(array(":id" => $idReserva));
    $reserva = $stmtRes->fetch();

    if (!$reserva) {
        $pdo->rollBack();
        http_response_code(404);
        echo json_encode(array(
            "ok" => false,
            "error" => "La reserva no existe"
        ));
        exit;
    }

    if (strtolower(trim((string) $reserva["estado_reserva"])) === "cancelada") {
        $pdo->rollBack();
        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "No se puede poner en curso una reserva cancelada"
        ));
        exit;
    }

    $updRes = $pdo->prepare(
        "UPDATE reserva
         SET estado_reserva = :estado
         WHERE id_reserva = :id"
    );
    $updRes->execute(array(
        ":estado" => "en curso",
        ":id" => $idReserva
    ));

    $idCabana = isset($reserva["id_cabana"]) ? (int) $reserva["id_cabana"] : 0;
    if ($idCabana > 0) {
        $updCab = $pdo->prepare(
            "UPDATE cabanas
             SET estado_cabana = :estado_cabana
             WHERE id_cabana = :id_cabana"
        );
        $updCab->execute(array(
            ":estado_cabana" => "ocupada",
            ":id_cabana" => $idCabana
        ));
    }

    $pdo->commit();

    echo json_encode(array(
        "ok" => true,
        "id_reserva" => $idReserva,
        "estado_reserva" => "en curso",
        "id_cabana" => $idCabana,
        "estado_cabana" => $idCabana > 0 ? "ocupada" : null
    ));
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo pasar la reserva a en curso"
    ));
}