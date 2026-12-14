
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

$idCabana = isset($_GET["id_cabana"])
    ? filter_var($_GET["id_cabana"], FILTER_VALIDATE_INT)
    : 0;

$idReserva = isset($_GET["id_reserva"])
    ? filter_var($_GET["id_reserva"], FILTER_VALIDATE_INT)
    : 0;

$fechaInicio = trim($_GET["fecha_desde"] ?? ($_GET["fecha_inicio"] ?? ""));
$fechaFin = trim($_GET["fecha_hasta"] ?? ($_GET["fecha_fin"] ?? ""));

// Convertimos las fechas y horarios
$dInicio = DateTime::createFromFormat("!Y-m-d H:i:s", $fechaInicio);
$dFin = DateTime::createFromFormat("!Y-m-d H:i:s", $fechaFin);

if (
    !$idCabana ||
    $idCabana <= 0 ||
    ($idReserva === false) ||
    $idReserva < 0 ||
    !$dInicio ||
    !$dFin ||
    $dInicio->format("Y-m-d H:i:s") !== $fechaInicio ||
    $dFin->format("Y-m-d H:i:s") !== $fechaFin ||
    $dFin <= $dInicio
) {
    echo json_encode(array(
        "ok" => true,
        "coincide" => false,
        "reserva_coincidente" => null
    ));
    exit;
}

try {

    $sql = "SELECT
                r.id_reserva,
                r.fecha_inicio,
                r.fecha_fin,
                r.estado_reserva
            FROM reserva r
            INNER JOIN asigna a
                ON a.id_reserva = r.id_reserva
            WHERE a.id_cabana = :id_cabana

              AND LOWER(TRIM(r.estado_reserva))
                  NOT IN (
                      'cancelada',
                      'cancelado',
                      'baja',
                      'finalizada',
                      'finalizado'
                  )

              AND r.fecha_inicio < :fecha_hasta
              AND r.fecha_fin > :fecha_desde";

    // Si estamos modificando, ignoramos la reserva actual.
    if ($idReserva > 0) {
        $sql .= " AND r.id_reserva <> :id_reserva";
    }

    $sql .= " LIMIT 1";

    $stmt = $pdo->prepare($sql);

    $parametros = array(
        ":id_cabana" => $idCabana,
        ":fecha_desde" => $fechaInicio,
        ":fecha_hasta" => $fechaFin
    );

    if ($idReserva > 0) {
        $parametros[":id_reserva"] = $idReserva;
    }

    $stmt->execute($parametros);

    $fila = $stmt->fetch(PDO::FETCH_ASSOC);

    $coincide = (bool) $fila;

    echo json_encode(array(
        "ok" => true,
        "coincide" => $coincide,
        "reserva_coincidente" => $coincide ? array(
            "id_reserva" => (int) $fila["id_reserva"],
            "fecha_inicio" => $fila["fecha_inicio"],
            "fecha_fin" => $fila["fecha_fin"],
            "estado_reserva" => $fila["estado_reserva"]
        ) : null
    ));

} catch (Exception $e) {

    http_response_code(500);

    echo json_encode(array(
        "ok" => false,
        "error" => $e->getMessage()
    ));
}
