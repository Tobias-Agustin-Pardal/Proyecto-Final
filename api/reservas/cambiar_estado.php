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
$estadoSolicitado = isset($data["estado_reserva"]) ? strtolower(trim((string) $data["estado_reserva"])) : "";

$normalizar = function (string $est): string {
    $e = strtolower(trim($est));
    if ($e === "en_curso" || $e === "en curso" || $e === "curso" || $e === "activa" || $e === "confirmada") {
        return "en curso";
    }
    if ($e === "finalizada" || $e === "finalizado") {
        return "finalizada";
    }
    if ($e === "cancelada" || $e === "cancelado" || $e === "baja") {
        return "cancelada";
    }
    return "pendiente";
};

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

    $estadoActual = $normalizar((string) $reserva["estado_reserva"]);
    if ($estadoActual === "cancelada") {
        $pdo->rollBack();
        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "No se puede cambiar el estado de una reserva cancelada"
        ));
        exit;
    }

    $ciclo = array("pendiente", "en curso", "finalizada");
    if ($estadoSolicitado !== "") {
        $nuevoEstado = $normalizar($estadoSolicitado);
        if (!in_array($nuevoEstado, $ciclo, true)) {
            $pdo->rollBack();
            http_response_code(400);
            echo json_encode(array(
                "ok" => false,
                "error" => "Estado no válido"
            ));
            exit;
        }
    } else {
        $idx = array_search($estadoActual, $ciclo, true);
        $nuevoEstado = $ciclo[($idx === false ? 0 : ($idx + 1)) % count($ciclo)];
    }

    $updRes = $pdo->prepare(
        "UPDATE reserva
         SET estado_reserva = :estado
         WHERE id_reserva = :id"
    );
    $updRes->execute(array(
        ":estado" => $nuevoEstado,
        ":id" => $idReserva
    ));

    $idCabana = isset($reserva["id_cabana"]) ? (int) $reserva["id_cabana"] : 0;
    $nuevoEstadoCabana = null;

    if ($idCabana > 0) {
        if ($nuevoEstado === "en curso") {
            $nuevoEstadoCabana = "ocupada";
        } else {
            $stmtOtra = $pdo->prepare(
                "SELECT COUNT(*)
                 FROM asigna a
                 INNER JOIN reserva r ON r.id_reserva = a.id_reserva
                 WHERE a.id_cabana = :id_cabana
                   AND r.id_reserva <> :id_reserva
                   AND LOWER(TRIM(r.estado_reserva)) IN ('en curso', 'curso', 'en_curso')"
            );
            $stmtOtra->execute(array(
                ":id_cabana" => $idCabana,
                ":id_reserva" => $idReserva
            ));
            $tieneOtraActiva = (int) $stmtOtra->fetchColumn() > 0;
            $nuevoEstadoCabana = $tieneOtraActiva ? "ocupada" : "disponible";
        }

        $updCab = $pdo->prepare(
            "UPDATE cabanas
             SET estado_cabana = :estado_cabana
             WHERE id_cabana = :id_cabana"
        );
        $updCab->execute(array(
            ":estado_cabana" => $nuevoEstadoCabana,
            ":id_cabana" => $idCabana
        ));
    }

    $pdo->commit();

    echo json_encode(array(
        "ok" => true,
        "id_reserva" => $idReserva,
        "estado_reserva" => $nuevoEstado,
        "id_cabana" => $idCabana,
        "estado_cabana" => $nuevoEstadoCabana
    ));
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo actualizar el estado de la reserva"
    ));
}