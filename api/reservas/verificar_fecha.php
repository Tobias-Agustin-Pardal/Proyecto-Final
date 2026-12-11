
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

$fechaInicio = trim($_GET["fecha_desde"] ?? ($_GET["fecha_inicio"] ?? ""));
$fechaFin = trim($_GET["fecha_hasta"] ?? ($_GET["fecha_fin"] ?? ""));

$dInicio = DateTime::createFromFormat("Y-m-d", $fechaInicio);
$dFin = DateTime::createFromFormat("Y-m-d", $fechaFin);

if (
    !$idCabana ||
    $idCabana <= 0 ||
    !$dInicio ||
    !$dFin ||
    $dInicio->format("Y-m-d") !== $fechaInicio ||
    $dFin->format("Y-m-d") !== $fechaFin ||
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

    // Busca cualquier superposición entre las fechas
    // de la nueva reserva y las reservas existentes.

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

              AND r.fecha_inicio <= :fecha_hasta
              AND r.fecha_fin >= :fecha_desde

            LIMIT 1";

    $stmt = $pdo->prepare($sql);

    $stmt->execute(array(
        ":id_cabana" => $idCabana,
        ":fecha_desde" => $fechaInicio,
        ":fecha_hasta" => $fechaFin
    ));

    $fila = $stmt->fetch();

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
