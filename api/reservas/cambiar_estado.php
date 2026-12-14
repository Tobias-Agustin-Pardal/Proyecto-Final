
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

$idReserva = isset($data["id_reserva"])
    ? filter_var($data["id_reserva"], FILTER_VALIDATE_INT)
    : false;

$estadoSolicitado = isset($data["estado_reserva"])
    ? strtolower(trim((string) $data["estado_reserva"]))
    : "";

$normalizar = function (string $est): string {
    $e = strtolower(trim($est));

    if (
        $e === "en_curso" ||
        $e === "en curso" ||
        $e === "curso" ||
        $e === "activa" ||
        $e === "confirmada"
    ) {
        return "en curso";
    }

    if ($e === "finalizada" || $e === "finalizado") {
        return "finalizada";
    }

    if (
        $e === "cancelada" ||
        $e === "cancelado" ||
        $e === "baja"
    ) {
        return "cancelada";
    }

    return "pendiente";
};

// Validar ID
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

    // Buscar reserva
    $stmtRes = $pdo->prepare(
        "SELECT id_reserva, estado_reserva
         FROM reserva
         WHERE id_reserva = :id
         LIMIT 1
         FOR UPDATE"
    );

    $stmtRes->execute(array(
        ":id" => $idReserva
    ));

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

    // Obtener estado actual
    $estadoActual = $normalizar(
        (string) $reserva["estado_reserva"]
    );

    // No permitir modificar reservas canceladas
    if ($estadoActual === "cancelada") {
        $pdo->rollBack();

        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "No se puede cambiar el estado de una reserva cancelada"
        ));
        exit;
    }

    // Estados permitidos
    $ciclo = array(
        "pendiente",
        "en curso",
        "finalizada"
    );

    // Determinar nuevo estado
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
        $idx = array_search(
            $estadoActual,
            $ciclo,
            true
        );

        $nuevoEstado = $ciclo[
            ($idx === false ? 0 : ($idx + 1)) % count($ciclo)
        ];
    }

    // Actualizar únicamente la reserva
    $updRes = $pdo->prepare(
        "UPDATE reserva
         SET estado_reserva = :estado
         WHERE id_reserva = :id"
    );

    $updRes->execute(array(
        ":estado" => $nuevoEstado,
        ":id" => $idReserva
    ));

    $pdo->commit();

    // Respuesta
    echo json_encode(array(
        "ok" => true,
        "id_reserva" => $idReserva,
        "estado_reserva" => $nuevoEstado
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
