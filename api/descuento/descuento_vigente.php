<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

// Ajustá al nombre real de tu tabla
define("TABLA_DESCUENTOS", "descuentos");

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(array(
        "ok" => false,
        "error" => "Método no permitido"
    ));
    exit;
}

$fechaInicio = trim($_GET["fecha_desde"] ?? ($_GET["fecha_inicio"] ?? ""));
$fechaFin = trim($_GET["fecha_hasta"] ?? ($_GET["fecha_fin"] ?? ""));

$dInicio = DateTime::createFromFormat("Y-m-d", $fechaInicio);
$dFin = DateTime::createFromFormat("Y-m-d", $fechaFin);

if (!$dInicio || !$dFin || $dFin <= $dInicio) {
    echo json_encode(array("ok" => true, "dias" => 0, "descuentos" => null));
    exit;
}

$dInicio->setTime(0, 0, 0);
$dFin->setTime(0, 0, 0);
$dias = (int) $dInicio->diff($dFin)->days;

if ($dias <= 2) {
    echo json_encode(array("ok" => true, "dias" => $dias, "descuentos" => null));
    exit;
}

try {
    $sql = "SELECT id_descuento, nombrenombre_descuento, porcentaje_desc, fecha_inicio, fecha_fin
            FROM " . TABLA_DESCUENTOS . "
            WHERE fecha_inicio < :fecha_fin
              AND fecha_fin > :fecha_inicio";
    $stmt = $pdo->prepare($sql);
    $stmt->execute(array(
        ":fecha_inicio" => $fechaInicio,
        ":fecha_fin" => $fechaFin
    ));
    $filas = $stmt->fetchAll();

    $mejor = null;
    $mayorPorc = 0.0;

    foreach ($filas as $desc) {
        $dIniDesc = DateTime::createFromFormat("Y-m-d", substr((string) $desc["fecha_inicio"], 0, 10));
        $dFinDesc = DateTime::createFromFormat("Y-m-d", substr((string) $desc["fecha_fin"], 0, 10));
        if (!$dIniDesc || !$dFinDesc) {
            continue;
        }
        $dIniDesc->setTime(0, 0, 0);
        $dFinDesc->setTime(0, 0, 0);

        $maxInicio = $dInicio > $dIniDesc ? clone $dInicio : clone $dIniDesc;
        $minFin = $dFin < $dFinDesc ? clone $dFin : clone $dFinDesc;
        $coincidentes = $minFin > $maxInicio ? (int) $maxInicio->diff($minFin)->days : 0;

        $porc = (float) $desc["porcentaje_desc"];
        if ($coincidentes >= 2 && $porc > $mayorPorc) {
            $mayorPorc = $porc;
            $mejor = array(
                "id_descuento" => (int) $desc["id_descuento"],
                "nombre_descuento" => (string) $desc["nombre_descuento"],
                "porcentaje_desc" => $porc,
                "dias_coincidentes" => $coincidentes
            );
        }
    }

    echo json_encode(array(
        "ok" => true,
        "dias" => $dias,
        "descuentos" => $mejor
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => $e->getMessage()
    ));
}