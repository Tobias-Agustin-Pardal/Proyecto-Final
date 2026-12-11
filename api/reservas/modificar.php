<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

define("TABLA_DESCUENTO", "descuentos");

$metodo = $_SERVER["REQUEST_METHOD"] ?? "POST";
if (!in_array($metodo, array("POST", "PUT"), true)) {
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
    $data = $_POST;
}

$idReserva = isset($data["id_reserva"]) ? filter_var($data["id_reserva"], FILTER_VALIDATE_INT) : false;
$idCabana = isset($data["id_cabana"]) ? filter_var($data["id_cabana"], FILTER_VALIDATE_INT) : false;
$fechaInicio = trim($data["fecha_desde"] ?? ($data["fecha_inicio"] ?? ""));
$fechaFin = trim($data["fecha_hasta"] ?? ($data["fecha_fin"] ?? ""));
$estadoReserva = strtolower(trim($data["estado_reserva"] ?? "pendiente"));
$servicios = isset($data["servicios"]) && is_array($data["servicios"]) ? $data["servicios"] : array();

$cliente = isset($data["cliente"]) && is_array($data["cliente"]) ? $data["cliente"] : array();
$nombre = trim($cliente["nombre"] ?? "");
$apellido = trim($cliente["apellido"] ?? "");
$dniRaw = trim($cliente["dni"] ?? "");
$telefono = trim($cliente["telefono"] ?? "");
$mail = trim($cliente["mail"] ?? "");

$dni = substr(preg_replace("/\D+/", "", $dniRaw), 0, 8);

if ($idReserva === false || $idReserva <= 0) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "ID de reserva inválido"));
    exit;
}

if ($idCabana === false || $idCabana <= 0) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "Seleccioná una cabaña válida"));
    exit;
}

if ($nombre === "" || $apellido === "" || strlen($dni) < 7 || $telefono === "") {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "Completá nombre, apellido, un DNI válido y teléfono"));
    exit;
}

$estadosPermitidos = array("pendiente", "curso", "en curso", "finalizada", "cancelada");
if (!in_array($estadoReserva, $estadosPermitidos, true)) {
    $estadoReserva = "pendiente";
}

$dInicio = DateTime::createFromFormat("Y-m-d", $fechaInicio);
$dFin = DateTime::createFromFormat("Y-m-d", $fechaFin);
if (!$dInicio || !$dFin || $dFin <= $dInicio) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "Las fechas de estadía no son válidas"));
    exit;
}

$dInicio->setTime(0, 0, 0);
$dFin->setTime(0, 0, 0);
$dias = (int) $dInicio->diff($dFin)->days;

function calcularDiasSuperpuestosMod(DateTime $inicioA, DateTime $finA, DateTime $inicioB, DateTime $finB): int
{
    $maxInicio = $inicioA > $inicioB ? clone $inicioA : clone $inicioB;
    $minFin = $finA < $finB ? clone $finA : clone $finB;

    if ($minFin <= $maxInicio) {
        return 0;
    }

    return (int) $maxInicio->diff($minFin)->days;
}

try {
    $pdo->beginTransaction();

    // 1. Verificar que la reserva exista
    $stmtRes = $pdo->prepare("SELECT id_reserva, dni_cliente, estado_reserva FROM reserva WHERE id_reserva = :id LIMIT 1");
    $stmtRes->execute(array(":id" => $idReserva));
    $reservaActual = $stmtRes->fetch();

    if (!$reservaActual) {
        $pdo->rollBack();
        http_response_code(404);
        echo json_encode(array("ok" => false, "error" => "La reserva no existe"));
        exit;
    }

    // 2. Verificar cabaña y tarifa por noche
    $stmtCab = $pdo->prepare("SELECT id_cabana, valor_cabana, estado_cabana FROM cabanas WHERE id_cabana = :id");
    $stmtCab->execute(array(":id" => $idCabana));
    $cabana = $stmtCab->fetch();

    if (!$cabana) {
        $pdo->rollBack();
        http_response_code(404);
        echo json_encode(array("ok" => false, "error" => "La cabaña seleccionada no existe"));
        exit;
    }

    // 3. Buscar o actualizar/insertar cliente
    $stmtCli = $pdo->prepare("SELECT dni_cliente FROM cliente WHERE dni_cliente = :dni LIMIT 1");
    $stmtCli->execute(array(":dni" => $dni));
    $clienteExistente = $stmtCli->fetch();

    if ($clienteExistente) {
        $updCli = $pdo->prepare(
            "UPDATE cliente
             SET nombre_cliente = :nombre,
                 apellido_cliente = :apellido,
                 telefono_cliente = :telefono,
                 mail_cliente = :mail
             WHERE dni_cliente = :dni"
        );
        $updCli->execute(array(
            ":nombre" => $nombre,
            ":apellido" => $apellido,
            ":telefono" => $telefono,
            ":mail" => $mail,
            ":dni" => $dni
        ));
    } else {
        $insCli = $pdo->prepare(
            "INSERT INTO cliente (dni_cliente, nombre_cliente, apellido_cliente, telefono_cliente, mail_cliente, saldo)
             VALUES (:dni, :nombre, :apellido, :telefono, :mail, :saldo)"
        );
        $insCli->execute(array(
            ":dni" => $dni,
            ":nombre" => $nombre,
            ":apellido" => $apellido,
            ":telefono" => $telefono,
            ":mail" => $mail,
            ":saldo" => 0.00
        ));
    }

    // 4. Resolver servicios válidos y deduplicar por id_servicio
    $serviciosValidados = array();
    $totalServicios = 0.0;

    foreach ($servicios as $srv) {
        $idSrv = isset($srv["id_servicio"]) ? filter_var($srv["id_servicio"], FILTER_VALIDATE_INT) : false;
        if ($idSrv !== false && $idSrv > 0 && !isset($serviciosValidados[$idSrv])) {
            $qSrv = $pdo->prepare("SELECT id_servicio, precio_servicio FROM servicios WHERE id_servicio = :id");
            $qSrv->execute(array(":id" => $idSrv));
            $filaSrv = $qSrv->fetch();
            if ($filaSrv) {
                $precioSrv = round((float) $filaSrv["precio_servicio"], 2);
                $fechaSrv = isset($srv["fecha"]) && preg_match("/^\d{4}-\d{2}-\d{2}$/", (string) $srv["fecha"])
                    ? (string) $srv["fecha"]
                    : date("Y-m-d");
                $horaSrv = isset($srv["hora"]) && preg_match("/^\d{2}:\d{2}(:\d{2})?$/", (string) $srv["hora"])
                    ? (strlen((string) $srv["hora"]) === 5 ? (string) $srv["hora"] . ":00" : (string) $srv["hora"])
                    : date("H:i:s");

                $serviciosValidados[$idSrv] = array(
                    "id_servicio" => (int) $filaSrv["id_servicio"],
                    "precio" => $precioSrv,
                    "fecha" => $fechaSrv,
                    "hora" => $horaSrv
                );
                $totalServicios += $precioSrv;
            }
        }
    }
    $totalServicios = round($totalServicios, 2);
    $totalCabana = round($dias * (float) $cabana["valor_cabana"], 2);

    // 5. Evaluar descuentos vigentes (dias > 2 y >= 2 días coincidentes)
    $descuentoAplicado = null;
    $porcentajeAplicado = 0.0;
    $montoDescuento = 0.0;

    if ($dias > 2) {
        $sqlDesc = "SELECT id_descuento, nombre_descuento, porcentaje_desc, fecha_inicio, fecha_fin
                    FROM " . TABLA_DESCUENTO . "
                    WHERE fecha_inicio < :fecha_fin
                      AND fecha_fin > :fecha_inicio";
        $stmtDesc = $pdo->prepare($sqlDesc);
        $stmtDesc->execute(array(
            ":fecha_inicio" => $fechaInicio,
            ":fecha_fin" => $fechaFin
        ));
        $candidatos = $stmtDesc->fetchAll();

        foreach ($candidatos as $desc) {
            $dIniDesc = DateTime::createFromFormat("Y-m-d", substr((string) $desc["fecha_inicio"], 0, 10));
            $dFinDesc = DateTime::createFromFormat("Y-m-d", substr((string) $desc["fecha_fin"], 0, 10));
            if (!$dIniDesc || !$dFinDesc) {
                continue;
            }
            $dIniDesc->setTime(0, 0, 0);
            $dFinDesc->setTime(0, 0, 0);

            $diasCoincidentes = calcularDiasSuperpuestosMod($dInicio, $dFin, $dIniDesc, $dFinDesc);
            $porc = (float) $desc["porcentaje_desc"];

            if ($diasCoincidentes >= 2 && $porc > $porcentajeAplicado) {
                $porcentajeAplicado = $porc;
                $descuentoAplicado = array(
                    "id_descuento" => (int) $desc["id_descuento"],
                    "nombre_descuento" => (string) $desc["nombre_descuento"],
                    "porcentaje_desc" => $porc,
                    "dias_coincidentes" => $diasCoincidentes
                );
            }
        }
    }

    if ($porcentajeAplicado > 0) {
        $montoDescuento = round($totalCabana * ($porcentajeAplicado / 100), 2);
    }

    $totalCabanaConDesc = round(max(0, $totalCabana - $montoDescuento), 2);
    $precioTotal = round($totalCabanaConDesc + $totalServicios, 2);

    // 6. Actualizar reserva existente
    $updRes = $pdo->prepare(
        "UPDATE reserva
         SET fecha_inicio = :fecha_inicio,
             fecha_fin = :fecha_fin,
             precio_total = :precio_total,
             estado_reserva = :estado_reserva,
             dni_cliente = :dni_cliente
         WHERE id_reserva = :id_reserva"
    );
    $updRes->execute(array(
        ":fecha_inicio" => $fechaInicio,
        ":fecha_fin" => $fechaFin,
        ":precio_total" => $precioTotal,
        ":estado_reserva" => $estadoReserva,
        ":dni_cliente" => $dni,
        ":id_reserva" => $idReserva
    ));

    // 7. Actualizar o insertar en asigna
    $stmtAsigna = $pdo->prepare("SELECT id_reserva FROM asigna WHERE id_reserva = :id LIMIT 1");
    $stmtAsigna->execute(array(":id" => $idReserva));
    if ($stmtAsigna->fetch()) {
        $updAsigna = $pdo->prepare(
            "UPDATE asigna
             SET id_cabana = :id_cabana,
                 precio = :precio
             WHERE id_reserva = :id_reserva"
        );
        $updAsigna->execute(array(
            ":id_cabana" => $idCabana,
            ":precio" => $totalCabanaConDesc,
            ":id_reserva" => $idReserva
        ));
    } else {
        $insAsigna = $pdo->prepare(
            "INSERT INTO asigna (id_cabana, id_reserva, precio)
             VALUES (:id_cabana, :id_reserva, :precio)"
        );
        $insAsigna->execute(array(
            ":id_cabana" => $idCabana,
            ":id_reserva" => $idReserva,
            ":precio" => $totalCabanaConDesc
        ));
    }

    // 8. Sincronizar servicios de la reserva en tabla tiene
    $delTiene = $pdo->prepare("DELETE FROM tiene WHERE id_reserva = :id_reserva");
    $delTiene->execute(array(":id_reserva" => $idReserva));

    if (!empty($serviciosValidados)) {
        $insTiene = $pdo->prepare(
            "INSERT INTO tiene (id_servicio, id_reserva, hora, fecha, precio)
             VALUES (:id_servicio, :id_reserva, :hora, :fecha, :precio)"
        );
        foreach ($serviciosValidados as $srvItem) {
            $insTiene->execute(array(
                ":id_servicio" => $srvItem["id_servicio"],
                ":id_reserva" => $idReserva,
                ":hora" => $srvItem["hora"],
                ":fecha" => $srvItem["fecha"],
                ":precio" => $srvItem["precio"]
            ));
        }
    }

    $pdo->commit();

    echo json_encode(array(
        "ok" => true,
        "id_reserva" => $idReserva,
        "id_cabana" => $idCabana,
        "dni_cliente" => $dni,
        "dias" => $dias,
        "precio_cabana_sin_descuento" => $totalCabana,
        "monto_descuento" => $montoDescuento,
        "precio_cabana" => $totalCabanaConDesc,
        "precio_servicios" => $totalServicios,
        "precio_total" => $precioTotal,
        "estado_reserva" => $estadoReserva,
        "descuento" => $descuentoAplicado
    ));
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo modificar la reserva"
    ));
}